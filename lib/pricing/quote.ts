import { all, one, parseJson } from '../db';
import type {
  AppointmentSelection,
  AppointmentService,
  BookingSelection,
  DepositPolicy,
  EventSelection,
  Extra,
  ListingWithInventory,
  PriceBreakdown,
  PriceLine,
  StaffMember,
  StaySelection,
  TravelSelection,
  VehicleSelection,
  VenueSelection,
} from '../types';
import { getListingWithInventory } from '../listings/repository';
import { remainingCapacity, seatsBooked, type ResourceRequirement } from '../inventory';
import {
  addDaysToDate,
  addMinutesIso,
  isValidDate,
  isValidIsoDateTime,
  isValidTime,
  minutesOfTime,
  nairobiLocalToIso,
  nairobiParts,
  round2,
  todayNairobi,
  weekdayOfDate,
} from '../time';

/* ---------------------------------------------------------------------------
   Server-authoritative pricing + selection validation.
   The browser never sends an amount: it sends a selection, and this module
   resolves it against the database (rates, capacity, schedules, windows).
--------------------------------------------------------------------------- */

export interface QuoteItem {
  kind: string;
  refId: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  startAt: string | null;
  endAt: string | null;
  details: Record<string, unknown>;
}

export interface QuoteResult {
  ok: boolean;
  problems: string[];
  listingId: string;
  vertical: string;
  breakdown: PriceBreakdown;
  requirements: ResourceRequirement[];
  items: QuoteItem[];
  itemSummary: string;
  normalizedSelection: Record<string, unknown>;
  resolvedStaffId?: string | null;
}

export interface CouponEvaluation {
  ok: boolean;
  couponId?: string;
  code?: string;
  amount: number;
  reason?: string;
}

interface CouponRow {
  id: string;
  code: string;
  discount_type: 'PERCENT' | 'FIXED';
  value: number;
  currency: string;
  min_spend: number;
  max_discount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  used_count: number;
  eligible_verticals: string;
  eligible_listing_ids: string;
  new_customers_only: number;
  status: string;
}

export interface CouponContext {
  vertical: string;
  listingId: string;
  currency: string;
  subtotal: number;
  userId?: string | null;
  email?: string | null;
  now?: Date;
}

/** Pure discount calculation once a coupon row has passed eligibility checks. */
export function calculateCouponDiscount(coupon: Pick<CouponRow, 'discount_type' | 'value' | 'max_discount'>, subtotal: number): number {
  let raw = coupon.discount_type === 'PERCENT' ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.discount_type === 'PERCENT' && coupon.max_discount !== null && coupon.max_discount !== undefined) {
    raw = Math.min(raw, coupon.max_discount);
  }
  return round2(Math.max(0, Math.min(raw, subtotal)));
}

export function validateCoupon(codeInput: string, ctx: CouponContext): CouponEvaluation {
  const code = codeInput.trim().toUpperCase();
  if (!code) return { ok: false, amount: 0, reason: 'Enter a coupon code.' };
  const row = one<CouponRow>('SELECT * FROM coupons WHERE upper(code) = ?', code);
  if (!row) return { ok: false, amount: 0, reason: 'Coupon code not found.' };
  const now = ctx.now ?? new Date();
  const nowIso = now.toISOString();
  const dateOnly = nowIso.slice(0, 10);

  if (row.status === 'EXPIRED') return { ok: false, amount: 0, reason: 'This coupon has expired.' };
  if (row.status === 'PAUSED') return { ok: false, amount: 0, reason: 'This coupon is paused and cannot be redeemed.' };
  if (row.status === 'REVOKED') return { ok: false, amount: 0, reason: 'This coupon has been revoked.' };
  if (row.status !== 'ACTIVE') return { ok: false, amount: 0, reason: 'This coupon is not active.' };
  if (row.starts_at && row.starts_at > nowIso) return { ok: false, amount: 0, reason: 'This coupon is not active yet.' };
  if (row.ends_at && row.ends_at < nowIso) return { ok: false, amount: 0, reason: 'This coupon has expired.' };
  if (row.usage_limit !== null && row.used_count >= row.usage_limit) {
    return { ok: false, amount: 0, reason: 'This coupon has reached its usage limit.' };
  }
  if (row.currency !== ctx.currency) {
    return { ok: false, amount: 0, reason: `This coupon is issued in ${row.currency} and cannot be used on a ${ctx.currency} booking.` };
  }
  if (ctx.subtotal < row.min_spend) {
    return { ok: false, amount: 0, reason: `This coupon requires a minimum spend of ${row.currency} ${row.min_spend.toLocaleString('en-KE')}.` };
  }
  const verticals = parseJson<string[]>(row.eligible_verticals, []);
  if (verticals.length > 0 && !verticals.includes(ctx.vertical)) {
    return { ok: false, amount: 0, reason: `This coupon is not valid for ${ctx.vertical.toLowerCase()} bookings.` };
  }
  const listings = parseJson<string[]>(row.eligible_listing_ids, []);
  if (listings.length > 0 && !listings.includes(ctx.listingId)) {
    return { ok: false, amount: 0, reason: 'This coupon is not valid for this listing.' };
  }
  if (row.per_customer_limit !== null) {
    const customerId = ctx.userId ?? null;
    const email = (ctx.email ?? '').toLowerCase();
    if (customerId || email) {
      const used = one<{ c: number }>(
        `SELECT COUNT(*) AS c FROM coupon_redemptions
         WHERE coupon_id = ? AND ((customer_id IS NOT NULL AND customer_id = ?) OR (lower(customer_email) = ? AND ? != ''))`,
        row.id, customerId ?? '', email, email,
      );
      if (Number(used?.c ?? 0) >= row.per_customer_limit) {
        return { ok: false, amount: 0, reason: 'You have already used this coupon the maximum number of times.' };
      }
    }
  }
  if (row.new_customers_only === 1) {
    const prior = one<{ c: number }>(
      `SELECT COUNT(*) AS c FROM bookings WHERE (customer_id = ? AND ? != '') OR lower(customer_email) = ?`,
      ctx.userId ?? '', ctx.userId ?? '', (ctx.email ?? '').toLowerCase(),
    );
    if (Number(prior?.c ?? 0) > 0) return { ok: false, amount: 0, reason: 'This coupon is only valid for new customers.' };
  }
  const amount = calculateCouponDiscount(row, ctx.subtotal);
  if (amount <= 0) return { ok: false, amount: 0, reason: 'This coupon gives no discount on this booking.' };
  return { ok: true, couponId: row.id, code: row.code, amount };
}

