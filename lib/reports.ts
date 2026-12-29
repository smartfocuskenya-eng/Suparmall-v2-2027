import { all, one, parseJson } from './db';
import type { AdminOverview, Listing, ListingStatus, ProviderOverview } from './types';
import { businessIdsForUser } from './auth/session';
import { releaseExpiredHolds } from './inventory';
import { getListingWithInventory, mapListing, publicExclusionReason } from './listings/repository';
import { todayNairobi } from './time';

/* eslint-disable @typescript-eslint/no-explicit-any */

function count(sql: string, ...args: Array<string | number | null>): number {
  return Number(one<{ c: number }>(sql, ...args)?.c ?? 0);
}

function sum(sql: string, ...args: Array<string | number | null>): number {
  return Math.round(Number(one<{ s: number | null }>(sql, ...args)?.s ?? 0) * 100) / 100;
}

function inClause(ids: string[]): string {
  return ids.length === 0 ? "('__none__')" : `(${ids.map(() => '?').join(',')})`;
}

export function adminOverview(): AdminOverview & { generatedAt: string; currency: string; simulatorEnabled: boolean } {
  releaseExpiredHolds();
  const listings = {
    total: count('SELECT COUNT(*) AS c FROM listings'),
    live: count("SELECT COUNT(*) AS c FROM listings WHERE status = 'LIVE'"),
    pendingReview: count("SELECT COUNT(*) AS c FROM listings WHERE status = 'PENDING_REVIEW'"),
    draft: count("SELECT COUNT(*) AS c FROM listings WHERE status = 'DRAFT'"),
    approvedNotLive: count("SELECT COUNT(*) AS c FROM listings WHERE status = 'APPROVED'"),
    archived: count("SELECT COUNT(*) AS c FROM listings WHERE status = 'ARCHIVED'"),
  };
  const eventsTotal = count("SELECT COUNT(*) AS c FROM listings WHERE vertical = 'EVENTS'");
  const eventsPublic = all<any>("SELECT * FROM listings WHERE vertical = 'EVENTS'").filter(
    (row) => publicExclusionReason(mapListing(row)) === null,
  ).length;
  const amountReceived = sum("SELECT SUM(amount_paid) AS s FROM bookings WHERE payment_status IN ('PAID','PARTIALLY_PAID','PARTIALLY_REFUNDED','REFUND_PENDING','REFUNDED')");
  const amountOutstanding = sum("SELECT SUM(balance_due) AS s FROM bookings WHERE status IN ('PENDING_HOST','PENDING_PAYMENT','PAYMENT_PROCESSING','CONFIRMED') AND payment_status NOT IN ('REFUNDED','REFUND_PENDING')");
  return {
    users: count('SELECT COUNT(*) AS c FROM users'),
    providers: count('SELECT COUNT(*) AS c FROM businesses'),
    listings,
    bookings: {
      total: count('SELECT COUNT(*) AS c FROM bookings'),
      confirmed: count("SELECT COUNT(*) AS c FROM bookings WHERE status = 'CONFIRMED'"),
      pending: count("SELECT COUNT(*) AS c FROM bookings WHERE status IN ('PENDING_HOST','PENDING_PAYMENT','PAYMENT_PROCESSING')"),
      cancelled: count("SELECT COUNT(*) AS c FROM bookings WHERE status IN ('CANCELLED','DECLINED','EXPIRED')"),
      completed: count("SELECT COUNT(*) AS c FROM bookings WHERE status = 'COMPLETED'"),
    },
    payments: {
      paid: count("SELECT COUNT(*) AS c FROM payments WHERE status IN ('PAID','PARTIALLY_PAID')"),
      pending: count("SELECT COUNT(*) AS c FROM payments WHERE status IN ('PENDING','PROCESSING')"),
      failed: count("SELECT COUNT(*) AS c FROM payments WHERE status IN ('FAILED','TIMED_OUT','CANCELLED')"),
      amountReceived,
      amountOutstanding,
      currency: 'KES',
    },
    refunds: {
      requested: count("SELECT COUNT(*) AS c FROM refunds WHERE status IN ('REQUESTED','APPROVED','PROCESSING')"),
      completed: count("SELECT COUNT(*) AS c FROM refunds WHERE status = 'COMPLETED'"),
    },
    coupons: count('SELECT COUNT(*) AS c FROM coupons'),
    events: { total: eventsTotal, public: eventsPublic, excluded: eventsTotal - eventsPublic },
    integrations: {
      connected: count("SELECT COUNT(*) AS c FROM integrations WHERE status = 'CONNECTED'"),
      notConfigured: count("SELECT COUNT(*) AS c FROM integrations WHERE status IN ('NOT_CONFIGURED','AWAITING_SETUP')"),
    },
    generatedAt: new Date().toISOString(),
    currency: 'KES',
    simulatorEnabled: String(process.env.PAYMENTS_TEST_MODE ?? '').toLowerCase() === 'true' && process.env.NODE_ENV !== 'production',
  };
}

