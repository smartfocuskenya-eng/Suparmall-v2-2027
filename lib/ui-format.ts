import { BOOKING_VERTICALS, VERTICAL_BY_KEY, formatDate, formatDateTime, formatMoney } from './constants';
import type { Booking, Listing } from './types';

/** Pure UI formatting helpers shared by client components and server rendering. */

export function verticalLabel(vertical: string | null | undefined): string {
  if (!vertical) return 'Marketplace';
  return VERTICAL_BY_KEY[vertical]?.name ?? vertical.replace(/_/g, ' ');
}

export function verticalRoute(vertical: string | null | undefined): string | null {
  if (!vertical) return null;
  return VERTICAL_BY_KEY[vertical]?.route ?? null;
}

export function verticalImage(vertical: string | null | undefined): string | null {
  if (!vertical) return null;
  return VERTICAL_BY_KEY[vertical]?.image ?? null;
}

export function allVerticals() {
  return BOOKING_VERTICALS;
}

export function priceLabel(listing: Pick<Listing, 'price_from' | 'currency' | 'pricing_basis'>): { label: string; onRequest: boolean } {
  if (listing.price_from === null || listing.price_from === undefined) return { label: 'Price on request', onRequest: true };
  return {
    label: `${formatMoney(listing.price_from, listing.currency)}${listing.pricing_basis ? ` ${listing.pricing_basis}` : ''}`,
    onRequest: false,
  };
}

export function depositSummary(booking: Pick<Booking, 'deposit_policy' | 'deposit_due' | 'total' | 'currency' | 'deposit_policy'>): string {
  switch (booking.deposit_policy) {
    case 'ENQUIRY':
      return 'Enquiry only — price on request. No payment is taken online.';
    case 'PAY_LATER':
      return 'Approved invoice / pay later. No payment is due at booking.';
    case 'PERCENT':
      return `Deposit of ${formatMoney(booking.deposit_due, booking.currency)} due now; balance by arrangement with the provider.`;
    case 'FIXED':
      return `Fixed deposit of ${formatMoney(booking.deposit_due, booking.currency)} due now.`;
    case 'FULL':
    default:
      return `Full amount of ${formatMoney(booking.total, booking.currency)} due now.`;
  }
}

function str(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

/** Human "when" line for a booking list. Returns empty string when the vertical has no simple range. */
export function bookingWhen(booking: Pick<Booking, 'vertical' | 'selection' | 'pricing'>): string {
  const sel = (booking.selection ?? {}) as Record<string, unknown>;
  switch (booking.vertical) {
    case 'STAYS':
      return `${str(sel.checkIn) || '—'} → ${str(sel.checkOut) || '—'} · ${str(sel.units || 1)} unit(s)`;
    case 'VENUES':
      return `${str(sel.date) || '—'} · ${str(sel.startTime) || '—'}–${str(sel.endTime) || '—'}`;
    case 'VEHICLE_HIRE':
      return `${sel.pickupAt ? formatDateTime(str(sel.pickupAt)) : '—'} → ${sel.returnAt ? formatDateTime(str(sel.returnAt)) : '—'}`;
    case 'APPOINTMENTS':
      return sel.startAt ? formatDateTime(str(sel.startAt)) : '—';
    case 'TRAVEL': {
      const dep = sel.departureDate ? formatDate(str(sel.departureDate)) : '—';
      const time = str(sel.departureTime);
      return `${dep}${time ? ` · ${time}` : ''}`;
    }
    case 'EVENTS':
      return booking.pricing?.summary || 'Event tickets';
    default:
      return '';
  }
}

export function selectionDetails(booking: Pick<Booking, 'vertical' | 'selection'>): Array<{ label: string; value: string }> {
  const sel = (booking.selection ?? {}) as Record<string, unknown>;
  const out: Array<{ label: string; value: string }> = [];
  const push = (label: string, value: unknown) => {
    const v = str(value);
    if (v) out.push({ label, value: v });
  };
  switch (booking.vertical) {
    case 'STAYS':
      push('Unit type', sel.unitName);
      push('Check-in', sel.checkIn);
      push('Check-out', sel.checkOut);
      push('Units', sel.units);
      push('Guests', `${str(sel.adults || 1)} adult(s), ${str(sel.children || 0)} child(ren)`);
      break;
    case 'VENUES':
      push('Space', sel.spaceName);
      push('Date', sel.date);
      push('Time', `${str(sel.startTime)}–${str(sel.endTime)}`);
      push('Layout', sel.layout);
      push('Guests', sel.guests);
      break;
    case 'VEHICLE_HIRE':
      push('Vehicle', sel.vehicleName);
      push('Pickup', sel.pickupAt ? formatDateTime(str(sel.pickupAt)) : '');
      push('Return', sel.returnAt ? formatDateTime(str(sel.returnAt)) : '');
      push('Pickup location', sel.pickupLocation);
      push('Return location', sel.returnLocation);
      push('Driver option', sel.driverOption === 'CHAUFFEUR' ? 'Chauffeur' : 'Self-drive');
      break;
    case 'APPOINTMENTS':
      push('Service', sel.serviceName);
      push('With', sel.staffName || 'Any available professional');
      push('Appointment', sel.startAt ? formatDateTime(str(sel.startAt)) : '');
      push('Delivery mode', sel.deliveryMode);
      break;
    case 'TRAVEL':
      push('Departure', `${str(sel.departureDate)} ${str(sel.departureTime)}`.trim());
      push('Return', `${str(sel.returnDate)} ${str(sel.returnTime)}`.trim());
      push('Reporting time', sel.reportingTime);
      push('Pickup point', sel.pickupPoint);
      push('Meeting point', sel.meetingPoint);
      push('Travellers', `${str(sel.adults ?? '')} adult(s), ${str(sel.children ?? 0)} child(ren)`);
      push('Trip type', sel.privateTrip ? 'Private trip (exclusive departure)' : 'Shared seats');
      break;
    case 'EVENTS':
      push('Session', sel.sessionName);
      push('Items', sel.itemSummary);
      break;
    default:
      break;
  }
  return out;
}

export function paymentModeLabel(method: string, provider?: string | null): string {
  if (method === 'TEST_SIMULATOR' || provider === 'simulator' || provider === 'SIMULATOR') return 'TEST_SIMULATOR — no real money';
  if (method === 'MOBILE_MONEY' || provider === 'mpesa') return 'M-Pesa (Daraja)';
  if (method === 'CARD' || provider === 'card') return 'Card (hosted checkout)';
  return method;
}

export function percent(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.max(0, Math.min(100, Math.round((part / whole) * 100)));
}

export function humaniseKey(key: string): string {
  return key
    .replace(/^_+|_+$/g, '')
    .split(/[_-]+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}