export function computeDeposit(policy: DepositPolicy, value: number, total: number): number {
  if (total <= 0) return 0;
  switch (policy) {
    case 'FULL':
      return round2(total);
    case 'PERCENT':
      return round2((total * Math.max(0, Math.min(100, value))) / 100);
    case 'FIXED':
      return round2(Math.min(Math.max(0, value), total));
    case 'ENQUIRY':
    case 'PAY_LATER':
      return 0;
    default:
      return round2(total);
  }
}

export function policyNoteFor(policy: DepositPolicy, value: number, depositDue: number, total: number, currency: string, enquiry = false): string {
  if (enquiry) return 'Enquiry only — price on request. No payment is taken now; the operator will respond with a quotation.';
  switch (policy) {
    case 'FULL':
      return 'Full payment is required to confirm this booking.';
    case 'PERCENT':
      return `${value}% deposit (${currency} ${depositDue.toLocaleString('en-KE')}) is required to confirm this booking; the remaining ${currency} ${round2(total - depositDue).toLocaleString('en-KE')} is payable later as stated in the cancellation policy.`;
    case 'FIXED':
      return `A fixed deposit of ${currency} ${depositDue.toLocaleString('en-KE')} is required to confirm this booking; the balance of ${currency} ${round2(total - depositDue).toLocaleString('en-KE')} is payable later.`;
    case 'PAY_LATER':
      return `Approved pay-later (invoice): the booking is confirmed without immediate payment, and the full balance of ${currency} ${round2(total).toLocaleString('en-KE')} remains outstanding on invoice.`;
    case 'ENQUIRY':
      return 'Enquiry only — price on request. No payment is taken now; the operator will respond with a quotation.';
    default:
      return '';
  }
}

function emptyBreakdown(currency: string, policy: DepositPolicy, summary: string): PriceBreakdown {
  return {
    currency,
    lines: [],
    subtotal: 0,
    fees: 0,
    taxes: 0,
    discount: 0,
    total: 0,
    depositDue: 0,
    depositPolicy: policy,
    depositPercent: policy === 'PERCENT' ? 0 : null,
    balanceDue: 0,
    outstandingAtBooking: 0,
    coupon: null,
    policyNote: '',
    summary,
  };
}

function normaliseExtra(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string');
}

function chargersForStayExtra(extra: Extra, nights: number, units: number, guests: number): { qty: number; detail: string } {
  switch (extra.basis) {
    case 'PER_BOOKING':
      return { qty: 1, detail: 'per booking' };
    case 'PER_NIGHT':
      return { qty: nights, detail: `${nights} night${nights === 1 ? '' : 's'}` };
    case 'PER_UNIT':
      return { qty: units, detail: `${units} unit${units === 1 ? '' : 's'} × ${nights} night${nights === 1 ? '' : 's'}` };
    case 'PER_PERSON':
      return { qty: guests * nights, detail: `${guests} guest${guests === 1 ? '' : 's'} × ${nights} night${nights === 1 ? '' : 's'}` };
    case 'PER_DAY':
      return { qty: nights, detail: `${nights} day${nights === 1 ? '' : 's'}` };
    default:
      return { qty: 1, detail: '' };
  }
}

/* ------------------------------- Stays ---------------------------------- */

