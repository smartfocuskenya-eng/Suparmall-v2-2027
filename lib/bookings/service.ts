import { randomUUID, randomBytes } from 'node:crypto';
import { all, nowIso, one, parseJson, run, withTransaction } from '../db';
import { conflict, forbidden, notFound, unprocessable } from '../api/errors';
import type {
  Booking,
  BookingItem,
  BookingSelection,
  BookingStatus,
  BookingStatusHistory,
  FulfilmentStatus,
  Payment,
  PaymentStatus,
  PriceBreakdown,
  SessionUser,
  Ticket,
  Voucher,
} from '../types';
import { HOLD_MINUTES } from '../constants';
import { recordAudit } from '../audit';
import {
  allocationsForBooking,
  checkCapacity,
  consumeAllocationsForBooking,
  insertAllocation,
  releaseExpiredHolds,
  type ResourceRequirement,
} from '../inventory';
import { getListingWithInventory, mapListing } from '../listings/repository';
import { quoteListing, type QuoteResult } from '../pricing/quote';
import { sendBookingNotifications } from '../notifications/service';
import { signQrToken, verifyQrToken } from '../qr';
import { businessIdsForUser } from '../auth/session';

/* eslint-disable @typescript-eslint/no-explicit-any */

const PREFIX: Record<string, string> = {
  STAYS: 'STY',
  VENUES: 'VEN',
  VEHICLE_HIRE: 'VEH',
  APPOINTMENTS: 'APP',
  TRAVEL: 'TRV',
  EVENTS: 'EVT',
};

const VOUCHER_TYPE: Record<string, string> = {
  STAYS: 'STAY_VOUCHER',
  VENUES: 'VENUE_VOUCHER',
  VEHICLE_HIRE: 'VEHICLE_VOUCHER',
  APPOINTMENTS: 'APPOINTMENT_VOUCHER',
  TRAVEL: 'TRIP_VOUCHER',
};

function refCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

function generateReference(vertical: string): string {
  for (let i = 0; i < 8; i += 1) {
    const ref = `SM-${PREFIX[vertical] ?? 'BKG'}-${refCode()}`;
    if (!one('SELECT id FROM bookings WHERE reference = ?', ref)) return ref;
  }
  return `SM-${PREFIX[vertical] ?? 'BKG'}-${Date.now().toString(36).toUpperCase()}`;
}

