import { all, one, parseJson } from '../db';
import type {
  Listing,
  ListingWithInventory,
  StayUnitType,
  VenueSpace,
  VehicleInstance,
  AppointmentService,
  StaffMember,
  StaffSchedule,
  TourDeparture,
  EventSession,
  TicketType,
  ListingStatus,
  MarketKey,
  Vertical,
  BookingMode,
  DepositPolicy,
  Extra,
} from '../types';
import { LISTING_STATUS_LABELS } from '../constants';
import { releaseExpiredHolds, seatsBooked } from '../inventory';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function mapListing(row: any): Listing {
  return {
    ...row,
    images: parseJson<string[]>(row.images, []),
    attrs: parseJson<Record<string, unknown>>(row.attrs, {}),
  } as Listing;
}

export function mapUnit(row: any): StayUnitType {
  return {
    ...row,
    amenities: parseJson<string[]>(row.amenities, []),
    extras: parseJson<Extra[]>(row.extras, []),
  } as StayUnitType;
}

export function mapSpace(row: any): VenueSpace {
  return {
    ...row,
    capacity_layouts: parseJson<Record<string, number>>(row.capacity_layouts, {}),
  } as VenueSpace;
}

export function mapVehicle(row: any): VehicleInstance {
  return {
    ...row,
    return_locations: parseJson<string[]>(row.return_locations, []),
    requires_documents: parseJson<string[]>(row.requires_documents, []),
  } as VehicleInstance;
}

export function mapService(row: any): AppointmentService {
  return { ...row } as AppointmentService;
}

export function mapStaff(row: any, schedules: StaffSchedule[] = []): StaffMember {
  return { ...row, schedules } as StaffMember;
}

export function mapDeparture(row: any): TourDeparture {
  return { ...row } as TourDeparture;
}

export function mapSession(row: any): EventSession {
  return { ...row } as EventSession;
}

export function mapTicketType(row: any): TicketType {
  return { ...row } as TicketType;
}

export function effectiveDepartureStatus(dep: TourDeparture, today: string): TourDeparture['status'] | 'PAST' {
  if (dep.status === 'DRAFT' || dep.status === 'CLOSED' || dep.status === 'CANCELLED' || dep.status === 'COMPLETED') return dep.status;
  if (dep.departure_date < today) return 'PAST';
  if (dep.status === 'FULL') return 'FULL';
  const booked = seatsBooked(dep.id);
  const remaining = dep.seats_total - booked;
  if (remaining <= 0) return 'FULL';
  if (dep.booking_deadline && today > dep.booking_deadline) return 'CLOSED';
  return 'OPEN';
}

export function departuresForListing(listingId: string, includeAll = false): TourDeparture[] {
  releaseExpiredHolds();
  const today = new Date().toISOString().slice(0, 10);
  const rows = all<any>(`SELECT * FROM tour_departures WHERE listing_id = ? ORDER BY departure_date, departure_time`, listingId);
  const mapped = rows.map(mapDeparture);
  const filtered = includeAll ? mapped : mapped.filter((d) => d.departure_date >= today);
  return filtered.map((d) => {
    const booked = seatsBooked(d.id);
    const effective = effectiveDepartureStatus(d, today);
    return { ...d, seats_booked: booked, seats_remaining: Math.max(0, d.seats_total - booked), effective_status: effective };
  });
}

export function ticketTypesWithSales(listingId: string): TicketType[] {
  releaseExpiredHolds();
  const rows = all<any>(`SELECT * FROM ticket_types WHERE listing_id = ? ORDER BY price`, listingId);
  return rows.map((r) => {
    const tt = mapTicketType(r);
    const sold = Number(
      one<{ total: number | null }>(
        `SELECT SUM(quantity) AS total FROM inventory_allocations WHERE resource_type = 'TICKET_TYPE' AND resource_id = ? AND status IN ('HELD','CONSUMED')`,
        tt.id,
      )?.total ?? 0,
    );
    return { ...tt, sold, remaining: Math.max(0, tt.quantity_total - sold) };
  });
}

export function getListingWithInventory(id: string): ListingWithInventory | null {
  const row = one<any>('SELECT * FROM listings WHERE id = ?', id);
  if (!row) return null;
  const listing = mapListing(row) as ListingWithInventory;
  const provider = one<{ name: string }>('SELECT name FROM businesses WHERE id = ?', listing.business_id);
  listing.provider_name = provider?.name;

  if (listing.vertical === 'STAYS') {
    listing.units = all<any>('SELECT * FROM stay_unit_types WHERE listing_id = ? AND active = 1 ORDER BY base_rate IS NULL, base_rate, name', id).map(mapUnit);
  } else if (listing.vertical === 'VENUES') {
    listing.spaces = all<any>('SELECT * FROM venue_spaces WHERE listing_id = ? AND active = 1 ORDER BY hourly_rate', id).map(mapSpace);
  } else if (listing.vertical === 'VEHICLE_HIRE') {
    listing.vehicles = all<any>('SELECT * FROM vehicle_instances WHERE listing_id = ? AND active = 1 ORDER BY daily_rate', id).map(mapVehicle);
  } else if (listing.vertical === 'APPOINTMENTS') {
    listing.services = all<any>('SELECT * FROM appointment_services WHERE listing_id = ? AND active = 1 ORDER BY price', id).map(mapService);
    const staffRows = all<any>('SELECT * FROM staff_members WHERE listing_id = ? AND active = 1 ORDER BY name', id);
    listing.staff = staffRows.map((s) => {
      const schedules = all<StaffSchedule>('SELECT * FROM staff_schedules WHERE staff_id = ? ORDER BY weekday, start_time', s.id);
      return mapStaff(s, schedules);
    });
  } else if (listing.vertical === 'TRAVEL') {
    listing.departures = departuresForListing(id, true);
  } else if (listing.vertical === 'EVENTS') {
    listing.sessions = all<any>('SELECT * FROM event_sessions WHERE listing_id = ? ORDER BY starts_at', id).map(mapSession);
    listing.ticketTypes = ticketTypesWithSales(id);
  }
  return listing;
}

