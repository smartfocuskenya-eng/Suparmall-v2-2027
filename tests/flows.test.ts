import { beforeAll, describe, expect, it } from 'vitest';
import { all, one, run } from '@/lib/db';
import { asUser, useFreshDb, daysFromToday } from './helpers';
import { HttpError } from '@/lib/api/errors';
import { createListing, deleteListing, listingIssues, performListingAction, updateListing } from '@/lib/listings/service';
import { getListingWithInventory, listListings, publicExclusionReason } from '@/lib/listings/repository';
import { eventsAudit, listingsReconciliation, paymentsReconciliation, adminOverview, providerOverview, agentOverview } from '@/lib/reports';
import { closeConversation, createConversation, getConversation, listConversations, postMessage } from '@/lib/messaging/service';
import { checkInByToken, createBooking, approveBooking } from '@/lib/bookings/service';
import { initiatePayment, simulatePayment, listRefunds, requestRefund, approveRefund, rejectRefund } from '@/lib/payments/service';

const host = () => asUser('usr_host');
const reviewer = () => asUser('usr_reviewer');
const finance = () => asUser('usr_finance');
const admin = () => asUser('usr_admin');
const customer = () => asUser('usr_customer');
const host2 = () => asUser('usr_host2');

async function expectHttpError(fn: () => unknown, status: number, code?: string) {
  try {
    await fn();
  } catch (err) {
    expect(err).toBeInstanceOf(HttpError);
    expect((err as HttpError).status).toBe(status);
    if (code) expect((err as HttpError).code).toBe(code);
    return err as HttpError;
  }
  throw new Error(`Expected HttpError ${status} but no error was thrown`);
}