function addHistory(
  bookingId: string,
  fromB: string | null,
  toB: string,
  fromP: string | null,
  toP: string | null,
  actor: { id?: string | null; role?: string | null } | null,
  reason: string,
): void {
  run(
    `INSERT INTO booking_status_history (id, booking_id, from_booking_status, to_booking_status, from_payment_status, to_payment_status, actor_id, actor_role, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `bsh_${randomUUID()}`, bookingId, fromB, toB, fromP, toP, actor?.id ?? null, actor?.role ?? 'SYSTEM', reason, nowIso(),
  );
}

function assertCapacityOrConflict(requirements: ResourceRequirement[]): void {
  for (const req of requirements) {
    // Uses the same ledger the provider dashboards and slots endpoint read.
    // checkCapacity() releases expired holds first.
    const result = checkCapacity(req);
    if (!result.ok) {
      throw conflict(
        result.remaining <= 0
          ? `${req.label} is no longer available for the selected dates.`
          : `Only ${result.remaining} of ${req.label} remain for the selected dates (requested ${req.quantity}).`,
        { resourceType: req.resourceType, resourceId: req.resourceId, remaining: result.remaining },
      );
    }
  }
}

/** Loads a booking row with decoded JSON columns. */
export function bookingRow(idOrRef: string): any | null {
  return one<any>('SELECT * FROM bookings WHERE id = ? OR reference = ?', idOrRef, idOrRef);
}

export function mapPaymentRow(row: any): Payment {
  const { raw_summary: _raw, ...rest } = row;
  return {
    ...rest,
    test_mode: row.method === 'TEST_SIMULATOR' || row.provider === 'SIMULATOR',
  } as Payment;
}

/** Full booking aggregate: items, payments, voucher, tickets, history. */
export function getBookingFull(idOrRef: string): Booking | null {
  const row = bookingRow(idOrRef);
  if (!row) return null;
  const listing = one<any>('SELECT title, images, business_id, status, deposit_policy, deposit_value, cancellation_policy, review_note, attrs, vertical FROM listings WHERE id = ?', row.listing_id);
  const business = one<{ name: string }>('SELECT name FROM businesses WHERE id = ?', row.business_id);
  const items = all<any>('SELECT * FROM booking_items WHERE booking_id = ? ORDER BY rowid', row.id).map((i) => ({ ...i, details: parseJson<Record<string, unknown>>(i.details, {}) })) as BookingItem[];
  const payments = all<any>('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', row.id).map(mapPaymentRow);
  const voucher = one<any>('SELECT * FROM vouchers WHERE booking_id = ? ORDER BY issued_at DESC LIMIT 1', row.id);
  const tickets = all<any>('SELECT * FROM tickets WHERE booking_id = ? ORDER BY code', row.id) as Ticket[];
  const history = all<any>('SELECT * FROM booking_status_history WHERE booking_id = ? ORDER BY created_at DESC, rowid DESC', row.id) as BookingStatusHistory[];
  const images = parseJson<string[]>(listing?.images, []);
  const booking: Booking = {
    ...row,
    selection: parseJson<Record<string, unknown>>(row.selection, {}),
    pricing: parseJson<PriceBreakdown | null>(row.pricing, null),
    listing_title: listing?.title ?? 'Listing',
    listing_image: images[0] ?? null,
    business_name: business?.name ?? '',
    items,
    payments,
    voucher: voucher
      ? { ...voucher, details: parseJson<Record<string, unknown>>(voucher.details, {}) }
      : null,
    tickets,
    history,
  } as Booking;
  (booking as any).listing_status = listing?.status ?? null;
  (booking as any).listing_attrs = parseJson<Record<string, unknown>>(listing?.attrs, {});
  return booking;
}

function bookingNotifyContext(bookingId: string) {
  const b = getBookingFull(bookingId);
  if (!b) throw notFound('Booking not found.');
  const cur = b.currency;
  return {
    bookingId: b.id,
    reference: b.reference,
    vertical: b.vertical,
    listingTitle: b.listing_title ?? 'Listing',
    itemSummary: b.pricing?.summary ?? '',
    bookingStatus: b.status,
    paymentStatus: b.payment_status,
    total: `${cur} ${Number(b.total).toLocaleString('en-KE')}`,
    amountPaid: `${cur} ${Number(b.amount_paid).toLocaleString('en-KE')}`,
    balanceDue: `${cur} ${Number(b.balance_due).toLocaleString('en-KE')}`,
    customerName: b.customer_name,
    customerEmail: b.customer_email,
    customerPhone: b.customer_phone,
    providerName: b.business_name ?? '',
  };
}

export async function notifyBooking(bookingId: string, template: string): Promise<void> {
  try {
    await sendBookingNotifications(template, bookingNotifyContext(bookingId));
  } catch {
    // Notification failures must never roll back a committed booking state.
  }
}

/** Issues the voucher (non-event verticals) or one QR ticket per attendee (events). Idempotent. */
export function issueVoucherAndTickets(bookingId: string): void {
  const booking = bookingRow(bookingId);
  if (!booking) return;
  const issuedAt = nowIso();
  if (booking.vertical === 'EVENTS') {
    const items = all<any>(`SELECT * FROM booking_items WHERE booking_id = ? AND kind = 'TICKET' ORDER BY rowid`, booking.id);
    const totalExpected = items.reduce((sum, i) => sum + Number(i.quantity), 0);
    const existing = all<any>('SELECT * FROM tickets WHERE booking_id = ? ORDER BY code', booking.id);
    let index = existing.length;
    if (index >= totalExpected) return;
    const session = one<any>('SELECT * FROM event_sessions WHERE listing_id = ? ORDER BY starts_at LIMIT 1', booking.listing_id);
    for (const item of items) {
      const details = parseJson<{ attendees?: string[]; sessionId?: string }>(item.details, {});
      const attendees = details.attendees ?? [];
      for (let n = 0; n < Number(item.quantity); n += 1) {
        index += 1;
        const id = `tkt_${booking.id}_${index}`;
        const code = `${booking.reference}-T${index}`;
        const holder = attendees[n]?.trim() || booking.customer_name;
        const sessionId = details.sessionId ?? session?.id ?? '';
        const qr_token = signQrToken({ typ: 'TICKET', id, booking: booking.reference });
        run(
          `INSERT OR IGNORE INTO tickets (id, booking_id, event_id, session_id, ticket_type_id, holder_name, code, qr_token, status, issued_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'VALID', ?)`,
          id, booking.id, booking.listing_id, sessionId, item.ref_id, holder, code, qr_token, issuedAt,
        );
      }
    }
    return;
  }
  const existing = one<any>('SELECT id FROM vouchers WHERE booking_id = ?', booking.id);
  if (existing) return;
  const listing = one<any>('SELECT title, attrs FROM listings WHERE id = ?', booking.listing_id);
  const selection = parseJson<Record<string, any>>(booking.selection, {});
  const attrs = parseJson<Record<string, any>>(listing?.attrs, {});
  const items = all<any>('SELECT * FROM booking_items WHERE booking_id = ? ORDER BY rowid', booking.id);
  const details: Record<string, unknown> = { listingTitle: listing?.title ?? '', reference: booking.reference, bookingStatus: booking.status, paymentStatus: booking.payment_status };
  if (booking.vertical === 'STAYS') {
    details.property = listing?.title;
    details.unit = selection.unitName ?? items[0]?.name ?? selection.unitTypeId;
    details.checkIn = selection.checkIn;
    details.checkOut = selection.checkOut;
    details.checkInTime = attrs.check_in;
    details.checkOutTime = attrs.check_out;
    details.addressNote = attrs.address_visibility;
  } else if (booking.vertical === 'VENUES') {
    details.venue = listing?.title;
    details.space = selection.spaceName ?? items[0]?.name;
    details.date = selection.date;
    details.startTime = selection.startTime;
    details.endTime = selection.endTime;
    details.layout = selection.layout;
    details.guests = selection.guests;
    details.handoverNote = 'Your host will contact you to confirm setup, access and handover times.';
  } else if (booking.vertical === 'VEHICLE_HIRE') {
    details.vehicle = selection.vehicleName ?? items[0]?.name;
    details.pickupAt = selection.pickupAt;
    details.returnAt = selection.returnAt;
    details.pickupLocation = selection.pickupLocation;
    details.returnLocation = selection.returnLocation;
    details.driverOption = selection.driverOption;
    details.documents = 'Bring your driving licence (self-drive) and national ID or passport, plus the refundable security deposit at pickup.';
  } else if (booking.vertical === 'APPOINTMENTS') {
    details.provider = listing?.title;
    details.service = selection.serviceName ?? items[0]?.name;
    details.staffName = selection.staffName ?? attrs.staffName;
    details.startAt = selection.startAt;
    details.deliveryMode = selection.deliveryMode;
    details.prep = attrs.prep_notes;
  } else if (booking.vertical === 'TRAVEL') {
    details.tour = listing?.title;
    details.departureId = selection.departureId;
    details.departureDate = selection.departureDate ?? items[0]?.details?.departureDate;
    details.departureTime = selection.departureTime ?? items[0]?.details?.departureTime;
    details.returnDate = selection.returnDate;
    details.reportingTime = selection.reportingTime ?? items[0]?.details?.reportingTime;
    details.pickupPoint = selection.pickupPoint ?? items[0]?.details?.pickupPoint;
    details.meetingPoint = selection.meetingPoint ?? items[0]?.details?.meetingPoint;
  }
  if (booking.vertical === 'STAYS' || booking.vertical === 'TRAVEL' || booking.vertical === 'APPOINTMENTS' || booking.vertical === 'EVENTS') {
    details.cancellationPolicyNote = attrs.cancellation ?? attrs.refund_policy ?? '';
  }
  const id = `vch_${booking.id}`;
  const code = `${booking.reference}-V`;
  const qr_token = signQrToken({ typ: 'VOUCHER', id, booking: booking.reference });
  run(
    `INSERT OR IGNORE INTO vouchers (id, booking_id, code, type, qr_token, details, issued_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id, booking.id, code, VOUCHER_TYPE[booking.vertical] ?? 'BOOKING_VOUCHER', qr_token, JSON.stringify(details), issuedAt,
  );
}

function releaseCouponForBooking(bookingId: string): void {
  const redemption = one<any>('SELECT * FROM coupon_redemptions WHERE booking_id = ?', bookingId);
  if (!redemption) return;
  run('DELETE FROM coupon_redemptions WHERE id = ?', redemption.id);
  run('UPDATE coupons SET used_count = MAX(0, used_count - 1), updated_at = ? WHERE id = ?', nowIso(), redemption.coupon_id);
}

/** Releases every active allocation (held or consumed) for a cancelled/declined booking. */
function releaseAllAllocations(bookingId: string, reason: string): void {
  const rows = allocationsForBooking(bookingId).filter((a) => a.status !== 'RELEASED');
  if (rows.length === 0) return;
  run(`UPDATE inventory_allocations SET status = 'RELEASED', released_at = ? WHERE booking_id = ? AND status IN ('HELD','CONSUMED')`, nowIso(), bookingId);
  for (const row of rows) {
    recordAudit({
      actorRole: 'SYSTEM', action: 'INVENTORY_RELEASED', entityType: 'booking', entityId: bookingId,
      summary: `Released ${row.quantity} × ${row.resource_type}:${row.resource_id} (${reason})`,
      before: { status: row.status }, after: { status: 'RELEASED' },
    });
  }
}

export interface CreateBookingInput {
  listingId: string;
  selection: Record<string, unknown>;
  customer: { name: string; email: string; phone: string };
  couponCode?: string | null;
  notes?: string;
  agentId?: string | null;
}

export interface CreateBookingResult {
  booking: Booking;
  quote: QuoteResult;
}

/**
 * Creates a booking atomically. Inventory is checked and held inside the same
 * IMMEDIATE transaction that inserts the booking, so two customers can never
 * buy the same last unit or seat.
 */
export async function createBooking(input: CreateBookingInput, actor: SessionUser | null, requestId?: string): Promise<CreateBookingResult> {
  const name = String(input.customer?.name ?? '').trim();
  const email = String(input.customer?.email ?? '').trim().toLowerCase();
  const phone = String(input.customer?.phone ?? '').trim();
  if (!name) throw unprocessable('Customer name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw unprocessable('A valid customer email is required.');
  if (phone.replace(/\D/g, '').length < 9) throw unprocessable('A valid customer phone number is required.');

  let notifyTemplate = '';
  const created = withTransaction(() => {
    releaseExpiredHolds();
    const listing = getListingWithInventory(input.listingId);
    if (!listing) throw notFound('Listing not found.');
    if (listing.status !== 'LIVE') {
      throw conflict('This listing is not open for booking right now.');
    }
    if (!listing.vertical) throw unprocessable('This listing cannot be booked online.');
    const mode = listing.booking_mode;
    const policy = listing.deposit_policy;
    const isEnquiry = mode === 'ENQUIRY' || policy === 'ENQUIRY';
    const quote = quoteListing(listing, input.selection, {
      couponCode: isEnquiry ? null : input.couponCode,
      userId: actor?.id ?? null,
      email,
    });
    if (!quote.ok) {
      throw unprocessable(quote.problems[0] ?? 'The selected booking options are not available.', { problems: quote.problems });
    }
    const breakdown = quote.breakdown;
    const requirements = quote.requirements;
    const normalized = { ...quote.normalizedSelection };

    // Enrich the stored selection with names used on vouchers/dashboards.
    if (listing.vertical === 'STAYS') {
      const unit = (listing.units ?? []).find((u) => u.id === normalized.unitTypeId);
      normalized.unitName = unit?.name ?? '';
    } else if (listing.vertical === 'VENUES') {
      const space = (listing.spaces ?? []).find((s) => s.id === normalized.spaceId);
      normalized.spaceName = space?.name ?? '';
    } else if (listing.vertical === 'VEHICLE_HIRE') {
      const vehicle = (listing.vehicles ?? []).find((v) => v.id === normalized.vehicleId);
      normalized.vehicleName = vehicle?.name ?? '';
    } else if (listing.vertical === 'APPOINTMENTS') {
      const service = (listing.services ?? []).find((s) => s.id === normalized.serviceId);
      const staff = (listing.staff ?? []).find((s) => s.id === (quote.resolvedStaffId ?? normalized.staffId));
      normalized.serviceName = service?.name ?? '';
      normalized.staffName = staff?.name ?? '';
      if (quote.resolvedStaffId) normalized.staffId = quote.resolvedStaffId;
    } else if (listing.vertical === 'TRAVEL') {
      const dep = (listing.departures ?? []).find((d) => d.id === normalized.departureId);
      normalized.departureDate = dep?.departure_date ?? '';
      normalized.departureTime = dep?.departure_time ?? '';
      normalized.returnDate = dep?.return_date ?? null;
      normalized.reportingTime = dep?.reporting_time ?? '';
      normalized.meetingPoint = dep?.meeting_point ?? '';
      if (!normalized.pickupPoint) normalized.pickupPoint = dep?.pickup_point ?? '';
    }

    const id = `bk_${randomUUID()}`;
    const reference = generateReference(listing.vertical);
    const now = nowIso();
    let status: BookingStatus;
    let holdExpiresAt: string | null = null;
    let confirmedAt: string | null = null;

    if (isEnquiry || mode === 'REQUEST') {
      status = 'PENDING_HOST';
    } else if (breakdown.depositDue > 0) {
      status = 'PENDING_PAYMENT';
      holdExpiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
    } else {
      status = 'CONFIRMED'; // pay-later / invoice policy
      confirmedAt = now;
    }

    // Check capacity before inserting the booking. The allocation rows are
    // written after the booking row exists because of the foreign key.
    const shouldHoldNow = !isEnquiry && mode === 'INSTANT';
    if (shouldHoldNow) assertCapacityOrConflict(requirements);

    const total = breakdown.total;
    const depositDue = breakdown.depositDue;
    const customerId = actor && actor.role === 'CUSTOMER' ? actor.id : actor ? actor.id : null;
    const agentId = input.agentId ?? (actor?.role === 'AGENT' ? actor.id : null);

    run(
      `INSERT INTO bookings (id, reference, vertical, listing_id, business_id, provider_id, customer_id, customer_name, customer_email, customer_phone,
        status, payment_status, fulfilment_status, currency, subtotal, fees, taxes, discount, total, deposit_due, amount_paid, balance_due,
        deposit_policy, selection, pricing, notes, hold_expires_at, confirmed_at, cancelled_at, completed_at, agent_id, coupon_code, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID', 'NOT_STARTED', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?)`,
      id, reference, listing.vertical, listing.id, listing.business_id, listing.provider_id, customerId, name, email, phone,
      status, listing.currency, breakdown.subtotal, breakdown.fees, breakdown.taxes, breakdown.discount, total, depositDue, total,
      isEnquiry ? 'ENQUIRY' : policy, JSON.stringify(normalized), JSON.stringify(breakdown), String(input.notes ?? '').slice(0, 2000),
      holdExpiresAt, confirmedAt, agentId, breakdown.coupon?.code ?? null, now, now,
    );

    // Hold inventory immediately for INSTANT bookings that require payment or are confirmed now.
    // (PAY_LATER bookings are allocated here and consumed a few lines below.)
    if (shouldHoldNow) {
      for (const req of requirements) insertAllocation(id, req);
    }

    for (const item of quote.items) {
      run(
        `INSERT INTO booking_items (id, booking_id, kind, ref_id, name, description, quantity, unit_price, total, start_at, end_at, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        `bi_${randomUUID()}`, id, item.kind, item.refId, item.name, item.description, item.quantity, item.unitPrice, item.total,
        item.startAt, item.endAt, JSON.stringify(item.details ?? {}),
      );
    }

    addHistory(id, null, status, null, 'UNPAID', actor ? { id: actor.id, role: actor.role } : { id: null, role: 'GUEST' }, 'Booking created');

    if (breakdown.coupon && breakdown.discount > 0) {
      const coupon = one<any>('SELECT id FROM coupons WHERE upper(code) = ?', breakdown.coupon.code.toUpperCase());
      if (coupon) {
        run(
          `INSERT INTO coupon_redemptions (id, coupon_id, booking_id, customer_id, customer_email, amount, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          `red_${randomUUID()}`, coupon.id, id, customerId, email, breakdown.discount, now,
        );
        run('UPDATE coupons SET used_count = used_count + 1, updated_at = ? WHERE id = ?', now, coupon.id);
      }
    }

    recordAudit({
      actorId: actor?.id ?? null, actorRole: actor?.role ?? 'GUEST', action: 'BOOKING_CREATED', entityType: 'booking', entityId: id,
      summary: `Booking ${reference} created for ${listing.title} (${status})`,
      after: { reference, status, total, depositDue, vertical: listing.vertical, listingId: listing.id },
      requestId: requestId ?? null,
    });

    if (status === 'CONFIRMED') {
      consumeAllocationsForBooking(id);
      issueVoucherAndTickets(id);
      notifyTemplate = 'booking_confirmation';
    } else if (isEnquiry) {
      notifyTemplate = 'booking_enquiry_received';
    } else if (status === 'PENDING_HOST') {
      notifyTemplate = 'booking_request_received';
    } else {
      notifyTemplate = 'booking_pending_payment';
    }

    const booking = getBookingFull(id)!;
    return { booking, quote };
  });

  if (notifyTemplate) await notifyBooking(created.booking.id, notifyTemplate);
  return created;
}

function actorCanManageBooking(booking: any, actor: SessionUser, opts: { allowCustomer?: boolean } = {}): boolean {
  if (actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN') return true;
  if (actor.role === 'PROVIDER_OWNER' || actor.role === 'PROVIDER_STAFF') {
    return businessIdsForUser(actor.id).includes(booking.business_id);
  }
  if (opts.allowCustomer && (booking.customer_id === actor.id || booking.agent_id === actor.id)) return true;
  return false;
}

/** Host approves a REQUEST or ENQUIRY booking. Re-prices against current data and allocates inventory. */
export async function approveBooking(idOrRef: string, actor: SessionUser, requestId?: string): Promise<Booking> {
  let template = '';
  const bookingId = withTransaction(() => {
    releaseExpiredHolds();
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor)) throw forbidden('You cannot approve this booking.');
    if (raw.status !== 'PENDING_HOST') throw conflict(`Only bookings awaiting host approval can be approved (current: ${raw.status}).`);
    const listing = getListingWithInventory(raw.listing_id);
    if (!listing) throw notFound('Listing not found.');
    const selection = parseJson<Record<string, unknown>>(raw.selection, {});
    const quote = quoteListing(listing, selection, {
      couponCode: raw.coupon_code, userId: raw.customer_id, email: raw.customer_email,
    });
    if (!quote.ok) throw unprocessable(quote.problems[0] ?? 'This booking can no longer be fulfilled as requested.', { problems: quote.problems });

    assertCapacityOrConflict(quote.requirements);
    for (const req of quote.requirements) insertAllocation(raw.id, req);

    const now = nowIso();
    const breakdown = quote.breakdown;
    const isEnquiry = listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY' || raw.deposit_policy === 'ENQUIRY';
    const nextStatus: BookingStatus = isEnquiry ? 'CONFIRMED' : 'PENDING_PAYMENT';
    const holdExpiresAt = isEnquiry ? null : new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
    const confirmedAt = isEnquiry ? now : null;

    run(
      `UPDATE bookings SET status = ?, subtotal = ?, fees = ?, taxes = ?, discount = ?, total = ?, deposit_due = ?, balance_due = ?, pricing = ?,
        hold_expires_at = ?, confirmed_at = ?, coupon_code = ?, updated_at = ? WHERE id = ?`,
      nextStatus, breakdown.subtotal, breakdown.fees, breakdown.taxes, breakdown.discount, breakdown.total, breakdown.depositDue,
      isEnquiry ? breakdown.total : breakdown.total, JSON.stringify(breakdown), holdExpiresAt, confirmedAt, breakdown.coupon?.code ?? null, now, raw.id,
    );
    run('DELETE FROM booking_items WHERE booking_id = ?', raw.id);
    for (const item of quote.items) {
      run(
        `INSERT INTO booking_items (id, booking_id, kind, ref_id, name, description, quantity, unit_price, total, start_at, end_at, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        `bi_${randomUUID()}`, raw.id, item.kind, item.refId, item.name, item.description, item.quantity, item.unitPrice, item.total,
        item.startAt, item.endAt, JSON.stringify(item.details ?? {}),
      );
    }
    // Sync coupon redemption amount with the re-priced discount.
    if (breakdown.coupon) {
      run('UPDATE coupon_redemptions SET amount = ? WHERE booking_id = ?', breakdown.discount, raw.id);
    } else {
      releaseCouponForBooking(raw.id);
    }
    addHistory(raw.id, raw.status, nextStatus, raw.payment_status, raw.payment_status, { id: actor.id, role: actor.role },
      isEnquiry ? 'Host approved enquiry — confirmed with quotation/balance recorded' : 'Host approved request — awaiting payment');
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'BOOKING_APPROVED', entityType: 'booking', entityId: raw.id,
      summary: `Booking ${raw.reference} approved by host`, before: { status: raw.status }, after: { status: nextStatus, total: breakdown.total, depositDue: breakdown.depositDue },
      requestId: requestId ?? null,
    });
    if (isEnquiry) {
      consumeAllocationsForBooking(raw.id);
      issueVoucherAndTickets(raw.id);
      template = 'booking_confirmation';
    } else {
      template = 'booking_approved_payment_required';
    }
    return raw.id as string;
  });
  if (template) await notifyBooking(bookingId, template);
  return getBookingFull(bookingId)!;
}

export async function declineBooking(idOrRef: string, actor: SessionUser, reason?: string, requestId?: string): Promise<Booking> {
  const bookingId = withTransaction(() => {
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor)) throw forbidden('You cannot decline this booking.');
    if (raw.status !== 'PENDING_HOST') throw conflict(`Only bookings awaiting host approval can be declined (current: ${raw.status}).`);
    const now = nowIso();
    run(`UPDATE bookings SET status = 'DECLINED', hold_expires_at = NULL, updated_at = ? WHERE id = ?`, now, raw.id);
    releaseAllAllocations(raw.id, 'Booking declined by host');
    releaseCouponForBooking(raw.id);
    addHistory(raw.id, raw.status, 'DECLINED', raw.payment_status, raw.payment_status, { id: actor.id, role: actor.role }, reason?.trim() || 'Declined by host');
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BOOKING_DECLINED', entityType: 'booking', entityId: raw.id, summary: `Booking ${raw.reference} declined${reason ? `: ${reason}` : ''}`, before: { status: raw.status }, after: { status: 'DECLINED' }, requestId: requestId ?? null });
    return raw.id as string;
  });
  await notifyBooking(bookingId, 'booking_declined');
  return getBookingFull(bookingId)!;
}

/** Cancels a booking, releases inventory and opens a refund request if money was verified as paid. */
export async function cancelBooking(idOrRef: string, actor: SessionUser, reason?: string, requestId?: string): Promise<Booking> {
  let notifyTemplate = 'booking_cancelled';
  const bookingId = withTransaction(() => {
    releaseExpiredHolds();
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor, { allowCustomer: true })) throw forbidden('You cannot cancel this booking.');
    if (['CANCELLED', 'DECLINED', 'EXPIRED', 'REFUNDED', 'COMPLETED'].includes(raw.status)) {
      throw conflict(`This booking cannot be cancelled (current status: ${raw.status}).`);
    }
    if (raw.status === 'REFUND_PENDING') throw conflict('A refund is already pending for this booking.');
    const now = nowIso();
    const paid = Number(raw.amount_paid ?? 0);
    let nextStatus: BookingStatus = 'CANCELLED';
    let nextPaymentStatus: PaymentStatus = raw.payment_status as PaymentStatus;
    if (paid > 0) {
      // A booking can be settled by several verified payments (deposit + balance).
      // The refund request is split across those payments so no single payment
      // is ever refunded for more than it actually received.
      const paidPayments = all<any>(`SELECT * FROM payments WHERE booking_id = ? AND status = 'PAID' ORDER BY confirmed_at`, raw.id);
      const existingRefund = one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE booking_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING','COMPLETED')`, raw.id);
      let remainingRefund = Math.max(0, Math.round((paid - Number(existingRefund?.total ?? 0)) * 100) / 100);
      let createdAny = false;
      for (const paidPayment of paidPayments) {
        if (remainingRefund <= 0.005) break;
        const already = Number(one<{ total: number | null }>(
          `SELECT SUM(amount) AS total FROM refunds WHERE payment_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING','COMPLETED')`, paidPayment.id,
        )?.total ?? 0);
        const available = Math.max(0, Math.round((Number(paidPayment.amount) - already) * 100) / 100);
        if (available <= 0.005) continue;
        const chunk = Math.min(remainingRefund, available);
        run(
          `INSERT INTO refunds (id, payment_id, booking_id, amount, currency, reason, requested_by, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'REQUESTED', ?, ?)`,
          `rfd_${randomUUID()}`, paidPayment.id, raw.id, chunk, raw.currency, reason?.trim() || 'Booking cancelled — refund requested', actor.id, now, now,
        );
        run(`UPDATE payments SET status = 'REFUND_PENDING', updated_at = ? WHERE id = ?`, now, paidPayment.id);
        remainingRefund = Math.round((remainingRefund - chunk) * 100) / 100;
        createdAny = true;
      }
      if (createdAny) {
        nextStatus = 'REFUND_PENDING';
        nextPaymentStatus = 'REFUND_PENDING';
        run(`UPDATE payouts SET status = 'ON_HOLD' WHERE business_id = ? AND status = 'PENDING'`, raw.business_id);
        notifyTemplate = 'refund_update';
      }
    }
    run(`UPDATE bookings SET status = ?, payment_status = ?, cancelled_at = ?, hold_expires_at = NULL, updated_at = ? WHERE id = ?`, nextStatus, nextPaymentStatus, now, now, raw.id);
    releaseAllAllocations(raw.id, 'Booking cancelled');
    if (paid <= 0) releaseCouponForBooking(raw.id);
    run(`UPDATE payments SET status = 'CANCELLED', updated_at = ? WHERE booking_id = ? AND status IN ('PENDING','PROCESSING')`, now, raw.id);
    run(`UPDATE commissions SET status = 'REVERSED', updated_at = ? WHERE booking_id = ? AND status IN ('PENDING','EARNED')`, now, raw.id);
    addHistory(raw.id, raw.status, nextStatus, raw.payment_status, nextPaymentStatus, { id: actor.id, role: actor.role }, reason?.trim() || 'Booking cancelled');
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'BOOKING_CANCELLED', entityType: 'booking', entityId: raw.id,
      summary: `Booking ${raw.reference} cancelled${reason ? `: ${reason}` : ''}`,
      before: { status: raw.status, paymentStatus: raw.payment_status }, after: { status: nextStatus, paymentStatus: nextPaymentStatus }, requestId: requestId ?? null,
    });
    return raw.id as string;
  });
  await notifyBooking(bookingId, notifyTemplate);
  return getBookingFull(bookingId)!;
}