export interface ListingQuery {
  market?: string;
  vertical?: string;
  category?: string;
  q?: string;
  destination?: string;
  statuses?: ListingStatus[];
  businessIds?: string[];
  providerId?: string;
  publicOnly?: boolean;
  includePastEvents?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'title';
  page?: number;
  pageSize?: number;
}

/**
 * Returns the true public-visibility exclusion reason for a listing, or null
 * when the listing is eligible for public results. Used by public search and
 * by the admin approved-vs-public reconciliation report.
 */
export function publicExclusionReason(listing: Listing, now = new Date()): string | null {
  if (listing.status !== 'LIVE') {
    if (listing.status === 'ARCHIVED') return 'Archived — kept for history, not public';
    if (listing.status === 'APPROVED') return 'Approved but not published yet';
    const label = LISTING_STATUS_LABELS[listing.status as ListingStatus] ?? listing.status;
    return `Not public: listing status is ${label}`;
  }
  if (listing.vertical === 'EVENTS') {
    const dup = listing.attrs?.duplicate_of;
    if (dup) return `Suspected duplicate of ${dup} — pending review`;
    const sessions = all<{ starts_at: string; status: string }>('SELECT starts_at, status FROM event_sessions WHERE listing_id = ?', listing.id);
    const futureActive = sessions.some((s) => s.status === 'ACTIVE' && new Date(s.starts_at).getTime() > now.getTime());
    if (!futureActive) return 'No upcoming active session (past event)';
    if (sessions.length === 0) return 'No sessions configured';
  }
  if (listing.vertical === 'STAYS' && listing.booking_mode !== 'ENQUIRY' && listing.price_from === null) {
    return 'Missing price for an instantly bookable stay';
  }
  return null;
}

export function listListings(query: ListingQuery): { data: ListingWithInventory[]; total: number } {
  const where: string[] = ['1=1'];
  const params: Array<string | number> = [];
  if (query.market) { where.push('l.market = ?'); params.push(query.market); }
  if (query.vertical) { where.push('l.vertical = ?'); params.push(query.vertical); }
  if (query.category) { where.push('l.category = ?'); params.push(query.category); }
  if (query.providerId) { where.push('l.provider_id = ?'); params.push(query.providerId); }
  if (query.businessIds) {
    if (query.businessIds.length === 0) return { data: [], total: 0 };
    where.push(`l.business_id IN (${query.businessIds.map(() => '?').join(',')})`);
    params.push(...query.businessIds);
  }
  if (query.q) {
    const like = `%${query.q.toLowerCase()}%`;
    where.push('(lower(l.title) LIKE ? OR lower(l.summary) LIKE ? OR lower(l.destination) LIKE ? OR lower(l.town) LIKE ? OR lower(l.category) LIKE ?)');
    params.push(like, like, like, like, like);
  }
  if (query.destination) {
    const like = `%${query.destination.toLowerCase()}%`;
    where.push('(lower(l.destination) LIKE ? OR lower(l.town) LIKE ? OR lower(l.country) LIKE ?)');
    params.push(like, like, like);
  }
  if (query.minPrice !== undefined) { where.push('l.price_from IS NOT NULL AND l.price_from >= ?'); params.push(query.minPrice); }
  if (query.maxPrice !== undefined) { where.push('l.price_from IS NOT NULL AND l.price_from <= ?'); params.push(query.maxPrice); }

  // Public queries must never return non-LIVE records, regardless of caller data.
  const publicOnly = Boolean(query.publicOnly);
  if (publicOnly) {
    where.push(`l.status = 'LIVE'`);
  } else if (query.statuses && query.statuses.length > 0) {
    where.push(`l.status IN (${query.statuses.map(() => '?').join(',')})`);
    params.push(...query.statuses);
  }

  const orderBy =
    query.sort === 'price_asc' ? 'l.price_from IS NULL, l.price_from ASC, l.created_at DESC'
    : query.sort === 'price_desc' ? 'l.price_from IS NULL, l.price_from DESC, l.created_at DESC'
    : query.sort === 'title' ? 'l.title COLLATE NOCASE ASC'
    : 'l.published_at DESC, l.created_at DESC';

  const rows = all<any>(`SELECT l.* FROM listings l WHERE ${where.join(' AND ')} ORDER BY ${orderBy}`, ...params);
  let mapped = rows.map((r) => {
    const listing = getListingWithInventory(r.id) as ListingWithInventory;
    return listing;
  });

  if (publicOnly) {
    mapped = mapped.filter((l) => publicExclusionReason(l) === null);
  }

  const total = mapped.length;
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
  const data = mapped.slice((page - 1) * pageSize, page * pageSize);
  return { data, total };
}

export function listingSummaryFields(listing: Listing): { priceLabel: string; priceFrom: number | null } {
  if (listing.price_from === null || listing.price_from === undefined) {
    return { priceLabel: 'Price on request', priceFrom: null };
  }
  return { priceLabel: String(listing.price_from), priceFrom: listing.price_from };
}

export type { Vertical, MarketKey, BookingMode, DepositPolicy };