export interface EventAuditRow {
  id: string;
  title: string;
  status: ListingStatus;
  destination: string | null;
  isPublic: boolean;
  exclusionReason: string | null;
  sessions: Array<{ id: string; name: string; starts_at: string; ends_at: string; status: string; isUpcoming: boolean }>;
  ticketTypes: Array<{ id: string; name: string; price: number; quantity_total: number; sold: number; remaining: number; active: number }>;
  paidBookings: number;
  ticketsSold: number;
  revenuePaid: number;
  duplicateOf: string | null;
  updatedAt: string | null;
}

/** Reconciliation of every event listing: why it is or is not publicly visible. */
export function eventsAudit() {
  const now = Date.now();
  const rows = all<any>("SELECT * FROM listings WHERE vertical = 'EVENTS' ORDER BY created_at DESC");
  const events: EventAuditRow[] = rows.map((row) => {
    const listing = getListingWithInventory(row.id)!;
    const reason = publicExclusionReason(listing);
    const sessions = all<any>('SELECT * FROM event_sessions WHERE listing_id = ? ORDER BY starts_at', row.id).map((s) => ({
      id: s.id, name: s.name, starts_at: s.starts_at, ends_at: s.ends_at, status: s.status, isUpcoming: new Date(s.starts_at).getTime() > now,
    }));
    const ticketTypes = (listing.ticketTypes ?? []).map((t) => ({
      id: t.id, name: t.name, price: t.price, quantity_total: t.quantity_total, sold: Number(t.sold ?? 0), remaining: Number(t.remaining ?? 0), active: t.active,
    }));
    const paid = one<{ c: number; total: number | null }>(
      "SELECT COUNT(*) AS c, SUM(amount_paid) AS total FROM bookings WHERE listing_id = ? AND amount_paid > 0",
      row.id,
    );
    const paidBookings = Number(paid?.c ?? 0);
    const ticketsSold = Number(one<{ c: number | null }>("SELECT SUM(quantity) AS c FROM booking_items bi JOIN bookings b ON b.id = bi.booking_id WHERE b.listing_id = ? AND bi.kind = 'TICKET' AND b.status IN ('CONFIRMED','COMPLETED','REFUND_PENDING')", row.id)?.c ?? 0);
    return {
      id: listing.id, title: listing.title, status: listing.status, destination: listing.destination,
      isPublic: reason === null, exclusionReason: reason, sessions, ticketTypes,
      paidBookings, ticketsSold, revenuePaid: Number(paid?.total ?? 0),
      duplicateOf: typeof listing.attrs?.duplicate_of === 'string' ? listing.attrs.duplicate_of : null,
      updatedAt: listing.updated_at,
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    totals: {
      total: events.length,
      public: events.filter((e) => e.isPublic).length,
      excluded: events.filter((e) => !e.isPublic).length,
      liveButExcluded: events.filter((e) => e.status === 'LIVE' && !e.isPublic).length,
    },
    events,
  };
}

/** Approved-vs-public reconciliation for the whole catalogue. */
export function listingsReconciliation() {
  const now = new Date();
  const rows = all<any>('SELECT * FROM listings ORDER BY updated_at DESC');
  const items = rows.map((row) => {
    const listing = mapListing(row) as Listing;
    const reason = publicExclusionReason(listing, now);
    const provider = one<{ name: string }>('SELECT name FROM businesses WHERE id = ?', listing.business_id);
    return {
      id: listing.id, title: listing.title, market: listing.market, vertical: listing.vertical, status: listing.status,
      businessId: listing.business_id, providerName: provider?.name ?? '', priceFrom: listing.price_from,
      isPublic: reason === null && listing.status === 'LIVE', publicReason: reason, updatedAt: listing.updated_at,
    };
  });
  const byStatus: Record<string, number> = {};
  for (const item of items) byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
  return {
    generatedAt: now.toISOString(),
    totals: {
      total: items.length,
      live: items.filter((i) => i.status === 'LIVE').length,
      public: items.filter((i) => i.isPublic).length,
      liveButHidden: items.filter((i) => i.status === 'LIVE' && !i.isPublic).length,
      approvedNotPublished: items.filter((i) => i.status === 'APPROVED').length,
      byStatus,
    },
    liveButHidden: items.filter((i) => i.status === 'LIVE' && !i.isPublic),
    approvedNotPublished: items.filter((i) => i.status === 'APPROVED'),
    items,
  };
}

/** Finance reconciliation view: payments, ledger trial balance, commissions and refunds. */
export function paymentsReconciliation() {
  const payments = all<any>(
    `SELECT p.*, b.reference AS booking_reference, b.customer_name, b.business_id, b.listing_id, b.status AS booking_status, l.title AS listing_title, biz.name AS business_name
     FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN listings l ON l.id = b.listing_id LEFT JOIN businesses biz ON biz.id = b.business_id
     ORDER BY p.created_at DESC`,
  ).map((p) => ({ ...p, test_mode: p.provider === 'simulator' }));
  const ledger = all<any>(
    `SELECT account, currency, direction, COUNT(*) AS entries, SUM(amount) AS total FROM ledger_entries GROUP BY account, currency, direction ORDER BY account, direction`,
  ).map((r) => ({ ...r, entries: Number(r.entries), total: Math.round(Number(r.total ?? 0) * 100) / 100 }));
  const commissions = all<any>(
    `SELECT c.*, b.reference AS booking_reference, l.title AS listing_title FROM commissions c JOIN bookings b ON b.id = c.booking_id JOIN listings l ON l.id = b.listing_id ORDER BY c.created_at DESC`,
  );
  const refunds = all<any>(
    `SELECT r.*, b.reference AS booking_reference, p.reference AS payment_reference, p.provider AS payment_provider
     FROM refunds r JOIN bookings b ON b.id = r.booking_id JOIN payments p ON p.id = r.payment_id ORDER BY r.created_at DESC`,
  );
  const events = all<any>(
    `SELECT e.*, p.reference AS payment_reference FROM payment_events e LEFT JOIN payments p ON p.id = e.payment_id ORDER BY e.created_at DESC LIMIT 200`,
  );
  const exceptions = [
    ...payments.filter((p) => p.reconciliation_status === 'MISMATCH' || p.status === 'FAILED').map((p) => ({
      type: p.reconciliation_status === 'MISMATCH' ? 'PAYMENT_MISMATCH' : 'PAYMENT_FAILED',
      reference: p.reference, bookingReference: p.booking_reference, detail: p.failure_reason ?? p.reconciliation_status, amount: p.amount, currency: p.currency, createdAt: p.updated_at,
    })),
    ...refunds.filter((r) => r.status === 'FAILED').map((r) => ({
      type: 'REFUND_FAILED', reference: r.id, bookingReference: r.booking_reference, detail: r.failure_reason ?? '', amount: r.amount, currency: r.currency, createdAt: r.updated_at,
    })),
    ...events.filter((e) => ['UNMATCHED', 'AMOUNT_CURRENCY_MISMATCH', 'REJECTED_SIGNATURE', 'PROVIDER_MISMATCH'].includes(e.result)).map((e) => ({
      type: `EVENT_${e.result}`, reference: e.event_id, bookingReference: e.payment_reference ?? '', detail: `Provider ${e.provider} event ${e.event_type}`, amount: null as number | null, currency: '', createdAt: e.created_at,
    })),
  ];
  const paid = payments.filter((p) => ['PAID', 'PARTIALLY_PAID', 'PARTIALLY_REFUNDED', 'REFUND_PENDING'].includes(p.status));
  return {
    generatedAt: new Date().toISOString(),
    totals: {
      paymentsTotal: payments.length,
      paidCount: paid.length,
      received: Math.round(paid.reduce((s, p) => s + Number(p.received_amount ?? p.amount ?? 0), 0) * 100) / 100,
      pendingCount: payments.filter((p) => ['PENDING', 'PROCESSING'].includes(p.status)).length,
      failedCount: payments.filter((p) => ['FAILED', 'TIMED_OUT'].includes(p.status)).length,
      refundsPending: refunds.filter((r) => ['REQUESTED', 'APPROVED', 'PROCESSING'].includes(r.status)).length,
      refundsCompleted: refunds.filter((r) => r.status === 'COMPLETED').length,
      refundedAmount: Math.round(refunds.filter((r) => r.status === 'COMPLETED').reduce((s, r) => s + Number(r.amount), 0) * 100) / 100,
      simulatorPayments: payments.filter((p) => p.provider === 'simulator').length,
      exceptions: exceptions.length,
    },
    payments,
    ledger,
    commissions,
    refunds,
    events,
    exceptions,
  };
}

export function providerOverview(userId: string): ProviderOverview & { businessIds: string[]; businesses: Array<{ id: string; name: string; kyc_status: string }> } {
  releaseExpiredHolds();
  const ids = businessIdsForUser(userId);
  const businesses = ids.length === 0 ? [] : all<{ id: string; name: string; kyc_status: string }>(
    `SELECT id, name, kyc_status FROM businesses WHERE id IN ${inClause(ids)} ORDER BY name`, ...ids,
  );
  const empty: ProviderOverview & { businessIds: string[]; businesses: typeof businesses } = {
    listings: { total: 0, live: 0, pending: 0, draft: 0, changesRequested: 0 },
    todayBookings: 0, upcomingBookings: 0, pendingApprovals: 0, upcomingDepartures: 0, availableInventory: 0,
    occupancyNote: ids.length === 0 ? 'No business is linked to this account yet.' : 'No inventory configured yet.',
    paymentsReceived: 0, outstandingBalance: 0, refundRequests: 0, payoutStatus: ids.length === 0 ? 'No business linked' : 'No payout batches recorded yet',
    enquiries: 0, currency: 'KES', businessName: businesses.map((b) => b.name).join(', '), businessIds: ids, businesses,
  };
  if (ids.length === 0) return empty;
  const ph = inClause(ids);
  const today = todayNairobi();
  const listingStats = one<any>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN status = 'LIVE' THEN 1 ELSE 0 END) AS live,
       SUM(CASE WHEN status = 'PENDING_REVIEW' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft,
       SUM(CASE WHEN status = 'CHANGES_REQUESTED' THEN 1 ELSE 0 END) AS changes
     FROM listings WHERE business_id IN ${ph}`, ...ids,
  );
  const units = count(`SELECT COUNT(*) AS c FROM stay_unit_types u JOIN listings l ON l.id = u.listing_id WHERE l.business_id IN ${ph} AND u.active = 1`, ...ids);
  const spaces = count(`SELECT COUNT(*) AS c FROM venue_spaces s JOIN listings l ON l.id = s.listing_id WHERE l.business_id IN ${ph} AND s.active = 1`, ...ids);
  const vehicles = count(`SELECT COUNT(*) AS c FROM vehicle_instances v JOIN listings l ON l.id = v.listing_id WHERE l.business_id IN ${ph} AND v.active = 1 AND v.status = 'AVAILABLE'`, ...ids);
  const services = count(`SELECT COUNT(*) AS c FROM appointment_services s JOIN listings l ON l.id = s.listing_id WHERE l.business_id IN ${ph} AND s.active = 1`, ...ids);
  const departures = all<any>(
    `SELECT d.id, d.seats_total FROM tour_departures d JOIN listings l ON l.id = d.listing_id WHERE l.business_id IN ${ph} AND d.status = 'OPEN' AND d.departure_date >= ?`, ...ids, today,
  );
  const openSessions = count(`SELECT COUNT(*) AS c FROM event_sessions s JOIN listings l ON l.id = s.listing_id WHERE l.business_id IN ${ph} AND s.status = 'ACTIVE' AND s.starts_at > ?`, ...ids, new Date().toISOString());
  const paymentsReceived = sum(
    `SELECT SUM(p.received_amount) AS s FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE b.business_id IN ${ph} AND p.status IN ('PAID','PARTIALLY_PAID','PARTIALLY_REFUNDED','REFUND_PENDING','REFUNDED')`,
    ...ids,
  );
  const outstanding = sum(
    `SELECT SUM(b.balance_due) AS s FROM bookings b WHERE b.business_id IN ${ph} AND b.status IN ('PENDING_HOST','CONFIRMED','PENDING_PAYMENT','PAYMENT_PROCESSING') AND b.payment_status NOT IN ('REFUNDED','REFUND_PENDING')`,
    ...ids,
  );
  const latestPayout = one<{ status: string; created_at: string }>(`SELECT status, created_at FROM payouts WHERE business_id IN ${ph} ORDER BY created_at DESC LIMIT 1`, ...ids);
  return {
    businessIds: ids,
    businesses,
    businessName: businesses.map((b) => b.name).join(', '),
    listings: {
      total: Number(listingStats?.total ?? 0), live: Number(listingStats?.live ?? 0), pending: Number(listingStats?.pending ?? 0),
      draft: Number(listingStats?.draft ?? 0), changesRequested: Number(listingStats?.changes ?? 0),
    },
    todayBookings: count(`SELECT COUNT(*) AS c FROM bookings WHERE business_id IN ${ph} AND substr(created_at, 1, 10) = ?`, ...ids, today),
    upcomingBookings: count(`SELECT COUNT(*) AS c FROM bookings WHERE business_id IN ${ph} AND status IN ('CONFIRMED','PENDING_PAYMENT','PAYMENT_PROCESSING','PENDING_HOST')`, ...ids),
    pendingApprovals: count(`SELECT COUNT(*) AS c FROM bookings WHERE business_id IN ${ph} AND status = 'PENDING_HOST'`, ...ids),
    upcomingDepartures: departures.length,
    availableInventory: units + spaces + vehicles + services + departures.length + openSessions,
    occupancyNote: `${units} stay unit type(s), ${spaces} venue space(s), ${vehicles} vehicle(s) available, ${services} service(s), ${departures.length} open future departure(s), ${openSessions} active upcoming event session(s).`,
    paymentsReceived,
    outstandingBalance: outstanding,
    refundRequests: count(`SELECT COUNT(*) AS c FROM refunds r JOIN bookings b ON b.id = r.booking_id WHERE b.business_id IN ${ph} AND r.status IN ('REQUESTED','APPROVED','PROCESSING')`, ...ids),
    payoutStatus: latestPayout ? `Latest payout batch: ${latestPayout.status} (${latestPayout.created_at.slice(0, 10)})` : 'No payout batches recorded yet',
    enquiries: count(`SELECT COUNT(*) AS c FROM bookings WHERE business_id IN ${ph} AND (deposit_policy = 'ENQUIRY' OR deposit_policy = 'PAY_LATER')`, ...ids),
    currency: 'KES',
  };
}

export function providerCustomers(userId: string) {
  const ids = businessIdsForUser(userId);
  if (ids.length === 0) return [];
  return all<any>(
    `SELECT b.customer_id, b.customer_name, b.customer_email, b.customer_phone,
       COUNT(*) AS bookings_count, SUM(b.total) AS total_value, SUM(b.amount_paid) AS total_paid, MAX(b.created_at) AS last_booking_at,
       GROUP_CONCAT(DISTINCT b.vertical) AS verticals
     FROM bookings b WHERE b.business_id IN ${inClause(ids)}
     GROUP BY lower(b.customer_email) ORDER BY last_booking_at DESC`, ...ids,
  );
}

export function providerPayouts(userId: string) {
  const ids = businessIdsForUser(userId);
  const payouts = ids.length === 0 ? [] : all<any>(`SELECT * FROM payouts WHERE business_id IN ${inClause(ids)} ORDER BY created_at DESC`, ...ids);
  const payable = ids.length === 0 ? [] : all<any>(
    `SELECT l.account, l.currency, l.direction, SUM(l.amount) AS total
     FROM ledger_entries l JOIN bookings b ON b.id = l.booking_id
     WHERE b.business_id IN ${inClause(ids)} AND l.account IN ('PROVIDER_PAYABLE','PLATFORM_REVENUE')
     GROUP BY l.account, l.currency, l.direction`, ...ids,
  );
  return { payouts, ledger: payable };
}

export function providerStaff(userId: string) {
  const ids = businessIdsForUser(userId);
  if (ids.length === 0) return [];
  return all<any>(
    `SELECT m.id, m.business_id, b.name AS business_name, m.user_id, u.name, u.email, u.phone, u.role AS user_role, m.role, m.permissions, m.created_at
     FROM business_members m JOIN users u ON u.id = m.user_id JOIN businesses b ON b.id = m.business_id
     WHERE m.business_id IN ${inClause(ids)} ORDER BY b.name, u.name`, ...ids,
  );
}

export function agentOverview(userId: string) {
  const bookings = one<any>(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) AS confirmed,
       SUM(CASE WHEN status IN ('PENDING_HOST','PENDING_PAYMENT','PAYMENT_PROCESSING') THEN 1 ELSE 0 END) AS pending,
       SUM(total) AS total_value, SUM(amount_paid) AS total_paid
     FROM bookings WHERE agent_id = ?`, userId,
  );
  const commissions = all<any>(
    `SELECT status, COUNT(*) AS count, SUM(amount) AS total FROM commissions WHERE owner_type = 'AGENT' AND owner_id = ? GROUP BY status`, userId,
  );
  const customers = all<any>(
    `SELECT customer_name, customer_email, customer_phone, COUNT(*) AS bookings_count, SUM(total) AS total_value, MAX(created_at) AS last_booking_at
     FROM bookings WHERE agent_id = ? GROUP BY lower(customer_email) ORDER BY last_booking_at DESC`, userId,
  );
  return {
    bookings: {
      total: Number(bookings?.total ?? 0), confirmed: Number(bookings?.confirmed ?? 0), pending: Number(bookings?.pending ?? 0),
      totalValue: Number(bookings?.total_value ?? 0), totalPaid: Number(bookings?.total_paid ?? 0),
    },
    commissions: commissions.map((c) => ({ status: c.status, count: Number(c.count), total: Number(c.total ?? 0) })),
    customers,
  };
}

export function adminCustomers() {
  return all<any>(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
       (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = u.id OR lower(b.customer_email) = lower(u.email)) AS bookings_count,
       (SELECT COALESCE(SUM(b.total), 0) FROM bookings b WHERE b.customer_id = u.id OR lower(b.customer_email) = lower(u.email)) AS total_value
     FROM users u ORDER BY u.created_at DESC`,
  );
}

export function adminPayouts() {
  return all<any>(
    `SELECT p.*, b.name AS business_name FROM payouts p LEFT JOIN businesses b ON b.id = p.business_id ORDER BY p.created_at DESC`,
  );
}

export function adminCommissions() {
  return all<any>(
    `SELECT c.*, b.reference AS booking_reference, l.title AS listing_title,
       CASE WHEN c.owner_type = 'AGENT' THEN (SELECT name FROM users WHERE id = c.owner_id) ELSE 'Suparmall' END AS owner_name
     FROM commissions c JOIN bookings b ON b.id = c.booking_id JOIN listings l ON l.id = b.listing_id
     ORDER BY c.created_at DESC`,
  );
}

export function listingDetailForManager(listingId: string) {
  const listing = getListingWithInventory(listingId);
  if (!listing) return null;
  const reviews = all<any>('SELECT * FROM listing_reviews WHERE listing_id = ? ORDER BY created_at DESC', listingId);
  const bookings = all<any>(
    `SELECT b.id, b.reference, b.status, b.payment_status, b.customer_name, b.total, b.currency, b.created_at
     FROM bookings b WHERE b.listing_id = ? ORDER BY b.created_at DESC LIMIT 50`, listingId,
  );
  const blocks = all<any>('SELECT * FROM inventory_blocks WHERE listing_id = ? ORDER BY start_at', listingId);
  return { listing, reviews, bookings, blocks };
}

export { parseJson };