export async function completeBooking(idOrRef: string, actor: SessionUser, requestId?: string): Promise<Booking> {
  const bookingId = withTransaction(() => {
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor)) throw forbidden('You cannot complete this booking.');
    if (raw.status !== 'CONFIRMED') throw conflict(`Only confirmed bookings can be marked completed (current: ${raw.status}).`);
    const now = nowIso();
    run(`UPDATE bookings SET status = 'COMPLETED', fulfilment_status = 'FULFILLED', completed_at = ?, updated_at = ? WHERE id = ?`, now, now, raw.id);
    run(`UPDATE commissions SET status = 'EARNED', updated_at = ? WHERE booking_id = ? AND status = 'PENDING'`, now, raw.id);
    addHistory(raw.id, raw.status, 'COMPLETED', raw.payment_status, raw.payment_status, { id: actor.id, role: actor.role }, 'Service delivered — booking completed');
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BOOKING_COMPLETED', entityType: 'booking', entityId: raw.id, summary: `Booking ${raw.reference} completed`, before: { status: raw.status }, after: { status: 'COMPLETED' }, requestId: requestId ?? null });
    return raw.id as string;
  });
  return getBookingFull(bookingId)!;
}

export async function markNoShow(idOrRef: string, actor: SessionUser, requestId?: string): Promise<Booking> {
  const bookingId = withTransaction(() => {
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor)) throw forbidden('You cannot update this booking.');
    if (raw.status !== 'CONFIRMED') throw conflict(`Only confirmed bookings can be marked as no-show (current: ${raw.status}).`);
    const now = nowIso();
    run(`UPDATE bookings SET status = 'NO_SHOW', fulfilment_status = 'NO_SHOW', updated_at = ? WHERE id = ?`, now, raw.id);
    addHistory(raw.id, raw.status, 'NO_SHOW', raw.payment_status, raw.payment_status, { id: actor.id, role: actor.role }, 'Customer did not attend');
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BOOKING_NO_SHOW', entityType: 'booking', entityId: raw.id, summary: `Booking ${raw.reference} marked no-show`, before: { status: raw.status }, after: { status: 'NO_SHOW' }, requestId: requestId ?? null });
    return raw.id as string;
  });
  return getBookingFull(bookingId)!;
}

