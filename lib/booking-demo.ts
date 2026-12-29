/**
 * Demo booking system with QR code generation, ticket management, and check-in functionality
 * Uses localStorage for demo state persistence
 */

const TICKETS_KEY = 'sf_tickets_v1';
const CHECKINS_KEY = 'sf_checkins_v1';
const PASSES_KEY = 'sf_passes_v1';
const PASS_CHECKINS_KEY = 'sf_pass_checkins_v1';
const BOOKINGS_KEY = 'sf_booking_state_v1';

// ============ Types ============

export interface Ticket {
  token: string;
  ref: string;
  listingId: string;
  eventTitle: string;
  organiser: string;
  attendee: string;
  ticketType: string;
  kind: string;
  issuedAt: string;
  status: 'valid' | 'used';
  payload?: string;
  usedAt?: string;
}

export interface CheckIn {
  token: string;
  ref: string;
  listingId: string;
  checkedInAt: string;
  staff: string;
}

export interface Pass {
  token: string;
  ref: string;
  listingId: string;
  title: string;
  provider: string;
  holder: string;
  bookingType: string;
  kind: string;
  meta: Record<string, any>;
  issuedAt: string;
  status: 'valid' | 'used';
  payload?: string;
  usedAt?: string;
}

export interface PassCheckIn {
  token: string;
  ref: string;
  listingId: string;
  bookingType: string;
  checkedInAt: string;
  staff: string;
}

export interface BookingState {
  [ref: string]: Record<string, any> & { updatedAt: string };
}

export interface CheckInResult {
  ok: boolean;
  code: string;
  message: string;
  ticket?: Ticket;
  pass?: Pass;
  checkin?: CheckIn | PassCheckIn | null;
}

export interface TicketStatus {
  state: 'unknown' | 'valid' | 'used';
  label: string;
}

// ============ Storage Helpers ============

const read = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: any): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const uid = (n = 10): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const arr = typeof crypto !== 'undefined' && crypto.getRandomValues 
    ? crypto.getRandomValues(new Uint8Array(n)) 
    : null;
  for (let i = 0; i < n; i++) {
    out += chars[arr ? arr[i] % chars.length : Math.floor(Math.random() * chars.length)];
  }
  return out;
};

// ============ QR Code Functions ============

export interface QRPayloadParams {
  ref: string;
  token: string;
  listingId?: string;
  eventTitle?: string;
  kind?: string;
  label?: string;
}

export function qrPayload({ 
  ref, 
  token, 
  listingId = '', 
  eventTitle = '', 
  kind = 'EVENT', 
  label = '' 
}: QRPayloadParams): string {
  return `SUPARMALL|${String(kind).toUpperCase()}|${ref}|${token}|${listingId || ''}|${String(label || eventTitle || '').slice(0, 60)}`;
}

