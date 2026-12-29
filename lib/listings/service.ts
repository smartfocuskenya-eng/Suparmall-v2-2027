import { randomUUID } from 'node:crypto';
import { all, nowIso, one, parseJson, run } from '../db';
import { badRequest, conflict, forbidden, notFound, unprocessable } from '../api/errors';
import type { Listing, ListingStatus, SessionUser, Vertical } from '../types';
import { recordAudit } from '../audit';
import { assertBusinessAccess, businessIdsForUser } from '../auth/session';
import { getListingWithInventory, mapListing } from './repository';
import { seatsBooked } from '../inventory';
import { isValidDate, todayNairobi } from '../time';

/* eslint-disable @typescript-eslint/no-explicit-any */

const MARKETS = ['SHOP', 'PROPERTY', 'BOOKINGS', 'SERVICES', 'CLASSIFIEDS', 'PROFESSIONALS'];
const VERTICALS: Vertical[] = ['STAYS', 'VENUES', 'VEHICLE_HIRE', 'APPOINTMENTS', 'TRAVEL', 'EVENTS'];

export function listingMarketFor(vertical: string | null, market: string | null | undefined): string {
  if (vertical === 'TRAVEL') return 'TRAVEL';
  if (vertical === 'EVENTS') return 'EVENTS';
  if (vertical) return 'BOOKINGS';
  return market && MARKETS.includes(market) ? market : 'SHOP';
}

function canManageListing(user: SessionUser, listing: { business_id: string }): boolean {
  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') return true;
  if (user.role !== 'PROVIDER_OWNER') return false;
  return businessIdsForUser(user.id).includes(listing.business_id);
}

function assertManageListing(user: SessionUser, listing: any): void {
  if (!canManageListing(user, listing)) throw forbidden('You can only manage listings belonging to your own business.');
}