/** Records host/service check-in against a confirmed booking (voucher handover / arrival). */
export async function checkInBooking(idOrRef: string, actor: SessionUser, note?: string, method = 'MANUAL'): Promise<Booking> {
  const bookingId = withTransaction(() => {
    const raw = bookingRow(idOrRef);
    if (!raw) throw notFound('Booking not found.');
    if (!actorCanManageBooking(raw, actor)) throw forbidden('You cannot check in this booking.');
    if (raw.status !== 'CONFIRMED') throw conflict(`Only confirmed bookings can be checked in (current: ${raw.status}).`);
    if (raw.fulfilment_status === 'CHECKED_IN' || raw.fulfilment_status === 'FULFILLED') throw conflict('This booking is already checked in.');
    if (raw.fulfilment_status === 'CANCELLED' || raw.fulfilment_status === 'NO_SHOW') throw conflict('This booking cannot be checked in.');
    const now = nowIso();
    const nextFulfilment: FulfilmentStatus = raw.vertical === 'STAYS' || raw.vertical === 'TRAVEL' ? 'CHECKED_IN' : 'CHECKED_IN';
    run(`UPDATE bookings SET fulfilment_status = ?, updated_at = ? WHERE id = ?`, nextFulfilment, now, raw.id);
    run(
      `INSERT INTO check_ins (id, booking_id, method, staff_id, result, note, created_at) VALUES (?, ?, ?, ?, 'CHECKED_IN', ?, ?)`,
      `chk_${randomUUID()}`, raw.id, method, actor.id, note ?? 'Checked in by staff', now,
    );
    addHistory(raw.id, raw.status, raw.status, raw.payment_status, raw.payment_status, { id: actor.id, role: actor.role }, 'Guest checked in');
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BOOKING_CHECKED_IN', entityType: 'booking', entityId: raw.id, summary: `Booking ${raw.reference} checked in`, after: { fulfilmentStatus: nextFulfilment }, requestId: null });
    return raw.id as string;
  });
  return getBookingFull(bookingId)!;
}