export function qrImageUrl(data: string, size = 220): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&format=png&data=${encodeURIComponent(data)}`;
}

export interface ParsedQRPayload {
  kind: string;
  ref: string;
  token: string;
  listingId: string;
}

export function parseQrPayload(text: string = ''): ParsedQRPayload | null {
  const raw = String(text || '').trim();
  if (!raw) return null;
  
  if (raw.startsWith('SUPARMALL|')) {
    const parts = raw.split('|');
    // SUPARMALL|KIND|REF|TOKEN|LISTINGID|LABEL
    const [, kind = '', ref = '', token = '', listingId = ''] = parts;
    if (token) {
      return { 
        kind: kind.toLowerCase(), 
        ref, 
        token, 
        listingId: listingId || '' 
      };
    }
  }
  
  // Allow manual entry of token or ref-token
  if (/^[A-Z0-9-]{6,}$/i.test(raw)) {
    return { 
      token: raw.toUpperCase(), 
      ref: '', 
      kind: '', 
      listingId: '' 
    };
  }
  
  return null;
}

// ============ Event Ticket Functions ============

export interface IssueEventTicketsParams {
  orderRef: string;
  listing: { id?: string; title?: string; who?: string } | null;
  qty?: number;
  attendeeName?: string;
  ticketType?: string;
}

export function issueEventTickets({ 
  orderRef, 
  listing, 
  qty = 1, 
  attendeeName = '', 
  ticketType = 'General' 
}: IssueEventTicketsParams): Ticket[] {
  const tickets = read<Ticket[]>(TICKETS_KEY, []);
  const issued = Array.from({ length: Math.max(1, qty) }, (_, i) => {
    const token = `EVT-${uid(10)}`;
    const t: Ticket = {
      token,
      ref: orderRef,
      listingId: listing?.id || '',
      eventTitle: listing?.title || 'Event',
      organiser: listing?.who || '',
      attendee: attendeeName || `Attendee ${i + 1}`,
      ticketType,
      kind: 'event',
      issuedAt: new Date().toISOString(),
      status: 'valid',
    };
    t.payload = qrPayload({ 
      ref: orderRef, 
      token, 
      listingId: t.listingId, 
      kind: 'EVENT', 
      label: t.eventTitle 
    });
    return t;
  });
  write(TICKETS_KEY, [...issued, ...tickets]);
  return issued;
}

export function getTicketsByRef(ref: string): Ticket[] {
  return read<Ticket[]>(TICKETS_KEY, []).filter((t) => t.ref === ref);
}

export function getTicketByToken(token: string): Ticket | null {
  const needle = String(token || '').trim().toUpperCase();
  return read<Ticket[]>(TICKETS_KEY, []).find(
    (t) => String(t.token).toUpperCase() === needle
  ) || null;
}

export interface CheckInOptions {
  staff?: string;
  listingId?: string;
}

export function checkInTicket(
  token: string, 
  { staff = 'Host device', listingId = '' }: CheckInOptions = {}
): CheckInResult {
  const needle = String(token || '').trim().toUpperCase();
  const tickets = read<Ticket[]>(TICKETS_KEY, []);
  const idx = tickets.findIndex((t) => String(t.token).toUpperCase() === needle);
  
  if (idx < 0) {
    return { 
      ok: false, 
      code: 'not_found', 
      message: 'Ticket not found. Check the QR code or enter a valid ticket code.' 
    };
  }
  
  const ticket = tickets[idx];
  
  if (listingId && ticket.listingId && ticket.listingId !== listingId) {
    return { 
      ok: false, 
      code: 'wrong_event', 
      message: 'This ticket belongs to a different event.', 
      ticket 
    };
  }
  
  const checkins = read<CheckIn[]>(CHECKINS_KEY, []);
  const existing = checkins.find((c) => String(c.token).toUpperCase() === needle);
  
  if (existing || ticket.status === 'used') {
    return {
      ok: false,
      code: 'already_used',
      message: `Already checked in. This ticket cannot be reused (checked in ${new Date(existing?.checkedInAt || ticket.usedAt || Date.now()).toLocaleString()}).`,
      ticket,
      checkin: existing || null,
    };
  }
  
  const checkin: CheckIn = { 
    token: ticket.token, 
    ref: ticket.ref, 
    listingId: ticket.listingId, 
    checkedInAt: new Date().toISOString(), 
    staff 
  };
  
  tickets[idx] = { ...ticket, status: 'used', usedAt: checkin.checkedInAt };
  write(TICKETS_KEY, tickets);
  write(CHECKINS_KEY, [checkin, ...checkins]);
  
  return { 
    ok: true, 
    code: 'checked_in', 
    message: 'Check-in accepted. Ticket is now marked as used and cannot be scanned again.', 
    ticket: tickets[idx], 
    checkin 
  };
}

export function ticketStatus(token: string): TicketStatus {
  const ticket = getTicketByToken(token);
  if (!ticket) return { state: 'unknown', label: 'Unknown ticket' };
  
  const checkins = read<CheckIn[]>(CHECKINS_KEY, []);
  const used = ticket.status === 'used' || 
    checkins.some((c) => String(c.token).toUpperCase() === String(token).toUpperCase());
  
  return used 
    ? { state: 'used', label: 'Checked in (used)' } 
    : { state: 'valid', label: 'Valid — not checked in' };
}

// ============ Booking State Management ============

export function saveBookingState(ref: string, state: Record<string, any>): Record<string, any> {
  const map = read<BookingState>(BOOKINGS_KEY, {});
  map[ref] = { ...(map[ref] || {}), ...state, updatedAt: new Date().toISOString() };
  write(BOOKINGS_KEY, map);
  return map[ref];
}

export function getBookingState(ref: string): Record<string, any> | null {
  return read<BookingState>(BOOKINGS_KEY, {})[ref] || null;
}

// ============ Booking Pass Functions ============

export interface IssueBookingPassParams {
  ref: string;
  listing: { id?: string; title?: string; who?: string; bt?: string } | null;
  bookingType?: string;
  holder?: string;
  meta?: Record<string, any>;
  kind?: string;
}

export function issueBookingPass({ 
  ref, 
  listing, 
  bookingType = '', 
  holder = '', 
  meta = {}, 
  kind = 'PASS' 
}: IssueBookingPassParams): Pass {
  const passes = read<Pass[]>(PASSES_KEY, []);
  const token = `${String(kind).toUpperCase().slice(0, 3)}-${uid(10)}`;
  
  const pass: Pass = {
    token,
    ref,
    listingId: listing?.id || '',
    title: listing?.title || 'Booking',
    provider: listing?.who || '',
    holder: holder || (meta.fullName as string) || 'Guest',
    bookingType: bookingType || listing?.bt || '',
    kind: String(kind).toLowerCase(),
    meta: { ...meta },
    issuedAt: new Date().toISOString(),
    status: 'valid',
  };
  
  pass.payload = qrPayload({ 
    ref, 
    token, 
    listingId: pass.listingId, 
    kind: String(kind).toUpperCase(), 
    label: pass.title 
  });
  
  write(PASSES_KEY, [pass, ...passes]);
  return pass;
}

export function getPassesByRef(ref: string): Pass[] {
  return read<Pass[]>(PASSES_KEY, []).filter((p) => p.ref === ref);
}

export function getPassByToken(token: string): Pass | null {
  const needle = String(token || '').trim().toUpperCase();
  return read<Pass[]>(PASSES_KEY, []).find(
    (p) => String(p.token).toUpperCase() === needle
  ) || null;
}

export function passStatus(token: string): TicketStatus {
  const pass = getPassByToken(token);
  if (!pass) return { state: 'unknown', label: 'Unknown pass' };
  
  const checkins = read<PassCheckIn[]>(PASS_CHECKINS_KEY, []);
  const used = pass.status === 'used' || 
    checkins.some((c) => String(c.token).toUpperCase() === String(token).toUpperCase());
  
  return used 
    ? { state: 'used', label: 'Checked in (used)' } 
    : { state: 'valid', label: 'Valid — not checked in' };
}

export interface CheckInPassOptions {
  staff?: string;
  listingId?: string;
  bookingType?: string;
}

export function checkInPass(
  token: string, 
  { staff = 'Host/staff device', listingId = '', bookingType = '' }: CheckInPassOptions = {}
): CheckInResult {
  const needle = String(token || '').trim().toUpperCase();
  const passes = read<Pass[]>(PASSES_KEY, []);
  const idx = passes.findIndex((p) => String(p.token).toUpperCase() === needle);
  
  if (idx < 0) {
    return { 
      ok: false, 
      code: 'not_found', 
      message: 'Pass/booking code not found. Check the QR code or enter a valid code.' 
    };
  }
  
  const pass = passes[idx];
  
  if (listingId && pass.listingId && pass.listingId !== listingId) {
    return { 
      ok: false, 
      code: 'wrong_listing', 
      message: 'This pass belongs to a different listing/booking.', 
      pass 
    };
  }
  
  if (bookingType && pass.bookingType && pass.bookingType !== bookingType) {
    return { 
      ok: false, 
      code: 'wrong_type', 
      message: 'This pass belongs to a different booking type.', 
      pass 
    };
  }
  
  const checkins = read<PassCheckIn[]>(PASS_CHECKINS_KEY, []);
  const existing = checkins.find((c) => String(c.token).toUpperCase() === needle);
  
  if (existing || pass.status === 'used') {
    return {
      ok: false,
      code: 'already_used',
      message: `Already checked in. This pass cannot be reused (checked in ${new Date(existing?.checkedInAt || pass.usedAt || Date.now()).toLocaleString()}).`,
      pass,
      checkin: existing || null,
    };
  }
  
  const checkin: PassCheckIn = { 
    token: pass.token, 
    ref: pass.ref, 
    listingId: pass.listingId, 
    bookingType: pass.bookingType, 
    checkedInAt: new Date().toISOString(), 
    staff 
  };
  
  passes[idx] = { ...pass, status: 'used', usedAt: checkin.checkedInAt };
  write(PASSES_KEY, passes);
  write(PASS_CHECKINS_KEY, [checkin, ...checkins]);
  
  return { 
    ok: true, 
    code: 'checked_in', 
    message: 'Check-in accepted. Pass is marked as used for this demo flow.', 
    pass: passes[idx], 
    checkin 
  };
}

export function getCredentialByToken(token: string): Ticket | Pass | null {
  return getTicketByToken(token) || getPassByToken(token);
}