function quoteStays(listing: ListingWithInventory, selection: StaySelection, now: Date): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const items: QuoteItem[] = [];
  const requirements: ResourceRequirement[] = [];
  const currency = listing.currency;
  const unit = (listing.units ?? []).find((u) => u.id === selection.unitTypeId);
  const enquiry = listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY';
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');

  if (!unit) {
    problems.push('Select a valid unit type for this property.');
    return { problems, breakdown, requirements, items, itemSummary: '', normalizedSelection: {} };
  }
  const checkIn = selection.checkIn;
  const checkOut = selection.checkOut;
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) problems.push('Choose valid check-in and check-out dates.');
  const units = Math.floor(Number(selection.units ?? 1));
  const adults = Math.floor(Number(selection.adults ?? 1));
  const children = Math.floor(Number(selection.children ?? 0));
  if (!Number.isFinite(units) || units < 1) problems.push('Select at least one unit.');
  if (!Number.isFinite(adults) || adults < 1) problems.push('At least one adult guest is required.');
  if (!Number.isFinite(children) || children < 0) problems.push('Children cannot be negative.');

  let nights = 0;
  if (isValidDate(checkIn) && isValidDate(checkOut)) {
    nights = Math.round((new Date(checkOut + 'T00:00:00Z').getTime() - new Date(checkIn + 'T00:00:00Z').getTime()) / 86_400_000);
    if (nights < 1) problems.push('Check-out must be after check-in.');
    if (checkIn < todayNairobi(now)) problems.push('Check-in cannot be in the past.');
    if (nights > 0 && nights < unit.min_stay) problems.push(`${unit.name} requires a minimum stay of ${unit.min_stay} night${unit.min_stay === 1 ? '' : 's'}.`);
    if (nights > unit.max_stay) problems.push(`${unit.name} allows a maximum stay of ${unit.max_stay} nights.`);
  }
  if (units > unit.total_units) problems.push(`Only ${unit.total_units} × ${unit.name} exist at this property.`);
  if (adults > unit.max_adults * units) problems.push(`${unit.name} sleeps up to ${unit.max_adults} adult${unit.max_adults === 1 ? '' : 's'} per unit.`);
  if (children > unit.max_children * units) problems.push(`${unit.name} allows up to ${unit.max_children} child${unit.max_children === 1 ? '' : 'ren'} per unit.`);

  if (!enquiry && (unit.base_rate === null || unit.base_rate === undefined || unit.base_rate <= 0)) {
    // Missing price is never treated as zero or "free".
    if (!enquiry) problems.push('This unit does not have a published rate yet.');
  }

  // Capacity requirements are computed even for enquiry-only stays: the host
  // still needs the unit to be free when they confirm the enquiry, but no
  // inventory is held and no price is quoted until then.
  if (isValidDate(checkIn) && isValidDate(checkOut) && nights > 0) {
    requirements.push({
      resourceType: 'STAY_UNIT', resourceId: unit.id, listingId: listing.id, startAt: checkIn, endAt: checkOut,
      quantity: units, capacity: unit.total_units, label: unit.name,
    });
  }

  const nightsSummary = `${nights} night${nights === 1 ? '' : 's'} · ${units} ${unit.name}${units === 1 ? '' : 's'}`;
  const selectedExtras = normaliseExtra(selection.extras);
  const itemSummary = `${nightsSummary} · ${adults} adult${adults === 1 ? '' : 's'}${children > 0 ? `, ${children} child${children === 1 ? '' : 'ren'}` : ''}`;

  let lines: PriceLine[] = [];
  if (!enquiry && unit.base_rate && nights > 0 && problems.length === 0) {
    const guests = adults + children;
    lines.push({
      label: unit.name,
      detail: `${nights} night${nights === 1 ? '' : 's'} × ${units} unit${units === 1 ? '' : 's'} × ${currency} ${unit.base_rate.toLocaleString('en-KE')}`,
      quantity: nights * units,
      unitPrice: unit.base_rate,
      amount: round2(nights * units * unit.base_rate),
    });
    items.push({
      kind: 'UNIT', refId: unit.id, name: unit.name,
      description: `${nights} night${nights === 1 ? '' : 's'}${units > 1 ? ` · ${units} units` : ''}`,
      quantity: units, unitPrice: round2(nights * unit.base_rate), total: round2(nights * units * unit.base_rate),
      startAt: checkIn, endAt: checkOut, details: { nights, units, adults, children, baseRate: unit.base_rate, mealPlan: unit.meal_plan },
    });
    for (const extraId of selectedExtras) {
      const extra = (unit.extras ?? []).find((e) => e.id === extraId);
      if (!extra) {
        problems.push('One of the selected extras is not available for this unit.');
        continue;
      }
      const { qty, detail } = chargersForStayExtra(extra, nights, units, guests);
      const amount = round2(extra.price * qty);
      lines.push({ label: extra.name, detail: `${detail} × ${currency} ${extra.price.toLocaleString('en-KE')}`, quantity: qty, unitPrice: extra.price, amount });
      items.push({
        kind: 'EXTRA', refId: extra.id, name: extra.name, description: detail, quantity: qty, unitPrice: extra.price, total: amount,
        startAt: checkIn, endAt: checkOut, details: { basis: extra.basis },
      });
    }
  }
  if (enquiry) lines = [];
  breakdown.lines = lines;
  breakdown.summary = itemSummary;
  breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency, enquiry);
  return {
    problems, breakdown, requirements, items, itemSummary,
    normalizedSelection: { unitTypeId: unit.id, checkIn, checkOut, units, adults, children, extras: selectedExtras.filter((id) => (unit.extras ?? []).some((e) => e.id === id)) },
  };
}

/* ------------------------------- Venues --------------------------------- */

function quoteVenues(listing: ListingWithInventory, selection: VenueSelection): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const space = (listing.spaces ?? []).find((s) => s.id === selection.spaceId);
  const currency = listing.currency;
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');
  if (!space) {
    problems.push('Select a valid venue space.');
    return { problems, breakdown, requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }
  const { date, startTime, endTime } = selection;
  if (!isValidDate(date)) problems.push('Choose a valid event date.');
  else if (date < todayNairobi()) problems.push('The event date cannot be in the past.');
  if (!isValidTime(startTime) || !isValidTime(endTime)) problems.push('Choose valid start and end times.');
  const startMin = isValidTime(startTime) ? minutesOfTime(startTime) : 0;
  const endMin = isValidTime(endTime) ? minutesOfTime(endTime) : 0;
  const hours = (endMin - startMin) / 60;
  if (isValidTime(startTime) && isValidTime(endTime)) {
    if (hours <= 0) problems.push('The end time must be after the start time.');
    if (hours > 0 && hours < space.min_hours) problems.push(`${space.name} has a minimum hire of ${space.min_hours} hour${space.min_hours === 1 ? '' : 's'}.`);
  }
  const attrs = listing.attrs ?? {};
  const openTime = typeof attrs.open_time === 'string' ? attrs.open_time : null;
  const closeTime = typeof attrs.close_time === 'string' ? attrs.close_time : null;
  const setupMin = Number(attrs.setup_minutes ?? 0) || 0;
  const breakdownMin = Number(attrs.breakdown_minutes ?? 0) || 0;
  if (openTime && closeTime && isValidTime(startTime) && isValidTime(endTime)) {
    if (startMin < minutesOfTime(openTime)) problems.push(`This venue opens at ${openTime}.`);
    if (endMin > minutesOfTime(closeTime)) problems.push(`This venue closes at ${closeTime}; events must end by then.`);
  }
  const layouts = space.capacity_layouts ?? {};
  const layout = String(selection.layout ?? '');
  const guests = Math.floor(Number(selection.guests ?? 0));
  if (!layout || !(layout in layouts)) problems.push('Choose a valid seating layout.');
  if (!Number.isFinite(guests) || guests < 1) problems.push('Enter the number of guests.');
  else if (layout in layouts && guests > layouts[layout]) problems.push(`The ${layout} layout seats a maximum of ${layouts[layout]} guests.`);

  let startAt = '';
  let endAt = '';
  if (isValidDate(date) && isValidTime(startTime) && isValidTime(endTime) && endMin > startMin) {
    const base = nairobiLocalToIso(date, startTime);
    startAt = addMinutesIso(base, -setupMin);
    endAt = addMinutesIso(nairobiLocalToIso(date, endTime), breakdownMin);
    // Setup / breakdown can push into adjacent days; keep the date key for display.
  }
  const items: QuoteItem[] = [];
  const lines: PriceLine[] = [];
  if (problems.length === 0) {
    const hourlyAmount = round2(hours * space.hourly_rate);
    lines.push({ label: `${space.name} hire`, detail: `${hours} hour${hours === 1 ? '' : 's'} × ${currency} ${space.hourly_rate.toLocaleString('en-KE')}`, quantity: hours, unitPrice: space.hourly_rate, amount: hourlyAmount });
    items.push({ kind: 'SPACE', refId: space.id, name: space.name, description: `${date} ${startTime}–${endTime} · ${hours}h · ${layout} layout`, quantity: 1, unitPrice: hourlyAmount, total: hourlyAmount, startAt: nairobiLocalToIso(date, startTime), endAt: nairobiLocalToIso(date, endTime), details: { date, startTime, endTime, hours, layout, guests, hourlyRate: space.hourly_rate, hireFee: space.hire_fee } });
    if (space.hire_fee > 0) {
      lines.push({ label: 'Venue hire fee', detail: 'One-off venue hire fee (separate from the hourly rate)', quantity: 1, unitPrice: space.hire_fee, amount: round2(space.hire_fee) });
      items.push({ kind: 'HIRE_FEE', refId: space.id, name: 'Venue hire fee', description: 'One-off venue hire fee', quantity: 1, unitPrice: space.hire_fee, total: round2(space.hire_fee), startAt: null, endAt: null, details: {} });
    }
  }
  breakdown.lines = lines;
  const itemSummary = `${hours}h · ${layout || 'layout'} · ${guests} guest${guests === 1 ? '' : 's'} · ${date}`;
  breakdown.summary = itemSummary;
  breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
  const requirements: ResourceRequirement[] = startAt && endAt && problems.length === 0 ? [{
    resourceType: 'VENUE_SPACE', resourceId: space.id, listingId: listing.id, startAt, endAt, quantity: 1, capacity: 1, label: space.name,
  }] : [];
  return { problems, breakdown, requirements, items, itemSummary, normalizedSelection: { spaceId: space.id, date, startTime, endTime, layout, guests, setupMinutes: setupMin, breakdownMinutes: breakdownMin } };
}