describe('listing lifecycle, draft autosave and review', () => {
  beforeAll(() => { useFreshDb(); });

  it('rejects stale saves with 409 VERSION_CONFLICT and increments version on success', () => {
    const before = one<{ version: number; title: string }>("SELECT version, title FROM listings WHERE id = 'lst_stay_somerset'")!;
    const saved = updateListing('lst_stay_somerset', { summary: 'Updated summary from device A' }, before.version, host());
    expect(saved.listing.version).toBe(before.version + 1);
    expect(saved.listing.summary).toBe('Updated summary from device A');

    let conflict: HttpError | null = null;
    try {
      updateListing('lst_stay_somerset', { summary: 'Stale write from device B' }, before.version, host());
    } catch (err) {
      conflict = err as HttpError;
    }
    expect(conflict).not.toBeNull();
    expect(conflict!.status).toBe(409);
    expect((conflict!.details as { code: string }).code).toBe('VERSION_CONFLICT');
    expect((conflict!.details as { currentVersion: number }).currentVersion).toBe(before.version + 1);
    // The stale write did not overwrite the newer save.
    expect(one<{ summary: string }>("SELECT summary FROM listings WHERE id = 'lst_stay_somerset'")?.summary).toBe('Updated summary from device A');
  });

  it('runs the provider draft → submit → reviewer approve/publish → archive flow, never deleting listings', async () => {
    const created = createListing({
      businessId: 'biz_urban', vertical: 'STAYS', title: 'Test Listing — Kilimani Studio', summary: 'A test draft.',
      description: 'Created by the automated test suite.', category: 'Apartments', destination: 'Nairobi', town: 'Kilimani',
      images: ['https://example.test/image.jpg'], deposit_policy: 'FULL', booking_mode: 'INSTANT',
      cancellation_policy: 'Free cancellation up to 48 hours before check-in.',
    }, host());
    expect(created.status).toBe('DRAFT');

    // A draft without inventory cannot be submitted.
    expect(listingIssues(created.id).length).toBeGreaterThan(0);
    const blocked = await expectHttpError(() => performListingAction(created.id, 'submit', {}, host()), 422);
    expect((blocked.details as { issues: string[] }).issues.length).toBeGreaterThan(0);

    // Configure a unit, then submit.
    run(
      `INSERT INTO stay_unit_types (id, listing_id, name, description, max_adults, max_children, beds, size_sqm, total_units, base_rate, currency, min_stay, max_stay, meal_plan, amenities, extras, active)
       VALUES ('unit_test_kilimani', ?, 'Studio', 'Test studio', 2, 0, '1 bed', 30, 3, 8000, 'KES', 1, 30, 'Room only', '[]', '[]', 1)`,
      created.id,
    );
    expect(listingIssues(created.id)).toEqual([]);
    const submitted = performListingAction(created.id, 'submit', {}, host());
    expect(submitted.listing.status).toBe('PENDING_REVIEW');

    // Provider cannot approve their own listing.
    await expectHttpError(() => performListingAction(created.id, 'approve', {}, host()), 403);
    // Approve without publishing → APPROVED; invisible publicly until published.
    const approved = performListingAction(created.id, 'approve', { publish: false, note: 'Looks good' }, reviewer());
    expect(approved.listing.status).toBe('APPROVED');
    const publicIdsBefore = listListings({ publicOnly: true, pageSize: 100 }).data.map((l) => l.id);
    expect(publicIdsBefore).not.toContain(created.id);
    expect(publicExclusionReason(getListingWithInventory(created.id)!)).toMatch(/Approved but not published/);

    const published = performListingAction(created.id, 'publish', {}, reviewer());
    expect(published.listing.status).toBe('LIVE');
    expect(published.listing.price_from).toBe(8000); // synced from real inventory
    expect(listListings({ publicOnly: true, pageSize: 100 }).data.map((l) => l.id)).toContain(created.id);

    // Suspend requires a reason and hides the listing.
    await expectHttpError(() => performListingAction(created.id, 'suspend', { note: '' }, reviewer()), 422);
    const suspended = performListingAction(created.id, 'suspend', { note: 'Guest safety complaint under investigation' }, reviewer());
    expect(suspended.listing.status).toBe('SUSPENDED');
    expect(listListings({ publicOnly: true, pageSize: 100 }).data.map((l) => l.id)).not.toContain(created.id);

    // Archive keeps the record; deletion is forbidden for every role.
    const archived = performListingAction(created.id, 'archive', { note: 'Retired by provider' }, host());
    expect(archived.listing.status).toBe('ARCHIVED');
    expect(one('SELECT id FROM listings WHERE id = ?', created.id)).toBeTruthy();
    await expectHttpError(() => deleteListing(created.id, admin()), 403);
    await expectHttpError(() => deleteListing(created.id, host()), 403);
  });

  it('supports request_changes → resubmit and duplicate as a new DRAFT', async () => {
    const created = createListing({
      businessId: 'biz_savannah', vertical: 'TRAVEL', title: 'Test Listing — Lake Naivasha Day Trip', summary: 'Draft safari.', category: 'Tours',
      images: ['https://example.test/naivasha.jpg'],
      description: 'Created for review test.', destination: 'Naivasha', town: 'Naivasha', deposit_policy: 'FULL', booking_mode: 'INSTANT',
      cancellation_policy: 'Free cancellation up to 48 hours before departure.',
    }, host());
    run(
      "INSERT INTO tour_departures (id, listing_id, departure_date, departure_time, seats_total, price_adult, currency, status, created_at, updated_at) VALUES ('dep_test_naivasha', ?, ?, '07:00', 10, 9500, 'KES', 'OPEN', ?, ?)",
      created.id, daysFromToday(20), new Date().toISOString(), new Date().toISOString(),
    );
    performListingAction(created.id, 'submit', {}, host());
    await expectHttpError(() => performListingAction(created.id, 'request_changes', { note: '' }, reviewer()), 422);
    const changes = performListingAction(created.id, 'request_changes', { note: 'Add a detailed day-by-day itinerary.' }, reviewer());
    expect(changes.listing.status).toBe('CHANGES_REQUESTED');
    const resubmitted = performListingAction(created.id, 'submit', {}, host());
    expect(resubmitted.listing.status).toBe('PENDING_REVIEW');
    await expectHttpError(() => performListingAction(created.id, 'reject', { note: 'x' }, reviewer()), 422);
    const rejected = performListingAction(created.id, 'reject', { note: 'Duplicate product with missing licensing information.' }, reviewer());
    expect(rejected.listing.status).toBe('REJECTED');

    const original = one<{ title: string }>("SELECT title FROM listings WHERE id = 'lst_stay_somerset'")!;
    const duplicate = performListingAction('lst_stay_somerset', 'duplicate', {}, host());
    expect(duplicate.listing.id).not.toBe('lst_stay_somerset');
    expect(duplicate.listing.status).toBe('DRAFT');
    expect(duplicate.listing.title).toContain(original.title);
    expect(duplicate.duplicatedFrom).toBe('lst_stay_somerset');
  });

  it('hides non-public listings from public searches and reports honest prices', () => {
    const publicList = listListings({ publicOnly: true, pageSize: 100 });
    expect(publicList.data.every((l) => l.status === 'LIVE')).toBe(true);
    expect(publicList.data.some((l) => l.id === 'lst_archived_bonfire')).toBe(false);
    expect(publicList.data.some((l) => l.id === 'lst_event_draft')).toBe(false);
    expect(publicList.data.some((l) => l.id === 'lst_event_pending')).toBe(false);
    // Enquiry stay is public with price on request (price_from null), never shown as free.
    const camp = publicList.data.find((l) => l.id === 'lst_stay_mara_camp');
    expect(camp).toBeTruthy();
    expect(camp!.price_from).toBeNull();
    expect(camp!.booking_mode).toBe('ENQUIRY');
  });
});