export interface CheckInResult {
  type: 'TICKET' | 'VOUCHER';
  message: string;
  ticket?: Ticket;
  bookingReference: string;
  checkedInAt: string;
}

/**
 * Validates a signed QR token against the authoritative ticket/voucher row and
 * records attendance once. A printed QR image is never sufficient on its own.
 */
export function checkInByToken(token: string, actor: SessionUser | null, note?: string): CheckInResult {
  const verified = verifyQrToken(token);
  if (!verified.valid || !verified.payload) throw unprocessable(`Invalid QR code: ${verified.reason ?? 'verification failed'}.`);
  const payload = verified.payload;
  // A duplicate scan must leave an ALREADY_CHECKED_IN audit row behind, so the
  // conflict is thrown *after* the transaction commits (throwing inside would
  // roll the row back).
  let duplicateError: string | null = null;
  const result = withTransaction((): CheckInResult | null => {
    const now = nowIso();
    if (payload.typ === 'TICKET') {
      const ticket = one<any>('SELECT * FROM tickets WHERE id = ?', payload.id);
      if (!ticket) throw notFound('Ticket not found.');
      if (ticket.booking_id && !one('SELECT id FROM bookings WHERE id = ? AND reference = ?', ticket.booking_id, payload.booking)) {
        throw unprocessable('This QR code does not match the booking it claims to be for.');
      }
      const booking = one<any>('SELECT * FROM bookings WHERE id = ?', ticket.booking_id);
      if (!booking || !['CONFIRMED', 'COMPLETED'].includes(booking.status)) throw conflict('The booking for this ticket is not confirmed.');
      if (ticket.status === 'CHECKED_IN') {
        run(`INSERT INTO check_ins (id, ticket_id, booking_id, token, method, staff_id, result, note, created_at) VALUES (?, ?, ?, ?, 'SCAN', ?, 'ALREADY_CHECKED_IN', ?, ?)`,
          `chk_${randomUUID()}`, ticket.id, ticket.booking_id, token.slice(0, 40), actor?.id ?? null, note ?? 'Duplicate scan blocked', now);
        duplicateError = 'This ticket has already been checked in. Duplicate entry blocked.';
        return null;
      }
      if (ticket.status === 'VOID') throw conflict('This ticket has been voided and cannot be admitted.');
      run(`UPDATE tickets SET status = 'CHECKED_IN' WHERE id = ? AND status = 'VALID'`, ticket.id);
      run(`INSERT INTO check_ins (id, ticket_id, booking_id, token, method, staff_id, result, note, created_at) VALUES (?, ?, ?, ?, 'SCAN', ?, 'ADMITTED', ?, ?)`,
        `chk_${randomUUID()}`, ticket.id, ticket.booking_id, token.slice(0, 40), actor?.id ?? null, note ?? 'Ticket scanned at entry', now);
      recordAudit({ actorId: actor?.id ?? null, actorRole: actor?.role ?? 'STAFF', action: 'TICKET_CHECKED_IN', entityType: 'ticket', entityId: ticket.id, summary: `Ticket ${ticket.code} admitted (booking ${booking.reference})`, after: { status: 'CHECKED_IN' } });
      const updated = one<any>('SELECT * FROM tickets WHERE id = ?', ticket.id) as Ticket;
      return { type: 'TICKET', message: `Ticket ${ticket.code} admitted — ${ticket.holder_name}`, ticket: updated, bookingReference: booking.reference, checkedInAt: now };
    }
    if (payload.typ === 'VOUCHER') {
      const voucher = one<any>('SELECT * FROM vouchers WHERE id = ?', payload.id);
      if (!voucher) throw notFound('Voucher not found.');
      const booking = one<any>('SELECT * FROM bookings WHERE id = ?', voucher.booking_id);
      if (!booking || booking.reference !== payload.booking) throw unprocessable('This voucher does not match the booking it claims to be for.');
      if (booking.status !== 'CONFIRMED') throw conflict(`Only confirmed bookings can be checked in (current: ${booking.status}).`);
      if (booking.fulfilment_status === 'CHECKED_IN' || booking.fulfilment_status === 'FULFILLED') throw conflict('This booking has already been checked in.');
      run(`UPDATE bookings SET fulfilment_status = 'CHECKED_IN', updated_at = ? WHERE id = ?`, now, booking.id);
      run(`INSERT INTO check_ins (id, booking_id, token, method, staff_id, result, note, created_at) VALUES (?, ?, ?, 'SCAN', ?, 'CHECKED_IN', ?, ?)`,
        `chk_${randomUUID()}`, booking.id, token.slice(0, 40), actor?.id ?? null, note ?? 'Voucher scanned at check-in', now);
      addHistory(booking.id, booking.status, booking.status, booking.payment_status, booking.payment_status, { id: actor?.id ?? null, role: actor?.role ?? 'STAFF' }, 'Voucher scanned — guest checked in');
      recordAudit({ actorId: actor?.id ?? null, actorRole: actor?.role ?? 'STAFF', action: 'VOUCHER_CHECKED_IN', entityType: 'booking', entityId: booking.id, summary: `Voucher ${voucher.code} checked in for booking ${booking.reference}`, after: { fulfilmentStatus: 'CHECKED_IN' } });
      return { type: 'VOUCHER', message: `Voucher ${voucher.code} accepted — ${booking.customer_name} checked in for booking ${booking.reference}`, bookingReference: booking.reference, checkedInAt: now };
    }
    throw unprocessable('Unsupported QR code type.');
  });
  if (duplicateError) throw conflict(duplicateError);
  return result!;
}