/* ---------------------------- Vehicle hire ------------------------------- */

function quoteVehicles(listing: ListingWithInventory, selection: VehicleSelection): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const vehicle = (listing.vehicles ?? []).find((v) => v.id === selection.vehicleId);
  const currency = listing.currency;
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');
  if (!vehicle) {
    problems.push('Select a valid vehicle.');
    return { problems, breakdown, requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }
  if (vehicle.status !== 'AVAILABLE') problems.push(`${vehicle.name} is not available for hire (${vehicle.status === 'MAINTENANCE' ? 'in maintenance' : 'blocked'}).`);
  let days = 0;
  if (!isValidIsoDateTime(selection.pickupAt) || !isValidIsoDateTime(selection.returnAt)) {
    problems.push('Choose valid pickup and return date/time.');
  } else {
    const pickup = new Date(selection.pickupAt).getTime();
    const ret = new Date(selection.returnAt).getTime();
    if (ret <= pickup) problems.push('Return must be after pickup.');
    if (pickup < Date.now() - 60_000) problems.push('Pickup cannot be in the past.');
    days = Math.max(1, Math.ceil((ret - pickup) / 86_400_000));
    if (days > 90) problems.push('Hire periods longer than 90 days need a custom quote — contact the operator.');
  }
  const driverOption = selection.driverOption === 'CHAUFFEUR' ? 'CHAUFFEUR' : 'SELF_DRIVE';
  if (driverOption === 'SELF_DRIVE' && !vehicle.self_drive) problems.push(`${vehicle.name} is chauffeur-driven only.`);
  if (driverOption === 'CHAUFFEUR' && !vehicle.chauffeur) problems.push(`${vehicle.name} is self-drive only.`);
  const pickupLocation = String(selection.pickupLocation ?? '').trim();
  const returnLocation = String(selection.returnLocation ?? '').trim();
  if (!pickupLocation) problems.push('Choose a pickup location.');
  if (!returnLocation) problems.push('Choose a return location.');
  const allowedReturns = Array.from(new Set([vehicle.pickup_location, ...(vehicle.return_locations ?? [])]));
  if (returnLocation && !allowedReturns.includes(returnLocation)) problems.push('Choose one of the operator’s supported return locations.');
  const delivery = Boolean(selection.delivery);
  if (delivery && listing.attrs?.delivery_available === false) problems.push('Delivery is not offered by this operator.');
  const oneWay = Boolean(pickupLocation && returnLocation && pickupLocation !== returnLocation);

  const items: QuoteItem[] = [];
  const lines: PriceLine[] = [];
  let rental = 0;
  if (days > 0 && problems.length === 0) {
    let detail = '';
    if (vehicle.weekly_rate && days >= 7) {
      const weeks = Math.floor(days / 7);
      const rem = days % 7;
      const dayRate = vehicle.extra_day_rate ?? vehicle.daily_rate;
      rental = round2(weeks * vehicle.weekly_rate + rem * dayRate);
      detail = `${weeks} week${weeks === 1 ? '' : 's'}${rem ? ` + ${rem} day${rem === 1 ? '' : 's'}` : ''}`;
    } else {
      rental = round2(days * vehicle.daily_rate);
      detail = `${days} day${days === 1 ? '' : 's'} × ${currency} ${vehicle.daily_rate.toLocaleString('en-KE')}`;
    }
    lines.push({ label: `${vehicle.name} hire`, detail: `${detail} · ${driverOption === 'CHAUFFEUR' ? 'with chauffeur' : 'self-drive'}`, quantity: days, unitPrice: days >= 7 && vehicle.weekly_rate ? undefined : vehicle.daily_rate, amount: rental });
    items.push({ kind: 'VEHICLE', refId: vehicle.id, name: vehicle.name, description: `${days} day${days === 1 ? '' : 's'} · ${driverOption === 'CHAUFFEUR' ? 'Chauffeur-driven' : 'Self-drive'}`, quantity: 1, unitPrice: rental, total: rental, startAt: selection.pickupAt, endAt: selection.returnAt, details: { days, driverOption, pickupLocation, returnLocation, oneWay, dailyRate: vehicle.daily_rate, weeklyRate: vehicle.weekly_rate } });
    if (delivery && vehicle.delivery_fee > 0) {
      lines.push({ label: 'Delivery & collection', detail: 'Vehicle delivered to and collected from your preferred location', quantity: 1, unitPrice: vehicle.delivery_fee, amount: round2(vehicle.delivery_fee) });
      items.push({ kind: 'DELIVERY', refId: 'delivery', name: 'Delivery & collection', description: 'Door delivery and collection', quantity: 1, unitPrice: vehicle.delivery_fee, total: round2(vehicle.delivery_fee), startAt: null, endAt: null, details: {} });
    }
  }
  breakdown.lines = lines;
  const itemSummary = `${days} day${days === 1 ? '' : 's'} · ${vehicle.name} · ${pickupLocation}${oneWay ? ` → ${returnLocation}` : ''}`;
  breakdown.summary = itemSummary;
  const baseNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
  breakdown.policyNote = `${baseNote} A refundable security deposit of ${currency} ${vehicle.security_deposit.toLocaleString('en-KE')} is collected at pickup and released after return; it is not part of the hire total.`;
  const requirements: ResourceRequirement[] = isValidIsoDateTime(selection.pickupAt) && isValidIsoDateTime(selection.returnAt) && problems.length === 0 ? [{
    resourceType: 'VEHICLE', resourceId: vehicle.id, listingId: listing.id, startAt: selection.pickupAt, endAt: selection.returnAt, quantity: 1, capacity: 1, label: vehicle.name,
  }] : [];
  return { problems, breakdown, requirements, items, itemSummary, normalizedSelection: { vehicleId: vehicle.id, pickupAt: selection.pickupAt, returnAt: selection.returnAt, pickupLocation, returnLocation, delivery, driverOption, oneWay, days } };
}