describe('reconciliation reports', () => {
  beforeAll(() => { useFreshDb(); });

  it('explains why every non-public event is excluded', () => {
    const audit = eventsAudit();
    const byId = Object.fromEntries(audit.events.map((e) => [e.id, e]));
    expect(audit.totals.total).toBe(audit.events.length);
    expect(byId.lst_event_sound.isPublic).toBe(true);
    expect(byId.lst_event_summit.isPublic).toBe(true);
    expect(byId.lst_event_past.isPublic).toBe(false);
    expect(byId.lst_event_past.exclusionReason).toMatch(/upcoming active session/i);
    expect(byId.lst_event_draft.exclusionReason).toMatch(/Draft/i);
    expect(byId.lst_event_pending.exclusionReason).toMatch(/Pending review/i);
    expect(byId.lst_event_dup.exclusionReason).toMatch(/No upcoming active session|Suspected duplicate|Not public/i);
    expect(byId.lst_event_suspended.exclusionReason).toMatch(/Suspended/i);
    expect(byId.lst_archived_bonfire.exclusionReason).toMatch(/Archived/i);
    expect(byId.lst_archived_bonfire.status).toBe('ARCHIVED');
    const dup = one<{ attrs: string }>("SELECT attrs FROM listings WHERE id = 'lst_event_dup'")!;
    expect(JSON.parse(dup.attrs).duplicate_of).toBe('lst_event_summit');
    // Every excluded LIVE event has an explicit reason.
    for (const e of audit.events) {
      if (!e.isPublic) expect(e.exclusionReason).toBeTruthy();
    }
  });

  it('reconciles approved vs public listings consistently', () => {
    const recon = listingsReconciliation();
    const liveCount = recon.items.filter((i) => i.status === 'LIVE').length;
    expect(recon.totals.live).toBe(liveCount);
    expect(recon.totals.public).toBe(recon.items.filter((i) => i.isPublic).length);
    expect(recon.totals.liveButHidden).toBe(recon.liveButHidden.length);
    for (const hidden of recon.liveButHidden) {
      expect(hidden.isPublic).toBe(false);
      expect(hidden.publicReason).toBeTruthy();
    }
    for (const item of recon.items) {
      if (item.isPublic) {
        expect(item.status).toBe('LIVE');
        expect(item.publicReason).toBeNull();
      }
    }
    const bonfire = recon.items.find((i) => i.id === 'lst_archived_bonfire')!;
    expect(bonfire.isPublic).toBe(false);
    expect(recon.totals.byStatus.ARCHIVED).toBeGreaterThanOrEqual(1);
  });

  it('reports payments, ledger and commissions without double counting', async () => {
    // Fresh DB still has seeded bookings/payments; add a confirmed TEST_SIMULATOR booking via the service to verify totals move.
    const before = paymentsReconciliation();
    const { booking } = await createBooking(
      { listingId: 'lst_event_art', selection: { sessionId: 'sess_art_all', items: [{ ticketTypeId: 'tt_art_general', quantity: 2 }] }, customer: { name: 'Amina Wanjiku', email: 'customer@suparmall.test', phone: '+254711000101' } }, customer(),
    );
    const pay = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    await simulatePayment(pay.payment.id, 'SUCCESS', customer());
    const after = paymentsReconciliation();
    expect(after.totals.paymentsTotal).toBe(before.totals.paymentsTotal + 1);
    expect(after.totals.received).toBeCloseTo(before.totals.received + 3000, 2);
    expect(after.totals.simulatorPayments).toBe(before.totals.simulatorPayments + 1);
    expect(after.ledger.some((l) => l.account === 'GATEWAY_CLEARING' && l.direction === 'CREDIT')).toBe(true);
    expect(after.ledger.some((l) => l.account === 'PROVIDER_PAYABLE' && l.direction === 'DEBIT')).toBe(true);
    expect(after.ledger.some((l) => l.account === 'PLATFORM_REVENUE' && l.direction === 'DEBIT')).toBe(true);
    // Trial balance: total debits equal total credits.
    const debits = after.ledger.filter((l) => l.direction === 'DEBIT').reduce((s, l) => s + l.total, 0);
    const credits = after.ledger.filter((l) => l.direction === 'CREDIT').reduce((s, l) => s + l.total, 0);
    expect(Math.round(debits * 100) / 100).toBe(Math.round(credits * 100) / 100);
  });

  it('summarises admin, provider and agent dashboards', async () => {
    const overview = adminOverview();
    expect(overview.bookings.total).toBeGreaterThanOrEqual(2);
    expect(overview.listings.live).toBeGreaterThan(0);
    expect(overview.events.total).toBeGreaterThan(overview.events.public);
    expect(overview.payments.currency).toBe('KES');
    expect(overview.simulatorEnabled).toBe(true);

    const provider = providerOverview('usr_host');
    expect(provider.businessIds.sort()).toEqual(['biz_liora', 'biz_savannah', 'biz_urban']);
    expect(provider.listings.live).toBeGreaterThan(0);
    // host2 only sees Coastline + Sound Wave.
    const provider2 = providerOverview('usr_host2');
    expect(provider2.businessIds.sort()).toEqual(['biz_coast', 'biz_events']);
    expect(provider2.businessIds).not.toContain('biz_savannah');

    const agent = agentOverview('usr_agent');
    expect(agent.bookings.total).toBeGreaterThanOrEqual(1); // seeded SM-TRV-DEMO01 belongs to usr_agent
  });
});