/** Secure booking retrieval: reference + contact email or phone must match. */
export function trackBooking(reference: string, contact: string): Booking {
  const raw = bookingRow(reference.trim().toUpperCase());
  if (!raw || raw.reference !== reference.trim().toUpperCase()) throw notFound('No booking was found for that reference.');
  const c = contact.trim().toLowerCase();
  const email = String(raw.customer_email).toLowerCase();
  const phoneDigits = String(raw.customer_phone).replace(/\D/g, '');
  const contactDigits = c.replace(/\D/g, '');
  const emailOk = c === email;
  const phoneOk = contactDigits.length >= 6 && (phoneDigits.endsWith(contactDigits) || contactDigits.endsWith(phoneDigits));
  if (!emailOk && !phoneOk) throw forbidden('The contact details do not match this booking reference.');
  return getBookingFull(raw.id)!;
}

export interface BookingListParams {
  scope: 'mine' | 'provider' | 'agent' | 'all';
  user: SessionUser;
  vertical?: string | null;
  status?: string | null;
  paymentStatus?: string | null;
  businessId?: string | null;
  listingId?: string | null;
  customerId?: string | null;
  q?: string | null;
  from?: string | null;
  to?: string | null;
  page?: number;
  pageSize?: number;
}

/** Paginated, filtered booking list with accurate totals across all pages. */
export function listBookings(params: BookingListParams): {
  data: Booking[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  summary: { total: number; totalValue: number; totalPaid: number; outstanding: number; byStatus: Array<{ status: string; count: number; total: number }> };
} {
  releaseExpiredHolds();
  const where: string[] = ['1=1'];
  const args: Array<string | number> = [];
  const scope = params.scope;

  if (scope === 'mine') {
    where.push('(b.customer_id = ? OR b.customer_email = ?)');
    args.push(params.user.id, params.user.email.toLowerCase());
  } else if (scope === 'agent') {
    where.push('b.agent_id = ?');
    args.push(params.user.id);
  } else if (scope === 'provider') {
    const ids = businessIdsForUser(params.user.id);
    if (ids.length === 0) return { data: [], pagination: { page: 1, pageSize: params.pageSize ?? 20, total: 0, totalPages: 1 }, summary: { total: 0, totalValue: 0, totalPaid: 0, outstanding: 0, byStatus: [] } };
    where.push(`b.business_id IN (${ids.map(() => '?').join(',')})`);
    args.push(...ids);
  }

  if (params.businessId) {
    if (scope === 'provider') {
      const ids = businessIdsForUser(params.user.id);
      if (ids.includes(params.businessId)) { where.push('b.business_id = ?'); args.push(params.businessId); }
      else { where.push('1=0'); }
    } else {
      where.push('b.business_id = ?'); args.push(params.businessId);
    }
  }
  if (params.vertical) { where.push('b.vertical = ?'); args.push(params.vertical); }
  if (params.status) {
    const statuses = params.status.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    if (statuses.length > 0) { where.push(`b.status IN (${statuses.map(() => '?').join(',')})`); args.push(...statuses); }
  }
  if (params.paymentStatus) { where.push('b.payment_status = ?'); args.push(params.paymentStatus); }
  if (params.listingId) { where.push('b.listing_id = ?'); args.push(params.listingId); }
  if (params.customerId) { where.push('b.customer_id = ?'); args.push(params.customerId); }
  if (params.q) {
    const like = `%${params.q.toLowerCase()}%`;
    where.push('(lower(b.reference) LIKE ? OR lower(b.customer_name) LIKE ? OR lower(b.customer_email) LIKE ? OR lower(l.title) LIKE ?)');
    args.push(like, like, like, like);
  }
  if (params.from) { where.push('b.created_at >= ?'); args.push(params.from); }
  if (params.to) {
    const to = params.to.length === 10 ? `${params.to}T23:59:59.999Z` : params.to;
    where.push('b.created_at <= ?'); args.push(to);
  }

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(params.pageSize ?? 20)));
  const whereSql = where.join(' AND ');
  const fromSql = 'FROM bookings b JOIN listings l ON l.id = b.listing_id';

  const totalRow = one<{ c: number }>(`SELECT COUNT(*) AS c ${fromSql} WHERE ${whereSql}`, ...args);
  const total = Number(totalRow?.c ?? 0);
  const agg = one<{ total_value: number | null; total_paid: number | null }>(
    `SELECT SUM(b.total) AS total_value, SUM(b.amount_paid) AS total_paid ${fromSql} WHERE ${whereSql}`, ...args,
  );
  const byStatus = all<{ status: string; count: number; total: number | null }>(
    `SELECT b.status AS status, COUNT(*) AS count, SUM(b.total) AS total ${fromSql} WHERE ${whereSql} GROUP BY b.status ORDER BY count DESC`, ...args,
  ).map((r) => ({ status: r.status, count: Number(r.count), total: Number(r.total ?? 0) }));

  const rows = all<any>(
    `SELECT b.id ${fromSql} WHERE ${whereSql} ORDER BY b.created_at DESC, b.rowid DESC LIMIT ? OFFSET ?`,
    ...args, pageSize, (page - 1) * pageSize,
  );
  const data = rows.map((r) => getBookingFull(r.id)).filter(Boolean) as Booking[];
  const totalValue = Math.round(Number(agg?.total_value ?? 0) * 100) / 100;
  const totalPaid = Math.round(Number(agg?.total_paid ?? 0) * 100) / 100;
  return {
    data,
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    summary: { total, totalValue, totalPaid, outstanding: Math.round((totalValue - totalPaid) * 100) / 100, byStatus },
  };
}

/** Asserts the actor may view a booking's private details. */
export function assertCanViewBooking(booking: any, actor: SessionUser): void {
  if (actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN' || actor.role === 'REVIEWER' || actor.role === 'FINANCE') return;
  if (actor.role === 'PROVIDER_OWNER' || actor.role === 'PROVIDER_STAFF') {
    if (businessIdsForUser(actor.id).includes(booking.business_id)) return;
    throw forbidden('This booking belongs to another business.');
  }
  if (booking.customer_id === actor.id || booking.customer_email === actor.email.toLowerCase() || booking.agent_id === actor.id) return;
  throw forbidden('You do not have access to this booking.');
}

export { mapListing };