/* ----------------------------- Appointments ------------------------------ */

/** True when the staff member's weekly schedule covers the full buffered service interval. */
export function staffScheduleCovers(staff: StaffMember, service: AppointmentService, startAt: string): { ok: boolean; reason?: string } {
  const start = new Date(startAt).getTime();
  const bufferedStart = new Date(start - service.buffer_before_min * 60_000);
  const bufferedEnd = new Date(start + (service.duration_min + service.buffer_after_min) * 60_000);
  const parts = nairobiParts(bufferedStart.toISOString());
  const endParts = nairobiParts(bufferedEnd.toISOString());
  const schedules = (staff.schedules ?? []).filter((s) => s.weekday === parts.weekday);
  if (schedules.length === 0) return { ok: false, reason: `${staff.name} does not work on this day.` };
  for (const s of schedules) {
    const shiftStart = minutesOfTime(s.start_time);
    const shiftEnd = minutesOfTime(s.end_time);
    if (parts.minutes >= shiftStart && endParts.minutes <= shiftEnd) return { ok: true };
  }
  return { ok: false, reason: `${staff.name} is not available at that time (working hours ${schedules[0].start_time}–${schedules[0].end_time}).` };
}

/** Finds the first qualified staff member free for the buffered service interval. */
export function resolveAvailableStaff(listing: ListingWithInventory, service: AppointmentService, startAt: string, preferredStaffId?: string | null): StaffMember | null {
  const staffList = listing.staff ?? [];
  const candidates = preferredStaffId ? staffList.filter((s) => s.id === preferredStaffId) : staffList;
  const startMs = new Date(startAt).getTime();
  const bufferedStart = new Date(startMs - service.buffer_before_min * 60_000).toISOString();
  const bufferedEnd = new Date(startMs + (service.duration_min + service.buffer_after_min) * 60_000).toISOString();
  for (const staff of candidates) {
    if (!staffScheduleCovers(staff, service, startAt).ok) continue;
    const remaining = remainingCapacity({ resourceType: 'STAFF', resourceId: staff.id, startAt: bufferedStart, endAt: bufferedEnd, capacity: 1 });
    if (remaining >= 1) return staff;
  }
  return null;
}

export interface AppointmentSlot {
  startAt: string; // ISO UTC
  localTime: string; // HH:mm Nairobi
  staffIds: string[];
}