describe('messaging and archived listings', () => {
  it('keeps archived Bonfire conversation readable but closed, and allows closing open conversations', () => {
    useFreshDb();
    const conv = getConversation('conv_bonfire', customer());
    expect(conv.conversation.status).toBe('CLOSED');
    expect(conv.conversation.listing_status).toBe('ARCHIVED');
    expect(conv.canPost).toBe(false);
    expect(conv.closedReason).toBeTruthy();
    expect(conv.messages.length).toBeGreaterThanOrEqual(3);
    let threw = false;
    try { postMessage('conv_bonfire', customer(), 'Can I still book a table?'); } catch (err) { threw = true; expect((err as HttpError).status).toBe(409); }
    expect(threw).toBe(true);

    // Host can view the closed thread for history but cannot post either.
    const hostView = getConversation('conv_bonfire', host2());
    expect(hostView.messages.length).toBeGreaterThanOrEqual(3);
    expect(hostView.canPost).toBe(false);

    // A stranger cannot read it.
    let forbiddenErr = false;
    try { getConversation('conv_bonfire', asUser('usr_customer2')); } catch (err) { forbiddenErr = true; expect((err as HttpError).status).toBe(403); }
    expect(forbiddenErr).toBe(true);

    // New conversation on an archived listing is refused with a clear explanation.
    let archivedErr = false;
    try { createConversation(customer(), { listingId: 'lst_archived_bonfire', message: 'Hello?' }); } catch (err) { archivedErr = true; expect((err as HttpError).status).toBe(409); }
    expect(archivedErr).toBe(true);

    // Open conversation: both sides post, then closing preserves history and blocks further posts.
    const created = createConversation(customer(), { listingId: 'lst_stay_somerset', message: 'Is late check-in possible?' });
    expect(created.status).toBe('OPEN');
    const reply = postMessage(created.id, host(), 'Yes, until 23:00 — please share your arrival time.');
    expect(reply.message.body).toMatch(/23:00/);
    const closed = closeConversation(created.id, customer(), 'Thanks, all sorted.');
    expect(closed.status).toBe('CLOSED');
    const after = getConversation(created.id, host());
    expect(after.canPost).toBe(false);
    expect(after.messages.length).toBe(3);
    let closedPostErr = false;
    try { postMessage(created.id, host(), 'One more thing'); } catch (err) { closedPostErr = true; expect((err as HttpError).status).toBe(409); }
    expect(closedPostErr).toBe(true);
    expect(listConversations(host()).some((c) => c.id === created.id)).toBe(true);
  });
});