function assertReviewer(user: SessionUser): void {
  if (!['ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role)) throw forbidden('Marketplace review permission is required.');
}

export interface CreateListingInput {
  businessId?: string | null;
  market?: string | null;
  vertical?: string | null;
  category?: string;
  title?: string;
  summary?: string;
  description?: string;
  country?: string | null;
  destination?: string | null;
  town?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  images?: string[];
  attrs?: Record<string, unknown>;
  currency?: string;
  price_from?: number | null;
  pricing_basis?: string | null;
  deposit_policy?: string;
  deposit_value?: number;
  cancellation_policy?: string;
  booking_mode?: string;
}

export function createListing(input: CreateListingInput, user: SessionUser, requestId?: string): Listing {
  const businessId = input.businessId || businessIdsForUser(user.id)[0];
  if (!businessId) throw unprocessable('Choose a business you own for this listing.');
  assertBusinessAccess(user, businessId);
  if (!['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) throw forbidden('Only a business owner can create listings.');
  const business = one<any>('SELECT * FROM businesses WHERE id = ?', businessId);
  if (!business) throw notFound('Business not found.');

  const title = String(input.title ?? '').trim();
  if (title.length < 3) throw unprocessable('Listing title must be at least 3 characters.');
  let vertical = (input.vertical ?? null) as string | null;
  if (vertical && !VERTICALS.includes(vertical as Vertical)) throw unprocessable('Unknown booking vertical.');
  let market = listingMarketFor(vertical, input.market);
  if (!vertical && !MARKETS.includes(market)) throw unprocessable('Choose a valid marketplace.');
  if (vertical === 'VEHICLE_HIRE') market = 'BOOKINGS';

  const bookingVertical = vertical !== null;
  let depositPolicy = String(input.deposit_policy ?? 'FULL');
  let bookingMode = String(input.booking_mode ?? 'INSTANT');
  if (bookingVertical) {
    if (!['FULL', 'PERCENT', 'FIXED', 'ENQUIRY', 'PAY_LATER'].includes(depositPolicy)) throw unprocessable('Invalid deposit policy.');
    if (!['INSTANT', 'REQUEST', 'ENQUIRY'].includes(bookingMode)) throw unprocessable('Invalid booking mode.');
    if (bookingMode === 'ENQUIRY') { depositPolicy = 'ENQUIRY'; }
    if (depositPolicy === 'ENQUIRY') { bookingMode = bookingMode === 'ENQUIRY' ? 'ENQUIRY' : bookingMode; }
    if (depositPolicy === 'PERCENT') {
      const v = Number(input.deposit_value ?? 0);
      if (!(v > 0 && v <= 100)) throw unprocessable('Percentage deposit must be between 1 and 100.');
    }
    if (depositPolicy === 'FIXED' && !(Number(input.deposit_value ?? 0) > 0)) throw unprocessable('Fixed deposit must be greater than zero.');
  } else {
    bookingMode = 'ENQUIRY';
    depositPolicy = 'PAY_LATER';
  }

  const id = `lst_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = nowIso();
  run(
    `INSERT INTO listings (id, business_id, provider_id, market, vertical, category, title, summary, description, country, destination, town, address, lat, lng,
      images, attrs, currency, price_from, pricing_basis, deposit_policy, deposit_value, cancellation_policy, booking_mode, status, review_note, version, published_at, created_at, updated_at, last_saved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', NULL, 1, NULL, ?, ?, ?)`,
    id, businessId, business.owner_id, market, vertical, String(input.category ?? '').trim(), title,
    String(input.summary ?? '').trim(), String(input.description ?? '').trim(), input.country ?? 'Kenya', input.destination ?? null, input.town ?? null, input.address ?? null,
    input.lat ?? null, input.lng ?? null, JSON.stringify(Array.isArray(input.images) ? input.images.filter((i) => typeof i === 'string' && i.trim()) : []),
    JSON.stringify(input.attrs && typeof input.attrs === 'object' ? input.attrs : {}), String(input.currency ?? 'KES').toUpperCase(),
    input.price_from ?? null, input.pricing_basis ?? null, depositPolicy, Number(input.deposit_value ?? 0), String(input.cancellation_policy ?? ''),
    bookingMode, now, now, now,
  );
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'LISTING_CREATED', entityType: 'listing', entityId: id, summary: `Listing draft “${title}” created (${vertical ?? market})`, after: { title, market, vertical, status: 'DRAFT' }, requestId: requestId ?? null });
  return mapListing(one<any>('SELECT * FROM listings WHERE id = ?', id));
}

const PATCHABLE: Record<string, 'string' | 'number' | 'json' | 'nullable_string'> = {
  title: 'string', summary: 'string', description: 'string', category: 'string', country: 'nullable_string', destination: 'nullable_string',
  town: 'nullable_string', address: 'nullable_string', lat: 'number', lng: 'number', images: 'json', attrs: 'json', currency: 'string',
  price_from: 'number', pricing_basis: 'nullable_string', deposit_policy: 'string', deposit_value: 'number', cancellation_policy: 'string',
  booking_mode: 'string',
};

/**
 * Saves a listing draft with optimistic concurrency. `expectedVersion` must
 * match the stored version, otherwise a 409 VERSION_CONFLICT is returned with
 * the current version so the editor can show a conflict instead of silently
 * overwriting a newer save from another device.
 */
export function updateListing(id: string, patch: Record<string, unknown>, expectedVersion: number | null, user: SessionUser, requestId?: string): { listing: Listing; conflict?: never } {
  const row = one<any>('SELECT * FROM listings WHERE id = ?', id);
  if (!row) throw notFound('Listing not found.');
  assertManageListing(user, row);

  if (expectedVersion !== null && expectedVersion !== undefined && Number(expectedVersion) !== Number(row.version)) {
    throw conflict('This listing was changed on another device or session. Reload the latest version before saving, or review the conflicting fields.', {
      code: 'VERSION_CONFLICT', currentVersion: row.version, yourVersion: expectedVersion, lastSavedAt: row.last_saved_at, current: { title: row.title, summary: row.summary, price_from: row.price_from, updated_at: row.updated_at },
    });
  }
  const next: Record<string, any> = { ...row };
  for (const [key, kind] of Object.entries(PATCHABLE)) {
    if (!(key in patch)) continue;
    const raw = patch[key];
    if (kind === 'number') {
      if (raw === null || raw === '' || raw === undefined) { next[key] = key === 'price_from' || key === 'lat' || key === 'lng' ? null : 0; continue; }
      const n = Number(raw);
      if (!Number.isFinite(n)) throw unprocessable(`${key} must be a number.`);
      next[key] = n;
    } else if (kind === 'nullable_string') {
      next[key] = raw === null || raw === undefined || raw === '' ? null : String(raw).trim();
    } else if (kind === 'json') {
      next[key] = JSON.stringify(raw ?? (key === 'images' ? [] : {}));
    } else {
      next[key] = String(raw ?? '').trim();
    }
  }
  if (typeof next.title !== 'string' || next.title.length < 3) throw unprocessable('Listing title must be at least 3 characters.');
  if (next.images) {
    const imgs = parseJson<string[]>(next.images, []);
    if (!Array.isArray(imgs)) next.images = '[]';
  }
  if (next.currency) next.currency = String(next.currency).toUpperCase();
  if (row.vertical) {
    if (!['FULL', 'PERCENT', 'FIXED', 'ENQUIRY', 'PAY_LATER'].includes(next.deposit_policy)) throw unprocessable('Invalid deposit policy.');
    if (!['INSTANT', 'REQUEST', 'ENQUIRY'].includes(next.booking_mode)) throw unprocessable('Invalid booking mode.');
    if (!['STAYS', 'VENUES', 'VEHICLE_HIRE', 'APPOINTMENTS', 'TRAVEL', 'EVENTS'].includes(row.vertical)) throw unprocessable('Invalid vertical.');
    if (next.booking_mode === 'ENQUIRY' || next.deposit_policy === 'ENQUIRY') {
      next.booking_mode = 'ENQUIRY';
      next.deposit_policy = 'ENQUIRY';
      next.deposit_value = 0;
    }
    if (next.deposit_policy === 'PERCENT' && !(Number(next.deposit_value) > 0 && Number(next.deposit_value) <= 100)) throw unprocessable('Percentage deposit must be between 1 and 100.');
    if (next.deposit_policy === 'FIXED' && !(Number(next.deposit_value) > 0)) throw unprocessable('Fixed deposit must be greater than zero.');
    if (next.deposit_policy === 'FULL' || next.deposit_policy === 'PAY_LATER') next.deposit_value = 0;
  } else {
    next.booking_mode = 'ENQUIRY';
    next.deposit_policy = 'PAY_LATER';
  }

  const now = nowIso();
  const newVersion = Number(row.version) + 1;
  run(
    `UPDATE listings SET title = ?, summary = ?, description = ?, category = ?, country = ?, destination = ?, town = ?, address = ?, lat = ?, lng = ?, images = ?, attrs = ?,
       currency = ?, price_from = ?, pricing_basis = ?, deposit_policy = ?, deposit_value = ?, cancellation_policy = ?, booking_mode = ?, version = ?, updated_at = ?, last_saved_at = ?
     WHERE id = ? AND version = ?`,
    next.title, next.summary, next.description, next.category, next.country, next.destination, next.town, next.address, next.lat, next.lng, next.images, next.attrs,
    next.currency, next.price_from, next.pricing_basis, next.deposit_policy, next.deposit_value, next.cancellation_policy, next.booking_mode, newVersion, now, now, id, row.version,
  );
  recordAudit({
    actorId: user.id, actorRole: user.role, action: 'LISTING_SAVED', entityType: 'listing', entityId: id,
    summary: `Draft saved (version ${newVersion})`, before: { version: row.version, title: row.title }, after: { version: newVersion, title: next.title }, requestId: requestId ?? null,
  });
  return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', id)) };
}

/** Keeps the public "from" price aligned with real inventory; missing price stays null (Price on request). */
export function syncListingPrice(listingId: string): void {
  const listing = one<any>('SELECT * FROM listings WHERE id = ?', listingId);
  if (!listing || !listing.vertical) return;
  const now = nowIso();
  let priceFrom: number | null = null;
  let basis: string | null = listing.pricing_basis;
  const enquiry = listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY';

  if (!enquiry) {
    if (listing.vertical === 'STAYS') {
      const row = one<{ p: number | null }>('SELECT MIN(base_rate) AS p FROM stay_unit_types WHERE listing_id = ? AND active = 1 AND base_rate IS NOT NULL AND base_rate > 0', listingId);
      priceFrom = row?.p ?? null; basis = 'per unit per night';
    } else if (listing.vertical === 'VENUES') {
      const row = one<{ p: number | null }>('SELECT MIN(hourly_rate) AS p FROM venue_spaces WHERE listing_id = ? AND active = 1 AND hourly_rate > 0', listingId);
      priceFrom = row?.p ?? null; basis = 'per hour (lowest space rate)';
    } else if (listing.vertical === 'VEHICLE_HIRE') {
      const row = one<{ p: number | null }>("SELECT MIN(daily_rate) AS p FROM vehicle_instances WHERE listing_id = ? AND active = 1 AND status = 'AVAILABLE' AND daily_rate > 0", listingId);
      priceFrom = row?.p ?? null; basis = 'per day';
    } else if (listing.vertical === 'APPOINTMENTS') {
      const row = one<{ p: number | null }>('SELECT MIN(price) AS p FROM appointment_services WHERE listing_id = ? AND active = 1 AND price > 0', listingId);
      priceFrom = row?.p ?? null; basis = 'per service';
    } else if (listing.vertical === 'TRAVEL') {
      const today = todayNairobi();
      const row = one<{ p: number | null }>(
        `SELECT MIN(price_adult) AS p FROM tour_departures WHERE listing_id = ? AND status = 'OPEN' AND departure_date >= ? AND price_adult IS NOT NULL AND price_adult > 0`,
        listingId, today,
      );
      priceFrom = row?.p ?? null; basis = 'per adult';
    } else if (listing.vertical === 'EVENTS') {
      const row = one<{ p: number | null }>(
        `SELECT MIN(t.price) AS p FROM ticket_types t JOIN event_sessions s ON s.id = t.session_id
         WHERE t.listing_id = ? AND t.active = 1 AND t.price > 0 AND s.status = 'ACTIVE' AND s.starts_at > ?`,
        listingId, now,
      );
      priceFrom = row?.p ?? null; basis = 'per ticket';
    }
  } else {
    priceFrom = null; basis = null;
  }
  if (priceFrom !== listing.price_from || basis !== listing.pricing_basis) {
    run('UPDATE listings SET price_from = ?, pricing_basis = ?, updated_at = ? WHERE id = ?', priceFrom, basis, now, listingId);
  }
}

/** Explains why a listing is not complete enough to submit for review or approve. */
export function listingIssues(listingId: string): string[] {
  const listing = getListingWithInventory(listingId);
  if (!listing) return ['Listing not found.'];
  const issues: string[] = [];
  if (!listing.title || listing.title.trim().length < 3) issues.push('Add a listing title.');
  if (!listing.summary || listing.summary.trim().length < 10) issues.push('Add a short summary (at least 10 characters).');
  if (!listing.description || listing.description.trim().length < 20) issues.push('Add a description of at least 20 characters.');
  if (!listing.destination) issues.push('Add a destination.');
  if (!listing.images || listing.images.length === 0) issues.push('Add at least one image.');
  if (!listing.cancellation_policy || listing.cancellation_policy.trim().length < 10) issues.push('Add a cancellation policy.');
  if (!['KES', 'USD'].includes(listing.currency)) issues.push('Currency must be KES or USD.');
  const enquiry = listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY';
  if (listing.vertical) {
    if (listing.category === '') issues.push('Choose a category.');
    if (listing.deposit_policy === 'PERCENT' && !(listing.deposit_value > 0 && listing.deposit_value <= 100)) issues.push('Set a percentage deposit between 1 and 100.');
    if (listing.deposit_policy === 'FIXED' && !(listing.deposit_value > 0)) issues.push('Set a fixed deposit amount.');
  }
  switch (listing.vertical) {
    case 'STAYS': {
      const units = listing.units ?? [];
      if (units.length === 0) issues.push('Add at least one unit type (rooms are not separate listings).');
      for (const u of units) {
        if (!enquiry && !(u.base_rate && u.base_rate > 0)) issues.push(`${u.name}: set a nightly rate (or switch the listing to enquiry-only).`);
        if (u.total_units < 1) issues.push(`${u.name}: total units must be at least 1.`);
        if (u.max_adults < 1) issues.push(`${u.name}: maximum adults must be at least 1.`);
      }
      break;
    }
    case 'VENUES': {
      const spaces = listing.spaces ?? [];
      if (spaces.length === 0) issues.push('Add at least one hireable space.');
      for (const s of spaces) {
        if (Object.keys(s.capacity_layouts).length === 0) issues.push(`${s.name}: configure at least one capacity layout.`);
        if (!(s.hourly_rate > 0)) issues.push(`${s.name}: set an hourly rate.`);
      }
      break;
    }
    case 'VEHICLE_HIRE': {
      const vehicles = listing.vehicles ?? [];
      if (vehicles.length === 0) issues.push('Add at least one vehicle.');
      for (const v of vehicles) {
        if (!(v.daily_rate > 0)) issues.push(`${v.name}: set a daily rate.`);
        if (!v.self_drive && !v.chauffeur) issues.push(`${v.name}: enable self-drive or chauffeur.`);
      }
      break;
    }
    case 'APPOINTMENTS': {
      const services = listing.services ?? [];
      if (services.length === 0) issues.push('Add at least one bookable service.');
      for (const s of services) {
        if (!(s.price > 0)) issues.push(`${s.name}: set a price.`);
        if (s.duration_min < 5) issues.push(`${s.name}: duration must be at least 5 minutes.`);
      }
      if ((listing.staff ?? []).length === 0) issues.push('Add at least one staff member with a working schedule.');
      else if (!(listing.staff ?? []).some((s) => (s.schedules ?? []).length > 0)) issues.push('At least one staff member needs a working schedule.');
      break;
    }
    case 'TRAVEL': {
      const today = todayNairobi();
      const deps = (listing.departures ?? []).filter((d) => d.status === 'OPEN' && d.departure_date >= today);
      if (deps.length === 0) issues.push('Add at least one future OPEN departure — a tour without departures cannot be booked.');
      for (const d of deps) {
        if (!(d.seats_total > 0)) issues.push(`Departure ${d.departure_date}: seats must be greater than zero.`);
        if (!(d.price_adult && d.price_adult > 0)) issues.push(`Departure ${d.departure_date}: set an adult price.`);
      }
      break;
    }
    case 'EVENTS': {
      const sessions = (listing.sessions ?? []).filter((s) => s.status === 'ACTIVE');
      if (sessions.length === 0) issues.push('Add at least one active event session.');
      const future = sessions.filter((s) => new Date(s.starts_at).getTime() > Date.now());
      if (sessions.length > 0 && future.length === 0) issues.push('All sessions are in the past — add an upcoming session.');
      if ((listing.ticketTypes ?? []).length === 0) issues.push('Add at least one ticket type.');
      for (const s of future) {
        const tts = (listing.ticketTypes ?? []).filter((t) => t.session_id === s.id);
        if (tts.length === 0) issues.push(`${s.name}: add at least one ticket type.`);
        for (const t of tts) {
          if (!(t.price > 0)) issues.push(`${t.name}: price must be greater than zero.`);
          if (!(t.quantity_total > 0)) issues.push(`${t.name}: quantity must be greater than zero.`);
        }
      }
      break;
    }
    default:
      break;
  }
  return issues;
}

export type ListingAction =
  | 'submit' | 'approve' | 'request_changes' | 'reject' | 'suspend' | 'publish' | 'archive' | 'duplicate' | 'restore';

function addReviewRow(listingId: string, reviewerId: string, action: string, note: string | null): void {
  run('INSERT INTO listing_reviews (id, listing_id, reviewer_id, action, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    `lrv_${randomUUID()}`, listingId, reviewerId, action, note, nowIso());
}

export function performListingAction(listingId: string, action: ListingAction, payload: { note?: string; publish?: boolean }, user: SessionUser, requestId?: string): { listing: Listing; duplicatedFrom?: string; issues?: string[] } {
  const row = one<any>('SELECT * FROM listings WHERE id = ?', listingId);
  if (!row) throw notFound('Listing not found.');
  const note = String(payload.note ?? '').trim();
  const now = nowIso();
  const base = { actorId: user.id, actorRole: user.role, entityType: 'listing', entityId: listingId, requestId: requestId ?? null };

  if (action === 'duplicate') {
    assertManageListing(user, row);
    const newId = `lst_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const copyStatus: ListingStatus = 'DRAFT';
    run(
      `INSERT INTO listings (id, business_id, provider_id, market, vertical, category, title, summary, description, country, destination, town, address, lat, lng, images, attrs, currency,
         price_from, pricing_basis, deposit_policy, deposit_value, cancellation_policy, booking_mode, status, review_note, version, published_at, created_at, updated_at, last_saved_at)
       SELECT ?, business_id, provider_id, market, vertical, category, ?, summary, description, country, destination, town, address, lat, lng, images, attrs, currency,
         price_from, pricing_basis, deposit_policy, deposit_value, cancellation_policy, booking_mode, ?, NULL, 1, NULL, ?, ?, ?
       FROM listings WHERE id = ?`,
      newId, `${row.title} (copy)`, copyStatus, now, now, now, listingId,
    );
    recordAudit({ ...base, action: 'LISTING_DUPLICATED', entityId: newId, summary: `Listing duplicated from ${listingId} as a new DRAFT (inventory must be configured separately)` });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', newId)), duplicatedFrom: listingId };
  }

  if (action === 'submit') {
    assertManageListing(user, row);
    if (!['DRAFT', 'CHANGES_REQUESTED', 'REJECTED'].includes(row.status)) throw conflict(`A listing in status ${row.status} cannot be submitted for review.`);
    syncListingPrice(row.id);
    const issues = listingIssues(row.id);
    if (issues.length > 0) throw unprocessable('The listing is not ready for review yet. Fix the listed issues first.', { issues });
    run(`UPDATE listings SET status = 'PENDING_REVIEW', review_note = NULL, updated_at = ? WHERE id = ?`, now, row.id);
    addReviewRow(row.id, user.id, 'SUBMITTED', null);
    recordAudit({ ...base, action: 'LISTING_SUBMITTED', summary: `Listing “${row.title}” submitted for review`, before: { status: row.status }, after: { status: 'PENDING_REVIEW' } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'archive') {
    if (!canManageListing(user, row)) assertReviewer(user);
    if (row.status === 'ARCHIVED') throw conflict('This listing is already archived.');
    run(`UPDATE listings SET status = 'ARCHIVED', updated_at = ? WHERE id = ?`, now, row.id);
    addReviewRow(row.id, user.id, 'ARCHIVED', note || null);
    recordAudit({ ...base, action: 'LISTING_ARCHIVED', summary: `Listing “${row.title}” archived (record and history preserved)`, before: { status: row.status }, after: { status: 'ARCHIVED' } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'restore') {
    assertReviewer(user);
    if (row.status !== 'ARCHIVED' && row.status !== 'SUSPENDED') throw conflict('Only archived or suspended listings can be restored to review.');
    run(`UPDATE listings SET status = 'PENDING_REVIEW', updated_at = ? WHERE id = ?`, now, row.id);
    recordAudit({ ...base, action: 'LISTING_RESTORED', summary: `Listing “${row.title}” restored to review`, before: { status: row.status }, after: { status: 'PENDING_REVIEW' } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  // All remaining actions are marketplace-review decisions.
  assertReviewer(user);

  if (action === 'approve') {
    if (row.status !== 'PENDING_REVIEW') throw conflict(`Only listings pending review can be approved (current: ${row.status}).`);
    const issues = listingIssues(row.id);
    if (issues.length > 0) throw unprocessable('This listing cannot be approved until the issues are resolved.', { issues });
    syncListingPrice(row.id);
    const publish = payload.publish !== false;
    const nextStatus: ListingStatus = publish ? 'LIVE' : 'APPROVED';
    run(`UPDATE listings SET status = ?, review_note = ?, published_at = ?, updated_at = ? WHERE id = ?`,
      nextStatus, note || null, publish ? now : row.published_at, now, row.id);
    addReviewRow(row.id, user.id, publish ? 'APPROVED_AND_PUBLISHED' : 'APPROVED', note || null);
    recordAudit({ ...base, action: publish ? 'LISTING_APPROVED_AND_PUBLISHED' : 'LISTING_APPROVED', summary: `Listing “${row.title}” ${publish ? 'approved and published' : 'approved (not yet published)'}`, before: { status: row.status }, after: { status: nextStatus } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'publish') {
    if (row.status !== 'APPROVED') throw conflict(`Only approved listings can be published (current: ${row.status}).`);
    const issues = listingIssues(row.id);
    if (issues.length > 0) throw unprocessable('This listing cannot be published until the issues are resolved.', { issues });
    syncListingPrice(row.id);
    run(`UPDATE listings SET status = 'LIVE', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`, now, now, row.id);
    addReviewRow(row.id, user.id, 'PUBLISHED', note || null);
    recordAudit({ ...base, action: 'LISTING_PUBLISHED', summary: `Listing “${row.title}” published`, before: { status: row.status }, after: { status: 'LIVE' } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'request_changes') {
    if (row.status !== 'PENDING_REVIEW') throw conflict(`Changes can only be requested on listings pending review (current: ${row.status}).`);
    if (note.length < 5) throw unprocessable('Explain what changes are required.');
    run(`UPDATE listings SET status = 'CHANGES_REQUESTED', review_note = ?, updated_at = ? WHERE id = ?`, note, now, row.id);
    addReviewRow(row.id, user.id, 'CHANGES_REQUESTED', note);
    recordAudit({ ...base, action: 'LISTING_CHANGES_REQUESTED', summary: `Changes requested for “${row.title}”: ${note}`, before: { status: row.status }, after: { status: 'CHANGES_REQUESTED', note } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'reject') {
    if (row.status !== 'PENDING_REVIEW') throw conflict(`Only listings pending review can be rejected (current: ${row.status}).`);
    if (note.length < 5) throw unprocessable('Provide a reason for rejecting the listing.');
    run(`UPDATE listings SET status = 'REJECTED', review_note = ?, updated_at = ? WHERE id = ?`, note, now, row.id);
    addReviewRow(row.id, user.id, 'REJECTED', note);
    recordAudit({ ...base, action: 'LISTING_REJECTED', summary: `Listing “${row.title}” rejected: ${note}`, before: { status: row.status }, after: { status: 'REJECTED', note } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  if (action === 'suspend') {
    if (!['LIVE', 'APPROVED', 'PENDING_REVIEW'].includes(row.status)) throw conflict(`A listing in status ${row.status} cannot be suspended.`);
    if (note.length < 5) throw unprocessable('Provide a reason for suspending the listing.');
    run(`UPDATE listings SET status = 'SUSPENDED', review_note = ?, updated_at = ? WHERE id = ?`, note, now, row.id);
    addReviewRow(row.id, user.id, 'SUSPENDED', note);
    recordAudit({ ...base, action: 'LISTING_SUSPENDED', summary: `Listing “${row.title}” suspended: ${note}`, before: { status: row.status }, after: { status: 'SUSPENDED', note } });
    return { listing: mapListing(one<any>('SELECT * FROM listings WHERE id = ?', row.id)) };
  }

  throw badRequest('Unknown listing action.');
}

/* --------------------------- Inventory management ------------------------- */

type FieldType = 'string' | 'number' | 'boolean' | 'json';
interface KindDef {
  table: string;
  fields: Record<string, FieldType>;
  required: string[];
  softDelete?: boolean;
}
const INVENTORY_KINDS: Record<string, KindDef> = {
  units: { table: 'stay_unit_types', required: ['name', 'total_units', 'base_rate'], softDelete: true, fields: { name: 'string', description: 'string', max_adults: 'number', max_children: 'number', beds: 'string', size_sqm: 'number', total_units: 'number', base_rate: 'number', currency: 'string', min_stay: 'number', max_stay: 'number', meal_plan: 'string', amenities: 'json', extras: 'json', active: 'number' } },
  spaces: { table: 'venue_spaces', required: ['name', 'capacity_layouts'], softDelete: true, fields: { name: 'string', description: 'string', indoor: 'number', capacity_layouts: 'json', hire_fee: 'number', hourly_rate: 'number', min_hours: 'number', currency: 'string', active: 'number' } },
  vehicles: { table: 'vehicle_instances', required: ['name'], softDelete: true, fields: { name: 'string', make: 'string', model: 'string', year: 'number', category: 'string', passengers: 'number', luggage: 'number', transmission: 'string', fuel: 'string', self_drive: 'number', chauffeur: 'number', daily_rate: 'number', weekly_rate: 'number', extra_day_rate: 'number', mileage_limit_km: 'number', extra_km_rate: 'number', security_deposit: 'number', currency: 'string', pickup_location: 'string', return_locations: 'json', delivery_fee: 'number', requires_documents: 'json', description: 'string', active: 'number', status: 'string' } },
  services: { table: 'appointment_services', required: ['name', 'duration_min', 'price'], softDelete: true, fields: { name: 'string', description: 'string', duration_min: 'number', buffer_before_min: 'number', buffer_after_min: 'number', price: 'number', currency: 'string', delivery_mode: 'string', prep_instructions: 'string', active: 'number' } },
  staff: { table: 'staff_members', required: ['name'], softDelete: true, fields: { name: 'string', title: 'string', bio: 'string', active: 'number' } },
  schedules: { table: 'staff_schedules', required: ['staff_id', 'weekday', 'start_time', 'end_time'], fields: { staff_id: 'string', weekday: 'number', start_time: 'string', end_time: 'string' } },
  departures: { table: 'tour_departures', required: ['departure_date', 'departure_time', 'seats_total'], fields: { departure_date: 'string', departure_time: 'string', return_date: 'string', return_time: 'string', pickup_point: 'string', meeting_point: 'string', reporting_time: 'string', seats_total: 'number', seats_min: 'number', price_adult: 'number', price_child: 'number', price_private: 'number', currency: 'string', booking_deadline: 'string', notes: 'string', status: 'string' } },
  sessions: { table: 'event_sessions', required: ['name', 'starts_at', 'ends_at'], fields: { name: 'string', starts_at: 'string', ends_at: 'string', doors_open: 'string', venue: 'string', status: 'string' } },
  tickets: { table: 'ticket_types', required: ['session_id', 'name', 'price', 'quantity_total'], softDelete: true, fields: { session_id: 'string', name: 'string', description: 'string', price: 'number', currency: 'string', quantity_total: 'number', min_per_order: 'number', max_per_order: 'number', sales_start: 'string', sales_end: 'string', restrictions: 'string', active: 'number' } },
};

function coerce(def: KindDef, body: Record<string, unknown>, partial: boolean, existing?: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [field, type] of Object.entries(def.fields)) {
    if (!(field in body)) continue;
    const raw = body[field];
    if (type === 'number') {
      if (raw === null || raw === '' || raw === undefined) { out[field] = raw === undefined ? undefined : null; continue; }
      const n = Number(raw);
      if (!Number.isFinite(n)) throw unprocessable(`${field} must be a number.`);
      out[field] = n;
    } else if (type === 'boolean') {
      out[field] = raw === true || raw === 1 || raw === '1' || raw === 'true' ? 1 : 0;
    } else if (type === 'json') {
      if (typeof raw === 'string') { JSON.parse(raw); out[field] = raw; } else out[field] = JSON.stringify(raw ?? null);
    } else {
      out[field] = raw === null || raw === undefined ? null : String(raw);
    }
  }
  if (!partial) {
    for (const req of def.required) {
      const value = out[req] ?? (existing ? existing[req] : undefined);
      if (value === undefined || value === null || value === '') throw unprocessable(`${req} is required.`);
    }
  }
  return out;
}

function assertInventoryListingAccess(listingId: string, user: SessionUser): any {
  const listing = one<any>('SELECT * FROM listings WHERE id = ?', listingId);
  if (!listing) throw notFound('Listing not found.');
  assertManageListing(user, listing);
  return listing;
}

export function createInventoryItem(listingId: string, kind: string, body: Record<string, unknown>, user: SessionUser, requestId?: string): any {
  const listing = assertInventoryListingAccess(listingId, user);
  const now = nowIso();
  if (kind === 'blocks') {
    if (!body.resource_type || !body.resource_id || !body.start_at || !body.end_at) throw unprocessable('resource_type, resource_id, start_at and end_at are required.');
    if (String(body.start_at) >= String(body.end_at)) throw unprocessable('Block end must be after its start.');
    const id = `blk_${randomUUID()}`;
    run(`INSERT INTO inventory_blocks (id, resource_type, resource_id, listing_id, start_at, end_at, quantity, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, String(body.resource_type), String(body.resource_id), listingId, String(body.start_at), String(body.end_at), Number(body.quantity ?? 1), String(body.reason ?? ''), now);
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'INVENTORY_BLOCKED', entityType: 'listing', entityId: listingId, summary: `Blocked ${body.resource_type}:${body.resource_id} ${body.start_at} → ${body.end_at}`, requestId: requestId ?? null });
    return one<any>('SELECT * FROM inventory_blocks WHERE id = ?', id);
  }
  const def = INVENTORY_KINDS[kind];
  if (!def) throw notFound(`Unknown inventory kind “${kind}”.`);
  const data = coerce(def, body, false);
  data.listing_id = listingId;
  if (data.currency === undefined) data.currency = listing.currency;
  if (kind === 'departures') {
    if (!isValidDate(data.departure_date)) throw unprocessable('departure_date must be YYYY-MM-DD.');
    data.currency = data.currency || listing.currency;
    data.created_at = now; data.updated_at = now;
    if (!data.status) data.status = 'OPEN';
  }
  if (kind === 'schedules') {
    const staff = one<any>('SELECT id FROM staff_members WHERE id = ? AND listing_id = ?', data.staff_id, listingId);
    if (!staff) throw unprocessable('staff_id does not belong to this listing.');
    if (Number(data.weekday) < 0 || Number(data.weekday) > 6) throw unprocessable('weekday must be 0 (Sunday) to 6 (Saturday).');
  }
  if (kind === 'tickets') {
    const session = one<any>('SELECT id FROM event_sessions WHERE id = ? AND listing_id = ?', data.session_id, listingId);
    if (!session) throw unprocessable('session_id does not belong to this listing.');
  }
  const id = `${kind.slice(0, 3)}_${randomUUID()}`;
  data.id = id;
  const cols = Object.keys(data).filter((c) => data[c] !== undefined);
  run(`INSERT INTO ${def.table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...cols.map((c) => data[c]));
  if (kind === 'units' || kind === 'spaces' || kind === 'vehicles' || kind === 'services') syncListingPrice(listingId);
  if (kind === 'departures' && listing.vertical === 'TRAVEL') syncListingPrice(listingId);
  if (kind === 'tickets' || kind === 'sessions' || kind === 'departures') syncListingPrice(listingId);
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'INVENTORY_CREATED', entityType: kind, entityId: id, summary: `Created ${kind} item on listing ${listingId}`, after: data, requestId: requestId ?? null });
  return one<any>(`SELECT * FROM ${def.table} WHERE id = ?`, id);
}

export function updateInventoryItem(listingId: string, kind: string, itemId: string, body: Record<string, unknown>, user: SessionUser, requestId?: string): any {
  const listing = assertInventoryListingAccess(listingId, user);
  const now = nowIso();
  if (kind === 'blocks') {
    const row = one<any>('SELECT * FROM inventory_blocks WHERE id = ? AND listing_id = ?', itemId, listingId);
    if (!row) throw notFound('Block not found.');
    const start = body.start_at !== undefined ? String(body.start_at) : row.start_at;
    const end = body.end_at !== undefined ? String(body.end_at) : row.end_at;
    if (start >= end) throw unprocessable('Block end must be after its start.');
    run('UPDATE inventory_blocks SET start_at = ?, end_at = ?, quantity = ?, reason = ? WHERE id = ?',
      start, end, body.quantity !== undefined ? Number(body.quantity) : row.quantity, body.reason !== undefined ? String(body.reason) : row.reason, itemId);
    return one<any>('SELECT * FROM inventory_blocks WHERE id = ?', itemId);
  }
  const def = INVENTORY_KINDS[kind];
  if (!def) throw notFound(`Unknown inventory kind “${kind}”.`);
  const row = one<any>(`SELECT * FROM ${def.table} WHERE id = ? AND listing_id = ?`, itemId, listingId);
  if (!row) throw notFound('Inventory item not found.');
  const data = coerce(def, body, true, row);
  if (kind === 'departures') {
    const seatsTotal = data.seats_total !== undefined ? Number(data.seats_total) : Number(row.seats_total);
    const booked = seatsBooked(itemId);
    if (seatsTotal < booked) throw unprocessable(`Cannot reduce seats below the ${booked} seat(s) already reserved on this departure.`);
    if (data.departure_date !== undefined && !isValidDate(data.departure_date)) throw unprocessable('departure_date must be YYYY-MM-DD.');
    const nextStatus = data.status ?? row.status;
    if (nextStatus === 'CANCELLED' && row.status !== 'CANCELLED') {
      const activeBookings = one<{ c: number }>(
        `SELECT COUNT(DISTINCT b.id) AS c FROM bookings b JOIN inventory_allocations a ON a.booking_id = b.id
         WHERE a.resource_type = 'DEPARTURE' AND a.resource_id = ? AND a.status IN ('HELD','CONSUMED') AND b.status IN ('PENDING_PAYMENT','PAYMENT_PROCESSING','CONFIRMED','COMPLETED')`,
        itemId,
      );
      if (Number(activeBookings?.c ?? 0) > 0) throw conflict(`This departure has ${activeBookings?.c} active booking(s). Cancel or rebook those bookings before cancelling the departure.`, { affectedBookings: Number(activeBookings?.c ?? 0) });
    }
    if (typeof body.reason === 'string' && body.reason.trim()) data.notes = `${row.notes ? row.notes + ' | ' : ''}${body.reason.trim()}`;
    data.currency = listing.currency;
  }
  if (kind === 'schedules' && data.staff_id) {
    const staff = one<any>('SELECT id FROM staff_members WHERE id = ? AND listing_id = ?', data.staff_id, listingId);
    if (!staff) throw unprocessable('staff_id does not belong to this listing.');
  }
  if (kind === 'tickets' && data.session_id) {
    const session = one<any>('SELECT id FROM event_sessions WHERE id = ? AND listing_id = ?', data.session_id, listingId);
    if (!session) throw unprocessable('session_id does not belong to this listing.');
  }
  const cols = Object.keys(data).filter((c) => data[c] !== undefined);
  if (cols.length > 0) {
    const sets = cols.map((c) => `${c} = ?`);
    const params = cols.map((c) => data[c]);
    if (kind === 'departures') { sets.push('updated_at = ?'); params.push(now); }
    run(`UPDATE ${def.table} SET ${sets.join(', ')} WHERE id = ? AND listing_id = ?`, ...params, itemId, listingId);
  }
  syncListingPrice(listingId);
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'INVENTORY_UPDATED', entityType: kind, entityId: itemId, summary: `Updated ${kind} item on listing ${listingId}`, before: row, after: data, requestId: requestId ?? null });
  return one<any>(`SELECT * FROM ${def.table} WHERE id = ?`, itemId);
}

export function deleteInventoryItem(listingId: string, kind: string, itemId: string, user: SessionUser, requestId?: string): { deleted: boolean; deactivated?: boolean } {
  assertInventoryListingAccess(listingId, user);
  if (kind === 'blocks') {
    const res = run('DELETE FROM inventory_blocks WHERE id = ? AND listing_id = ?', itemId, listingId);
    if (res.changes === 0) throw notFound('Block not found.');
    return { deleted: true };
  }
  const def = INVENTORY_KINDS[kind];
  if (!def) throw notFound(`Unknown inventory kind “${kind}”.`);
  const row = one<any>(`SELECT * FROM ${def.table} WHERE id = ? AND listing_id = ?`, itemId, listingId);
  if (!row) throw notFound('Inventory item not found.');
  if (kind === 'departures') {
    const booked = seatsBooked(itemId);
    if (booked > 0) throw conflict('This departure has seat allocations. Close it instead of deleting it so booking history is preserved.');
    run('DELETE FROM tour_departures WHERE id = ? AND listing_id = ?', itemId, listingId);
  } else if (kind === 'schedules') {
    run('DELETE FROM staff_schedules WHERE id = ?', itemId);
  } else if (def.softDelete) {
    run(`UPDATE ${def.table} SET active = 0 WHERE id = ? AND listing_id = ?`, itemId, listingId);
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'INVENTORY_DEACTIVATED', entityType: kind, entityId: itemId, summary: `Deactivated ${kind} item on listing ${listingId} (kept for booking history)`, requestId: requestId ?? null });
    syncListingPrice(listingId);
    return { deleted: false, deactivated: true };
  } else {
    run(`DELETE FROM ${def.table} WHERE id = ? AND listing_id = ?`, itemId, listingId);
  }
  syncListingPrice(listingId);
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'INVENTORY_DELETED', entityType: kind, entityId: itemId, summary: `Deleted ${kind} item on listing ${listingId}`, before: row, requestId: requestId ?? null });
  return { deleted: true };
}

export function deleteListing(listingId: string, user: SessionUser): never {
  const row = one<any>('SELECT * FROM listings WHERE id = ?', listingId);
  if (!row) throw notFound('Listing not found.');
  throw forbidden('Listings are never deleted — archive the listing to preserve bookings, messages and history.');
}

export { all };