/** Generates real bookable appointment slots for one service on one Nairobi date. */
export function generateAppointmentSlots(listing: ListingWithInventory, serviceId: string, date: string, preferredStaffId?: string | null, now = new Date()): AppointmentSlot[] {
  const service = (listing.services ?? []).find((s) => s.id === serviceId);
  if (!service || !isValidDate(date)) return [];
  const weekday = weekdayOfDate(date);
  const staffList = (listing.staff ?? []).filter((s) => !preferredStaffId || s.id === preferredStaffId);
  const starts = new Set<string>();
  for (const staff of staffList) {
    for (const s of (staff.schedules ?? []).filter((x) => x.weekday === weekday)) {
      const shiftStart = minutesOfTime(s.start_time) + service.buffer_before_min;
      const shiftEnd = minutesOfTime(s.end_time) - service.duration_min - service.buffer_after_min;
      for (let m = shiftStart; m <= shiftEnd; m += 15) {
        const startAt = nairobiLocalToIso(date, `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
        if (new Date(startAt).getTime() <= now.getTime()) continue;
        starts.add(startAt);
      }
    }
  }
  const slots: AppointmentSlot[] = [];
  for (const startAt of Array.from(starts).sort()) {
    const free = resolveAvailableStaff(listing, service, startAt, preferredStaffId ?? null);
    if (free) slots.push({ startAt, localTime: nairobiParts(startAt).time, staffIds: [free.id] });
  }
  return slots;
}

function quoteAppointments(listing: ListingWithInventory, selection: AppointmentSelection, now: Date): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const service = (listing.services ?? []).find((s) => s.id === selection.serviceId);
  const currency = listing.currency;
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');
  if (!service) {
    problems.push('Select a valid service.');
    return { problems, breakdown, requirements: [], items: [], itemSummary: '', normalizedSelection: {}, resolvedStaffId: null };
  }
  let resolvedStaffId: string | null = null;
  const startAt = selection.startAt;
  if (!isValidIsoDateTime(startAt)) {
    problems.push('Choose an appointment time.');
  } else {
    if (new Date(startAt).getTime() <= now.getTime()) problems.push('Appointment times must be in the future.');
    const staffList = listing.staff ?? [];
    if (selection.staffId) {
      const preferred = staffList.find((s) => s.id === selection.staffId);
      if (!preferred) problems.push('The selected staff member does not work at this provider.');
      else {
        const covered = staffScheduleCovers(preferred, service, startAt);
        if (!covered.ok) problems.push(covered.reason ?? 'The selected staff member is not available at that time.');
        else resolvedStaffId = preferred.id;
      }
    } else {
      const any = resolveAvailableStaff(listing, service, startAt, null);
      if (!any) {
        const staffWithSchedule = staffList.some((s) => staffScheduleCovers(s, service, startAt).ok);
        problems.push(staffWithSchedule ? 'That time is already booked. Please choose another slot.' : 'No staff are scheduled at that time. Please choose another slot.');
      } else resolvedStaffId = any.id;
    }
  }
  const items: QuoteItem[] = [];
  const lines: PriceLine[] = [];
  const staff = (listing.staff ?? []).find((s) => s.id === resolvedStaffId);
  if (problems.length === 0 && resolvedStaffId) {
    const bufferedStart = addMinutesIso(startAt, -service.buffer_before_min);
    const bufferedEnd = addMinutesIso(startAt, service.duration_min + service.buffer_after_min);
    lines.push({ label: service.name, detail: `${service.duration_min} min${staff ? ` · ${staff.name}` : ''}`, quantity: 1, unitPrice: service.price, amount: round2(service.price) });
    items.push({ kind: 'SERVICE', refId: service.id, name: service.name, description: `${service.duration_min} min${staff ? ` with ${staff.name}` : ''}`, quantity: 1, unitPrice: service.price, total: round2(service.price), startAt, endAt: addMinutesIso(startAt, service.duration_min), details: { staffId: resolvedStaffId, staffName: staff?.name ?? '', bufferBeforeMin: service.buffer_before_min, bufferAfterMin: service.buffer_after_min, deliveryMode: selection.deliveryMode ?? service.delivery_mode } });
    breakdown.lines = lines;
    const parts = nairobiParts(startAt);
    const itemSummary = `${service.name}${staff ? ` with ${staff.name}` : ''} · ${parts.date} ${parts.time}`;
    breakdown.summary = itemSummary;
    breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
    const requirement: ResourceRequirement = { resourceType: 'STAFF', resourceId: resolvedStaffId, listingId: listing.id, startAt: bufferedStart, endAt: bufferedEnd, quantity: 1, capacity: 1, label: staff?.name ?? 'Staff member' };
    return { problems, breakdown, requirements: [requirement], items, itemSummary, normalizedSelection: { serviceId: service.id, staffId: resolvedStaffId, startAt, deliveryMode: selection.deliveryMode ?? service.delivery_mode }, resolvedStaffId };
  }
  breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
  return { problems, breakdown, requirements: [], items, itemSummary: '', normalizedSelection: {}, resolvedStaffId };
}

/* -------------------------------- Travel -------------------------------- */

function quoteTravel(listing: ListingWithInventory, selection: TravelSelection, now: Date): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const currency = listing.currency;
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');
  const departure = (listing.departures ?? []).find((d) => d.id === selection.departureId);
  if (!departure) {
    problems.push('Select an actual departure date for this trip.');
    return { problems, breakdown, requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }
  const today = todayNairobi(now);
  if (departure.departure_date < today) problems.push('This departure date has already passed.');
  if (departure.status === 'DRAFT') problems.push('This departure is not published yet.');
  if (departure.status === 'CLOSED') problems.push('Bookings for this departure are closed.');
  if (departure.status === 'CANCELLED') problems.push('This departure has been cancelled by the operator.');
  if (departure.status === 'FULL') problems.push('This departure is full. Please choose another date.');
  if (departure.status === 'COMPLETED') problems.push('This departure has already taken place.');
  if (departure.departure_date >= today && departure.booking_deadline && departure.booking_deadline < today) {
    problems.push('The booking deadline for this departure has passed.');
  }
  const adults = Math.floor(Number(selection.adults ?? 0));
  const children = Math.floor(Number(selection.children ?? 0));
  if (!Number.isFinite(adults) || adults < 0 || !Number.isFinite(children) || children < 0) problems.push('Participant quantities must be zero or more.');
  const privateTrip = Boolean(selection.privateTrip);
  if (privateTrip) {
    if (adults + children < 1) problems.push('A private trip needs at least one traveller.');
    if (departure.price_private === null || departure.price_private === undefined) problems.push('Private trips are not offered on this departure.');
    const maxPax = Number(listing.attrs?.max_participants ?? departure.seats_total);
    if (adults + children > Math.min(maxPax, departure.seats_total)) problems.push(`This departure allows up to ${Math.min(maxPax, departure.seats_total)} participants in total.`);
  } else {
    if (adults + children < 1) problems.push('Select at least one traveller.');
    if (departure.price_adult === null || departure.price_adult === undefined) problems.push('This departure is price on request — contact the operator.');
    if (children > 0 && (departure.price_child === null || departure.price_child === undefined)) problems.push('Child rates are not offered on this departure.');
  }
  const seatsBookedNow = seatsBooked(departure.id);
  const remaining = Math.max(0, departure.seats_total - seatsBookedNow);
  const reservationQty = privateTrip ? departure.seats_total : adults + children;
  if (privateTrip && reservationQty > remaining) problems.push('This departure does not have enough remaining seats for a private trip. Please choose another date.');
  else if (!privateTrip && adults + children > remaining) problems.push(remaining === 0 ? 'This departure is now full. Please choose another date.' : `Only ${remaining} seat${remaining === 1 ? '' : 's'} remain on this departure.`);

  const items: QuoteItem[] = [];
  const lines: PriceLine[] = [];
  const endAt = addDaysToDate(departure.return_date ?? departure.departure_date, 1);
  if (problems.length === 0) {
    if (privateTrip && departure.price_private) {
      lines.push({ label: 'Private trip (exclusive departure)', detail: `Up to ${departure.seats_total} participants · ${departure.departure_date} ${departure.departure_time}`, quantity: 1, unitPrice: departure.price_private, amount: round2(departure.price_private) });
      items.push({ kind: 'PRIVATE_TRIP', refId: departure.id, name: 'Private trip', description: `${adults} adult${adults === 1 ? '' : 's'}${children ? `, ${children} child${children === 1 ? '' : 'ren'}` : ''} · exclusive departure`, quantity: 1, unitPrice: departure.price_private, total: round2(departure.price_private), startAt: `${departure.departure_date}T${departure.departure_time}:00+03:00`, endAt, details: { departureId: departure.id, adults, children, privateTrip: true, departureDate: departure.departure_date, departureTime: departure.departure_time, meetingPoint: departure.meeting_point, pickupPoint: departure.pickup_point, reportingTime: departure.reporting_time } });
    } else {
      if (adults > 0 && departure.price_adult) {
        const amount = round2(adults * departure.price_adult);
        lines.push({ label: 'Adult traveller', detail: `${adults} × ${currency} ${departure.price_adult.toLocaleString('en-KE')}`, quantity: adults, unitPrice: departure.price_adult, amount });
        items.push({ kind: 'ADULT', refId: departure.id, name: 'Adult traveller', description: `${listing.title} — departure ${departure.departure_date} ${departure.departure_time}`, quantity: adults, unitPrice: departure.price_adult, total: amount, startAt: `${departure.departure_date}T${departure.departure_time}:00+03:00`, endAt, details: { departureId: departure.id, departureDate: departure.departure_date, departureTime: departure.departure_time, meetingPoint: departure.meeting_point, pickupPoint: departure.pickup_point, reportingTime: departure.reporting_time } });
      }
      if (children > 0 && departure.price_child) {
        const amount = round2(children * departure.price_child);
        lines.push({ label: 'Child traveller', detail: `${children} × ${currency} ${departure.price_child.toLocaleString('en-KE')}`, quantity: children, unitPrice: departure.price_child, amount });
        items.push({ kind: 'CHILD', refId: departure.id, name: 'Child traveller', description: `${listing.title} — departure ${departure.departure_date} ${departure.departure_time}`, quantity: children, unitPrice: departure.price_child, total: amount, startAt: `${departure.departure_date}T${departure.departure_time}:00+03:00`, endAt, details: { departureId: departure.id, departureDate: departure.departure_date, departureTime: departure.departure_time, meetingPoint: departure.meeting_point, pickupPoint: departure.pickup_point, reportingTime: departure.reporting_time } });
      }
    }
  }
  breakdown.lines = lines;
  const travellersSummary = privateTrip ? `Private trip · ${adults + children} traveller${adults + children === 1 ? '' : 's'}` : `${adults} adult${adults === 1 ? '' : 's'}${children > 0 ? ` · ${children} child${children === 1 ? '' : 'ren'}` : ''}`;
  const itemSummary = `${travellersSummary} · departure ${departure.departure_date} ${departure.departure_time}`;
  breakdown.summary = itemSummary;
  breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
  const requirements: ResourceRequirement[] = problems.length === 0 ? [{
    resourceType: 'DEPARTURE', resourceId: departure.id, listingId: listing.id, startAt: departure.departure_date, endAt, quantity: reservationQty, capacity: departure.seats_total, label: `Departure on ${departure.departure_date} (${departure.departure_time})`,
  }] : [];
  return { problems, breakdown, requirements, items, itemSummary, normalizedSelection: { departureId: departure.id, adults, children, privateTrip, pickupPoint: selection.pickupPoint ?? departure.pickup_point } };
}

/* -------------------------------- Events -------------------------------- */

function quoteEvents(listing: ListingWithInventory, selection: EventSelection, now: Date): { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null } {
  const problems: string[] = [];
  const currency = listing.currency;
  const breakdown = emptyBreakdown(currency, listing.deposit_policy, '');
  const session = (listing.sessions ?? []).find((s) => s.id === selection.sessionId);
  const rawItems = Array.isArray(selection.items) ? selection.items : [];
  if (!session) {
    problems.push('Select an event session.');
    return { problems, breakdown, requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }
  if (session.status !== 'ACTIVE') problems.push('This event session is not open for sale.');
  const startsMs = new Date(session.starts_at).getTime();
  if (startsMs <= now.getTime()) problems.push('This event session has already started or ended.');
  const ticketTypes = listing.ticketTypes ?? [];
  const merged = new Map<string, { quantity: number; attendees: string[] }>();
  for (const it of rawItems) {
    const qty = Math.floor(Number(it.quantity ?? 0));
    if (!it.ticketTypeId || !Number.isFinite(qty) || qty <= 0) continue;
    const existing = merged.get(it.ticketTypeId);
    if (existing) existing.quantity += qty;
    else merged.set(it.ticketTypeId, { quantity: qty, attendees: Array.isArray(it.attendees) ? it.attendees.filter((a): a is string => typeof a === 'string') : [] });
  }
  if (merged.size === 0) problems.push('Select at least one ticket.');
  const items: QuoteItem[] = [];
  const requirements: ResourceRequirement[] = [];
  const lines: PriceLine[] = [];
  let ticketCount = 0;
  for (const [ticketTypeId, entry] of merged) {
    const tt = ticketTypes.find((t) => t.id === ticketTypeId && t.session_id === session.id);
    if (!tt) { problems.push('One of the selected ticket types is not valid for this session.'); continue; }
    if (!tt.active) { problems.push(`${tt.name} is not on sale.`); continue; }
    const nowIso = now.toISOString();
    if (tt.sales_start && tt.sales_start > nowIso) problems.push(`Sales for ${tt.name} have not opened yet.`);
    if (tt.sales_end && tt.sales_end < nowIso) problems.push(`Sales for ${tt.name} have closed.`);
    if (entry.quantity < tt.min_per_order) problems.push(`${tt.name} requires a minimum of ${tt.min_per_order} per order.`);
    if (entry.quantity > tt.max_per_order) problems.push(`${tt.name} allows a maximum of ${tt.max_per_order} per order.`);
    const sold = Number(one<{ total: number | null }>(`SELECT SUM(quantity) AS total FROM inventory_allocations WHERE resource_type = 'TICKET_TYPE' AND resource_id = ? AND status IN ('HELD','CONSUMED')`, tt.id)?.total ?? 0);
    const remaining = tt.quantity_total - sold;
    if (entry.quantity > remaining) problems.push(remaining <= 0 ? `${tt.name} is sold out.` : `Only ${remaining} × ${tt.name} remain.`);
    const amount = round2(entry.quantity * tt.price);
    lines.push({ label: tt.name, detail: `${entry.quantity} × ${currency} ${tt.price.toLocaleString('en-KE')} · ${session.name}`, quantity: entry.quantity, unitPrice: tt.price, amount });
    items.push({ kind: 'TICKET', refId: tt.id, name: tt.name, description: `${session.name} · ${pricingFormatSession(session.starts_at)}`, quantity: entry.quantity, unitPrice: tt.price, total: amount, startAt: session.starts_at, endAt: session.ends_at, details: { ticketTypeId: tt.id, sessionId: session.id, sessionName: session.name, attendees: entry.attendees, restrictions: tt.restrictions } });
    requirements.push({ resourceType: 'TICKET_TYPE', resourceId: tt.id, listingId: listing.id, startAt: session.starts_at, endAt: session.ends_at, quantity: entry.quantity, capacity: tt.quantity_total, label: `${tt.name} (${session.name})` });
    ticketCount += entry.quantity;
  }
  breakdown.lines = lines;
  const itemSummary = `${ticketCount} ticket${ticketCount === 1 ? '' : 's'} · ${session.name}`;
  breakdown.summary = itemSummary;
  breakdown.policyNote = policyNoteFor(listing.deposit_policy, listing.deposit_value, 0, 0, currency);
  return {
    problems, breakdown, requirements, items, itemSummary,
    normalizedSelection: { sessionId: session.id, items: Array.from(merged, ([ticketTypeId, v]) => ({ ticketTypeId, quantity: v.quantity, attendees: v.attendees })) },
  };
}

function pricingFormatSession(iso: string): string {
  const p = nairobiParts(iso);
  return `${p.date} ${p.time}`;
}

/* ------------------------------ Public API ------------------------------- */

export interface QuoteOptions {
  couponCode?: string | null;
  userId?: string | null;
  email?: string | null;
  now?: Date;
}

/**
 * Evaluates a selection for a listing: validates rules, computes the
 * server-authoritative breakdown, resource requirements and line items.
 */
export function quoteListing(listing: ListingWithInventory, selectionInput: unknown, options: QuoteOptions = {}): QuoteResult {
  const selection = (selectionInput ?? {}) as BookingSelection;
  const now = options.now ?? new Date();
  const base = { listingId: listing.id, vertical: listing.vertical ?? '', ok: false, problems: [] as string[] };
  if (!listing.vertical) {
    return { ...base, problems: ['This listing is not a bookable product.'], breakdown: emptyBreakdown(listing.currency, listing.deposit_policy, ''), requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }
  let result: { problems: string[]; breakdown: PriceBreakdown; requirements: ResourceRequirement[]; items: QuoteItem[]; itemSummary: string; normalizedSelection: Record<string, unknown>; resolvedStaffId?: string | null };
  switch (listing.vertical) {
    case 'STAYS': result = quoteStays(listing, selection as StaySelection, now); break;
    case 'VENUES': result = quoteVenues(listing, selection as VenueSelection); break;
    case 'VEHICLE_HIRE': result = quoteVehicles(listing, selection as VehicleSelection); break;
    case 'APPOINTMENTS': result = quoteAppointments(listing, selection as AppointmentSelection, now); break;
    case 'TRAVEL': result = quoteTravel(listing, selection as TravelSelection, now); break;
    case 'EVENTS': result = quoteEvents(listing, selection as EventSelection, now); break;
    default:
      return { ...base, problems: ['Unsupported booking type.'], breakdown: emptyBreakdown(listing.currency, listing.deposit_policy, ''), requirements: [], items: [], itemSummary: '', normalizedSelection: {} };
  }

  const { breakdown } = result;
  const problems = [...result.problems];
  const enquiry = result.breakdown.lines.length === 0 && (listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY');

  if (!enquiry) {
    const subtotal = round2(breakdown.lines.reduce((sum, l) => sum + l.amount, 0));
    // Delivery and other already-included fees are lines; fees/taxes default to zero unless configured.
    breakdown.subtotal = subtotal;
    breakdown.fees = 0;
    breakdown.taxes = 0;
    let discount = 0;
    if (options.couponCode && options.couponCode.trim()) {
      const evaluation = validateCoupon(options.couponCode, {
        vertical: listing.vertical, listingId: listing.id, currency: listing.currency, subtotal,
        userId: options.userId, email: options.email, now,
      });
      if (evaluation.ok && evaluation.code) {
        discount = evaluation.amount;
        breakdown.coupon = { code: evaluation.code, amount: discount };
      } else {
        problems.push(evaluation.reason ?? 'Coupon could not be applied.');
      }
    }
    breakdown.discount = discount;
    breakdown.total = round2(Math.max(0, subtotal + breakdown.fees + breakdown.taxes - discount));
    const policy: DepositPolicy = listing.booking_mode === 'ENQUIRY' ? 'ENQUIRY' : listing.deposit_policy;
    breakdown.depositPolicy = policy;
    breakdown.depositDue = computeDeposit(policy, listing.deposit_value, breakdown.total);
    breakdown.depositPercent = policy === 'PERCENT' ? listing.deposit_value : null;
    breakdown.outstandingAtBooking = breakdown.total;
    breakdown.balanceDue = round2(Math.max(0, breakdown.total - breakdown.depositDue));
    breakdown.policyNote = policyNoteFor(policy, listing.deposit_value, breakdown.depositDue, breakdown.total, listing.currency);
  }

  const ok = problems.length === 0;
  return {
    ok,
    problems,
    listingId: listing.id,
    vertical: listing.vertical,
    breakdown,
    requirements: ok ? result.requirements : [],
    items: ok ? result.items : [],
    itemSummary: result.itemSummary,
    normalizedSelection: result.normalizedSelection,
    resolvedStaffId: result.resolvedStaffId ?? null,
  };
}

/** Convenience loader used by API routes and services. */
export function quoteForListingId(listingId: string, selection: unknown, options: QuoteOptions = {}): QuoteResult {
  const listing = getListingWithInventory(listingId);
  if (!listing) throw new Error('Listing not found.');
  return quoteListing(listing, selection, options);
}

export function activeAllocationsForListing(listingId: string): Array<{ resource_type: string; resource_id: string; start_at: string; end_at: string; quantity: number; status: string; booking_id: string }> {
  return all(`SELECT resource_type, resource_id, start_at, end_at, quantity, status, booking_id FROM inventory_allocations WHERE listing_id = ? AND status IN ('HELD','CONSUMED') ORDER BY start_at`, listingId);
}