describe('refund request validation', () => {
  it('rejects refunds on unpaid bookings and approves/rejects requested refunds correctly', async () => {
    useFreshDb();
    const { booking } = await createBooking(
      { listingId: 'lst_stay_somerset', selection: { unitTypeId: 'unit_somerset_studio', checkIn: daysFromToday(30), checkOut: daysFromToday(32), units: 1, adults: 2, children: 0 }, customer: { name: 'Amina Wanjiku', email: 'customer@suparmall.test', phone: '+254711000101' } }, customer(),
    );
    let noPay = false;
    try { await requestRefund({ bookingId: booking.id, reason: 'Not paid yet' }, customer()); } catch (err) { noPay = true; expect((err as HttpError).status).toBe(409); }
    expect(noPay).toBe(true);

    const pay = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(pay.payment.amount).toBe(5700); // 30% deposit on 19,000
    await simulatePayment(pay.payment.id, 'SUCCESS', customer());
    // Second simulator payment covers the remaining balance (13,300).
    const pay2 = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(pay2.payment.amount).toBe(13300);
    await simulatePayment(pay2.payment.id, 'SUCCESS', customer());
    expect(one<{ payment_status: string; balance_due: number }>('SELECT payment_status, balance_due FROM bookings WHERE id = ?', booking.id)).toMatchObject({ payment_status: 'PAID', balance_due: 0 });

    const { refunds } = await requestRefund({ bookingId: booking.id, amount: 5000, reason: 'Partial refund test' }, customer());
    expect(refunds[0].status).toBe('REQUESTED');
    // Over-refund is refused.
    let over = false;
    try { await requestRefund({ bookingId: booking.id, amount: 50000, reason: 'Too much' }, customer()); } catch (err) { over = true; expect((err as HttpError).status).toBe(422); }
    expect(over).toBe(true);

    const rejected = await rejectRefund(refunds[0].id, finance(), 'Outside the cancellation window');
    expect(rejected.status).toBe('REJECTED');
    expect(listRefunds({ scope: 'all', user: finance(), bookingId: booking.id })[0].status).toBe('REJECTED');
    // After rejection the booking is still paid (no refund was given).
    const state = one<{ payment_status: string; status: string }>('SELECT payment_status, status FROM bookings WHERE id = ?', booking.id)!;
    expect(state.payment_status).toBe('PAID');
    expect(state.status).toBe('CONFIRMED');
    // A fresh request is still possible for the same amount.
    const second = await requestRefund({ bookingId: booking.id, amount: 5000, reason: 'Goodwill approved by manager' }, admin());
    await approveRefund(second.refunds[0].id, finance());
    expect(second.refunds[0].status).toBe('REQUESTED');
  });
});
