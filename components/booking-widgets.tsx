'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, ApiClientError, errorMessage } from '@/lib/api/client';
import { HOLD_MINUTES, formatDate, formatDateTime, formatMoney } from '@/lib/constants';
import type { Booking, ListingWithInventory, PriceBreakdown } from '@/lib/types';
import { useApi, useDebounced, newIdempotencyKey } from './hooks';
import { useSession } from './providers';
import { Alert, Badge, ErrorBox } from './ui';
import { Breakdown, PolicyNote } from './price-breakdown';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface QuoteResponse {
  valid: boolean;
  ok: boolean;
  problems: string[];
  listingId: string;
  vertical: string;
  breakdown: PriceBreakdown;
  items: Array<{ kind: string; name: string; quantity: number; total: number }>;
  itemSummary: string;
  normalizedSelection: Record<string, unknown>;
  resolvedStaffId: string | null;
}

interface AppointmentSlot {
  startAt: string;
  localTime: string;
  staffIds: string[];
  available: boolean;
}

interface SlotsResponse {
  slots: Array<Record<string, any>>;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function dateStrLocal(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function localDateTimeInput(dateStr: string, hour: number, minute = 0): string {
  return `${dateStr}T${pad2(hour)}:${pad2(minute)}`;
}

function localInputToIso(value: string): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function isoToLocalInput(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return localDateTimeInput(dateStrLocal(d), d.getHours(), d.getMinutes());
}

function buildInitialSelection(listing: ListingWithInventory, today: string): Record<string, any> | null {
  switch (listing.vertical) {
    case 'STAYS': {
      const unit = (listing.units ?? []).find((u) => u.active);
      if (!unit) return null;
      const checkIn = addDays(today, 1);
      return {
        unitTypeId: unit.id,
        checkIn,
        checkOut: addDays(checkIn, Math.max(1, unit.min_stay || 1)),
        units: 1,
        adults: 1,
        children: 0,
        extras: [] as string[],
      };
    }
    case 'VENUES': {
      const space = (listing.spaces ?? []).find((s) => s.active);
      if (!space) return null;
      const layouts = Object.keys(space.capacity_layouts ?? {});
      const layout = layouts[0] ?? '';
      const cap = layout ? Number(space.capacity_layouts[layout]) : 10;
      const endHour = Math.min(23, 9 + Math.max(1, Math.ceil(space.min_hours || 1)));
      return {
        spaceId: space.id,
        date: addDays(today, 1),
        startTime: '09:00',
        endTime: `${pad2(endHour)}:00`,
        layout,
        guests: Math.min(Math.max(1, cap || 10), 40),
      };
    }
    case 'VEHICLE_HIRE': {
      const vehicle = (listing.vehicles ?? []).find((v) => v.active && v.status === 'AVAILABLE')
        ?? (listing.vehicles ?? []).find((v) => v.active);
      if (!vehicle) return null;
      return {
        vehicleId: vehicle.id,
        pickupAt: localInputToIso(localDateTimeInput(addDays(today, 1), 9)),
        returnAt: localInputToIso(localDateTimeInput(addDays(today, 2), 9)),
        pickupLocation: vehicle.pickup_location,
        returnLocation: vehicle.pickup_location,
        delivery: false,
        driverOption: vehicle.self_drive ? 'SELF_DRIVE' : 'CHAUFFEUR',
      };
    }
    case 'APPOINTMENTS': {
      const service = (listing.services ?? []).find((s) => s.active);
      if (!service) return null;
      return {
        serviceId: service.id,
        staffId: '',
        startAt: '',
        apptDate: addDays(today, 1),
        deliveryMode: service.delivery_mode || '',
        _note: '',
      };
    }
    case 'TRAVEL': {
      const deps = listing.departures ?? [];
      const dep = deps.find((d) => d.status === 'OPEN' && (d.seats_remaining ?? d.seats_total) > 0) ?? deps[0];
      if (!dep) return null;
      return {
        departureId: dep.id,
        adults: 1,
        children: 0,
        privateTrip: false,
        pickupPoint: dep.pickup_point || '',
      };
    }
    case 'EVENTS': {
      const session = (listing.sessions ?? []).find((s) => s.status === 'ACTIVE' && new Date(s.starts_at).getTime() > Date.now());
      return { sessionId: session?.id ?? '', items: [] as Array<{ ticketTypeId: string; quantity: number; attendees?: string[] }> };
    }
    default:
      return null;
  }
}

function firstTicketType(listing: ListingWithInventory, sessionId: string) {
  const tts = (listing.ticketTypes ?? []).filter((t) => t.session_id === sessionId && t.active);
  return tts.find((t) => (t.remaining ?? t.quantity_total) > 0) ?? tts[0] ?? null;
}

function ticketQtyForSession(listing: ListingWithInventory, sessionId: string): Record<string, number> {
  const first = firstTicketType(listing, sessionId);
  if (!first) return {};
  return { [first.id]: Math.max(1, first.min_per_order || 1) };
}

/**
 * The only way the browser books: send a selection (never an amount) to the
 * quote endpoint, display what the server returns, then create the booking
 * with an Idempotency-Key so a retried click can never double-book.
 */
export function BookingWidget({ listing }: { listing: ListingWithInventory }) {
  const router = useRouter();
  const { user } = useSession();
  const vertical = listing.vertical;
  const [today] = useState(() => dateStrLocal(new Date()));
  const initial = useMemo(() => buildInitialSelection(listing, today), [listing, today]);
  const [selection, setSelection] = useState<Record<string, any> | null>(initial);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponNotice, setCouponNotice] = useState<string | null>(null);

  const [ticketQty, setTicketQty] = useState<Record<string, number>>(() => (
    vertical === 'EVENTS' && initial?.sessionId ? ticketQtyForSession(listing, String(initial.sessionId)) : {}
  ));
  const [attendees, setAttendees] = useState<Record<string, string[]>>({});
  const [contact, setContact] = useState({ name: '', email: '', phone: '' });
  const [touchedContact, setTouchedContact] = useState(false);

  useEffect(() => {
    if (user && !touchedContact) {
      setContact({ name: user.name ?? '', email: user.email ?? '', phone: user.phone ?? '' });
    }
  }, [user, touchedContact]);

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitProblems, setSubmitProblems] = useState<string[]>([]);
  const idemRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const patch = (partial: Record<string, any>) => {
    setSelection((prev) => (prev ? { ...prev, ...partial } : prev));
    setSubmitError(null);
    setSubmitProblems([]);
  };

  // Build the effective selection (events derive their items from per-type quantities).
  const effectiveSelection = useMemo(() => {
    if (!selection) return null;
    if (vertical === 'EVENTS') {
      const items = Object.entries(ticketQty)
        .filter(([, qty]) => qty > 0)
        .map(([ticketTypeId, quantity]) => ({
          ticketTypeId,
          quantity,
          attendees: (attendees[ticketTypeId] ?? []).slice(0, Math.min(quantity, 12)),
        }));
      return { ...selection, items };
    }
    if (vertical === 'APPOINTMENTS') {
      const { apptDate: _apptDate, _note: _note, ...rest } = selection;
      return rest;
    }
    return selection;
  }, [selection, vertical, ticketQty, attendees]);

  const debouncedSelection = useDebounced(effectiveSelection, 300);
  const selectionKey = JSON.stringify(debouncedSelection);

  // Appointments: live slots (canonical endpoint).
  const apptSlotsUrl = vertical === 'APPOINTMENTS' && selection?.serviceId && selection?.apptDate
    ? `/api/v1/bookings/listings/${listing.id}/slots?serviceId=${encodeURIComponent(selection.serviceId)}&date=${encodeURIComponent(selection.apptDate)}${selection.staffId ? `&staffId=${encodeURIComponent(selection.staffId)}` : ''}`
    : null;
  const apptSlots = useApi<SlotsResponse>(apptSlotsUrl);

  // Travel: live departures (canonical endpoint).
  const travelSlots = useApi<SlotsResponse>(vertical === 'TRAVEL' ? `/api/v1/bookings/listings/${listing.id}/slots` : null);

  // Server quote for the current selection.
  useEffect(() => {
    if (!debouncedSelection) {
      setQuote(null);
      return;
    }
    if (vertical === 'APPOINTMENTS' && !(debouncedSelection as any).startAt) {
      setQuote(null);
      setQuoteError(null);
      setQuoteLoading(false);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    apiFetch<QuoteResponse>('/api/v1/quotes', {
      method: 'POST',
      body: { listingId: listing.id, selection: debouncedSelection, couponCode: appliedCoupon || null },
    })
      .then((res) => {
        if (cancelled) return;
        setQuote(res);
        setQuoteError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setQuote(null);
        setQuoteError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing.id, vertical, selectionKey, appliedCoupon]);

  // When slots refresh, make sure the chosen appointment slot still exists.
  useEffect(() => {
    if (vertical !== 'APPOINTMENTS' || !selection?.startAt || !apptSlots.data) return;
    const list = (apptSlots.data.slots ?? []) as unknown as AppointmentSlot[];
    if (list.length > 0 && !list.some((s) => s.startAt === selection.startAt)) {
      setSelection((prev) => (prev ? { ...prev, startAt: '' } : prev));
    }
  }, [apptSlots.data, vertical, selection?.startAt]);

  if (!listing.vertical) {
    return (
      <div className="card">
        <p className="muted mb-0">This marketplace listing is not bookable online. Message the seller from the listing page to enquire.</p>
      </div>
    );
  }

  const isEnquiry = listing.booking_mode === 'ENQUIRY' || listing.deposit_policy === 'ENQUIRY';
  const isRequest = listing.booking_mode === 'REQUEST';

  if (!initial || !selection) {
    return (
      <div className="card">
        <h3>Booking</h3>
        <Alert tone="warn" title="No bookable options yet">
          The provider has not configured bookable inventory for this listing. Send a message or check back soon.
        </Alert>
      </div>
    );
  }

  const couponProblem = quote?.problems.find((p) => /coupon/i.test(p)) ?? null;
  const otherProblems = quote && !quote.valid ? quote.problems.filter((p) => p !== couponProblem) : [];
  const canQuote = Boolean(quote?.valid);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon('');
      setCouponNotice('Coupon removed.');
      return;
    }
    setCouponNotice(null);
    setAppliedCoupon(code);
  };

  const submit = async () => {
    setSubmitError(null);
    setSubmitProblems([]);
    if (!user) {
      router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`);
      return;
    }
    if (!quote?.valid || !effectiveSelection) {
      setSubmitProblems(quote?.problems?.length ? quote.problems : ['Complete your selection to continue.']);
      return;
    }
    if (!contact.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()) || contact.phone.replace(/\D/g, '').length < 9) {
      setSubmitError('Enter the lead guest name, a valid email and a phone number with at least 9 digits.');
      return;
    }
    const body = {
      listingId: listing.id,
      selection: effectiveSelection,
      customer: { name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim() },
      couponCode: isEnquiry ? null : (appliedCoupon || null),
    };
    const fingerprint = JSON.stringify(body);
    if (!idemRef.current || idemRef.current.fingerprint !== fingerprint) {
      idemRef.current = { fingerprint, key: newIdempotencyKey('booking') };
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ booking: Booking; idempotentReplay?: boolean }>('/api/v1/bookings', {
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idemRef.current.key },
      });
      idemRef.current = null;
      router.push(`/booking/checkout/${res.booking.id}`);
    } catch (err) {
      const details = err instanceof ApiClientError ? (err.details as { problems?: string[] } | undefined) : undefined;
      if (details?.problems?.length) setSubmitProblems(details.problems);
      setSubmitError(errorMessage(err));
      setSubmitting(false);
    }
  };

  const primaryLabel = isEnquiry
    ? 'Send enquiry'
    : isRequest
      ? 'Request to book'
      : quote?.valid && quote.breakdown.depositDue > 0 && quote.breakdown.depositPolicy !== 'PAY_LATER'
        ? `Continue to payment · ${formatMoney(quote.breakdown.depositDue, listing.currency)}`
        : 'Confirm booking';

  const currentUnit = vertical === 'STAYS' ? (listing.units ?? []).find((u) => u.id === selection.unitTypeId) : undefined;
  const currentSpace = vertical === 'VENUES' ? (listing.spaces ?? []).find((s) => s.id === selection.spaceId) : undefined;
  const currentVehicle = vertical === 'VEHICLE_HIRE' ? (listing.vehicles ?? []).find((v) => v.id === selection.vehicleId) : undefined;
  const currentService = vertical === 'APPOINTMENTS' ? (listing.services ?? []).find((s) => s.id === selection.serviceId) : undefined;

  const apptSlotList = (apptSlots.data?.slots ?? []) as unknown as AppointmentSlot[];
  const travelSlotList = travelSlots.data?.slots ?? [];
  const travelDeparture = vertical === 'TRAVEL'
    ? travelSlotList.find((s) => s.id === selection.departureId)
    : undefined;

  const eventSessions = vertical === 'EVENTS'
    ? (listing.sessions ?? []).filter((s) => s.status === 'ACTIVE' && new Date(s.starts_at).getTime() > Date.now())
    : [];
  const eventSession = eventSessions.find((s) => s.id === selection.sessionId);
  const eventTicketTypes = vertical === 'EVENTS'
    ? (listing.ticketTypes ?? []).filter((t) => t.session_id === selection.sessionId && t.active)
    : [];

  const setTicketQuantity = (ticketTypeId: string, value: number) => {
    setTicketQty((prev) => ({ ...prev, [ticketTypeId]: Math.max(0, Math.floor(Number.isFinite(value) ? value : 0)) }));
    setSubmitError(null);
    setSubmitProblems([]);
  };

  return (
    <div className="card booking-box">
      <div className="row-between mb-2">
        <div>
          <div className="eyebrow">Server-priced booking</div>
          {listing.price_from === null ? (
            <div className="price-big">Price on request</div>
          ) : (
            <div className="price-big">{formatMoney(listing.price_from, listing.currency)} <small>{listing.pricing_basis ?? ''}</small></div>
          )}
        </div>
        <Badge tone={isEnquiry ? 'purple' : isRequest ? 'info' : 'brand'}>
          {isEnquiry ? 'Enquiry only' : isRequest ? 'Host approval' : 'Instant booking'}
        </Badge>
      </div>

      <div className="stack">
        {vertical === 'STAYS' && currentUnit ? (
          <>
            <label className="field">
              <span>Unit type</span>
              <select className="select" value={selection.unitTypeId} onChange={(e) => {
                const unit = (listing.units ?? []).find((u) => u.id === e.target.value);
                const checkIn = selection.checkIn || addDays(today, 1);
                patch({
                  unitTypeId: e.target.value,
                  checkOut: unit ? addDays(checkIn, Math.max(1, unit.min_stay || 1)) : selection.checkOut,
                  adults: 1,
                  children: 0,
                  units: 1,
                  extras: [],
                });
              }}>
                {(listing.units ?? []).map((u) => (
                  <option key={u.id} value={u.id}>{u.name} — {u.base_rate ? `${formatMoney(u.base_rate, u.currency)} / night` : 'Rate on request'}</option>
                ))}
              </select>
              <span className="hint">Sleeps up to {currentUnit.max_adults} adult(s) and {currentUnit.max_children} child(ren) per unit · {currentUnit.total_units} unit(s) · min {currentUnit.min_stay} night(s)</span>
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Check-in</span>
                <input className="input" type="date" min={today} value={selection.checkIn} onChange={(e) => {
                  const checkIn = e.target.value;
                  const nights = Math.max(1, currentUnit.min_stay || 1);
                  patch({ checkIn, checkOut: selection.checkOut && selection.checkOut > checkIn ? selection.checkOut : addDays(checkIn, nights) });
                }} />
              </label>
              <label className="field">
                <span>Check-out</span>
                <input className="input" type="date" min={addDays(selection.checkIn || today, 1)} value={selection.checkOut} onChange={(e) => patch({ checkOut: e.target.value })} />
              </label>
              <label className="field">
                <span>Units</span>
                <input className="input" type="number" min={1} max={currentUnit.total_units} value={selection.units} onChange={(e) => patch({ units: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>Adults</span>
                <input className="input" type="number" min={1} max={Math.max(1, currentUnit.max_adults * Number(selection.units || 1))} value={selection.adults} onChange={(e) => patch({ adults: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>Children</span>
                <input className="input" type="number" min={0} max={Math.max(0, currentUnit.max_children * Number(selection.units || 1))} value={selection.children} onChange={(e) => patch({ children: Number(e.target.value) })} />
              </label>
            </div>
            {(currentUnit.extras ?? []).length > 0 ? (
              <div>
                <span className="field-label">Optional extras</span>
                <div className="stack-sm">
                  {(currentUnit.extras ?? []).map((extra) => {
                    const selected: string[] = Array.isArray(selection.extras) ? selection.extras : [];
                    const on = selected.includes(extra.id);
                    return (
                      <label key={extra.id} className="check">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => patch({ extras: on ? selected.filter((id) => id !== extra.id) : [...selected, extra.id] })}
                        />
                        <span>{extra.name} <span className="muted small">· {formatMoney(extra.price, currentUnit.currency)} {extra.basis.replace(/_/g, ' ').toLowerCase()}</span></span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </>
        ) : null}

        {vertical === 'VENUES' && currentSpace ? (
          <>
            <label className="field">
              <span>Space</span>
              <select className="select" value={selection.spaceId} onChange={(e) => {
                const space = (listing.spaces ?? []).find((s) => s.id === e.target.value);
                const layouts = Object.keys(space?.capacity_layouts ?? {});
                const layout = layouts[0] ?? '';
                const cap = layout && space ? Number(space.capacity_layouts[layout]) : 10;
                patch({ spaceId: e.target.value, layout, guests: Math.min(Math.max(1, cap || 10), 40) });
              }}>
                {(listing.spaces ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {formatMoney(s.hourly_rate, s.currency)} / hour</option>
                ))}
              </select>
              <span className="hint">Minimum {currentSpace.min_hours} hour(s) · hire fee {formatMoney(currentSpace.hire_fee, currentSpace.currency)} · {currentSpace.indoor ? 'Indoor' : 'Outdoor'}</span>
            </label>
            <label className="field">
              <span>Event date</span>
              <input className="input" type="date" min={today} value={selection.date} onChange={(e) => patch({ date: e.target.value })} />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Start time</span>
                <input className="input" type="time" value={selection.startTime} onChange={(e) => patch({ startTime: e.target.value })} />
              </label>
              <label className="field">
                <span>End time</span>
                <input className="input" type="time" value={selection.endTime} onChange={(e) => patch({ endTime: e.target.value })} />
              </label>
              <label className="field">
                <span>Seating layout</span>
                <select className="select" value={selection.layout} onChange={(e) => {
                  const layout = e.target.value;
                  const cap = Number(currentSpace.capacity_layouts[layout] ?? 0);
                  patch({ layout, guests: Math.min(Number(selection.guests || 1), cap || Number(selection.guests || 1)) });
                }}>
                  {Object.entries(currentSpace.capacity_layouts).map(([key, cap]) => (
                    <option key={key} value={key}>{key.replace(/_/g, ' ')} — up to {cap}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Guests</span>
                <input className="input" type="number" min={1} value={selection.guests} onChange={(e) => patch({ guests: Number(e.target.value) })} />
              </label>
            </div>
          </>
        ) : null}

        {vertical === 'VEHICLE_HIRE' && currentVehicle ? (
          <>
            <label className="field">
              <span>Vehicle</span>
              <select className="select" value={selection.vehicleId} onChange={(e) => {
                const v = (listing.vehicles ?? []).find((x) => x.id === e.target.value);
                patch({
                  vehicleId: e.target.value,
                  pickupLocation: v?.pickup_location ?? selection.pickupLocation,
                  returnLocation: v?.pickup_location ?? selection.returnLocation,
                  driverOption: v?.self_drive ? 'SELF_DRIVE' : 'CHAUFFEUR',
                });
              }}>
                {(listing.vehicles ?? []).map((v) => (
                  <option key={v.id} value={v.id}>{v.name} — {formatMoney(v.daily_rate, v.currency)} / day{v.status !== 'AVAILABLE' ? ` (${v.status})` : ''}</option>
                ))}
              </select>
              <span className="hint">{currentVehicle.transmission} · {currentVehicle.fuel} · {currentVehicle.passengers} seats · security deposit {formatMoney(currentVehicle.security_deposit, currentVehicle.currency)}</span>
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Pickup</span>
                <input className="input" type="datetime-local" value={isoToLocalInput(selection.pickupAt)} onChange={(e) => patch({ pickupAt: localInputToIso(e.target.value) })} />
              </label>
              <label className="field">
                <span>Return</span>
                <input className="input" type="datetime-local" value={isoToLocalInput(selection.returnAt)} onChange={(e) => patch({ returnAt: localInputToIso(e.target.value) })} />
              </label>
              <label className="field">
                <span>Pickup location</span>
                <select className="select" value={selection.pickupLocation} onChange={(e) => patch({ pickupLocation: e.target.value })}>
                  {Array.from(new Set([currentVehicle.pickup_location, ...(currentVehicle.return_locations ?? [])])).map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Return location</span>
                <select className="select" value={selection.returnLocation} onChange={(e) => patch({ returnLocation: e.target.value })}>
                  {Array.from(new Set([currentVehicle.pickup_location, ...(currentVehicle.return_locations ?? [])])).map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="row">
              <label className="check">
                <input type="radio" name="driverOption" checked={selection.driverOption === 'SELF_DRIVE'} disabled={!currentVehicle.self_drive} onChange={() => patch({ driverOption: 'SELF_DRIVE' })} />
                <span>Self-drive{!currentVehicle.self_drive ? ' (unavailable)' : ''}</span>
              </label>
              <label className="check">
                <input type="radio" name="driverOption" checked={selection.driverOption === 'CHAUFFEUR'} disabled={!currentVehicle.chauffeur} onChange={() => patch({ driverOption: 'CHAUFFEUR' })} />
                <span>Chauffeur{!currentVehicle.chauffeur ? ' (unavailable)' : ''}</span>
              </label>
            </div>
            {listing.attrs?.delivery_available !== false && currentVehicle.delivery_fee > 0 ? (
              <label className="check">
                <input type="checkbox" checked={Boolean(selection.delivery)} onChange={(e) => patch({ delivery: e.target.checked })} />
                <span>Delivery &amp; collection (+{formatMoney(currentVehicle.delivery_fee, currentVehicle.currency)})</span>
              </label>
            ) : null}
            {(currentVehicle.requires_documents ?? []).length > 0 ? (
              <p className="note mb-0">Bring: {currentVehicle.requires_documents.join(', ')}.</p>
            ) : null}
          </>
        ) : null}

        {vertical === 'APPOINTMENTS' && currentService ? (
          <>
            <label className="field">
              <span>Service</span>
              <select className="select" value={selection.serviceId} onChange={(e) => {
                const svc = (listing.services ?? []).find((s) => s.id === e.target.value);
                patch({ serviceId: e.target.value, startAt: '', deliveryMode: svc?.delivery_mode ?? '' });
              }}>
                {(listing.services ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {formatMoney(s.price, s.currency)} · {s.duration_min} min</option>
                ))}
              </select>
              <span className="hint">Appointment times are Africa/Nairobi (UTC+3).</span>
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Professional</span>
                <select className="select" value={selection.staffId || ''} onChange={(e) => patch({ staffId: e.target.value, startAt: '' })}>
                  <option value="">Any available</option>
                  {(listing.staff ?? []).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}{s.title ? ` — ${s.title}` : ''}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Date</span>
                <input className="input" type="date" min={today} value={selection.apptDate || ''} onChange={(e) => patch({ apptDate: e.target.value, startAt: '' })} />
              </label>
            </div>
            {/* Selected slot is attached to the selection sent for quoting. */}
            <input type="hidden" value={selection.startAt || ''} readOnly />
            <div>
              <span className="field-label">Available times</span>
              {apptSlots.loading ? <p className="note">Checking live availability…</p> : null}
              {apptSlots.error ? <ErrorBox error={apptSlots.error} onRetry={apptSlots.reload} /> : null}
              {!apptSlots.loading && !apptSlots.error && apptSlotList.length === 0 ? (
                <p className="note">No open times on this date{selection.staffId ? ' with that professional' : ''}. Try another date or professional.</p>
              ) : null}
              {apptSlotList.length > 0 ? (
                <div className="pill-list">
                  {apptSlotList.map((slot) => (
                    <button
                      key={slot.startAt}
                      type="button"
                      className={`btn btn-sm ${selection.startAt === slot.startAt ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => patch({ startAt: slot.startAt })}
                    >
                      {slot.localTime}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        {vertical === 'TRAVEL' ? (
          <>
            {travelSlots.loading && travelSlotList.length === 0 ? <p className="note">Loading live departures…</p> : null}
            {travelSlots.error ? <ErrorBox error={travelSlots.error} onRetry={travelSlots.reload} /> : null}
            <label className="field">
              <span>Departure</span>
              <select
                className="select"
                value={selection.departureId}
                onChange={(e) => {
                  const dep = travelSlotList.find((s) => s.id === e.target.value);
                  patch({ departureId: e.target.value, pickupPoint: dep?.pickupPoint ?? selection.pickupPoint });
                }}
              >
                {travelSlotList.length === 0 && !travelSlots.loading ? <option value={selection.departureId}>No open departures</option> : null}
                {travelSlotList.map((s) => (
                  <option key={s.id} value={s.id} disabled={s.status !== 'OPEN' || Number(s.seatsRemaining) <= 0}>
                    {formatDate(s.date)} · {s.departureTime} — {s.status === 'OPEN' ? `${s.seatsRemaining} seat(s) left` : s.status}{s.status === 'OPEN' && s.priceAdult ? ` — from ${formatMoney(s.priceAdult, s.currency)}` : ''}
                  </option>
                ))}
              </select>
              {travelDeparture ? (
                <span className="hint">
                  Returns {travelDeparture.returnDate ? `${formatDate(travelDeparture.returnDate)} ${travelDeparture.returnTime ?? ''}` : 'same day'} · meet {travelDeparture.meetingPoint || '—'} · reporting {travelDeparture.reportingTime || '—'}
                  {travelDeparture.bookingDeadline ? ` · book by ${formatDate(travelDeparture.bookingDeadline)}` : ''}
                </span>
              ) : null}
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Adults</span>
                <input className="input" type="number" min={0} max={Math.max(1, Number(travelDeparture?.seatsRemaining ?? 99))} value={selection.adults} onChange={(e) => patch({ adults: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>Children</span>
                <input className="input" type="number" min={0} max={Math.max(0, Number(travelDeparture?.seatsRemaining ?? 99))} value={selection.children} onChange={(e) => patch({ children: Number(e.target.value) })} />
              </label>
            </div>
            {travelDeparture && travelDeparture.pricePrivate !== null && travelDeparture.pricePrivate !== undefined ? (
              <label className="check">
                <input type="checkbox" checked={Boolean(selection.privateTrip)} onChange={(e) => patch({ privateTrip: e.target.checked })} />
                <span>Private trip — exclusive departure ({formatMoney(travelDeparture.pricePrivate, travelDeparture.currency)})</span>
              </label>
            ) : null}
            {travelDeparture ? (
              <p className="note mb-0">
                Pickup: {travelDeparture.pickupPoint || '—'}. Seats are real inventory for this departure and are held for {HOLD_MINUTES} minutes while you pay.
              </p>
            ) : null}
          </>
        ) : null}

        {vertical === 'EVENTS' ? (
          <>
            <label className="field">
              <span>Session</span>
              <select
                className="select"
                value={selection.sessionId}
                onChange={(e) => {
                  const sessionId = e.target.value;
                  patch({ sessionId });
                  setTicketQty(sessionId ? ticketQtyForSession(listing, sessionId) : {});
                  setAttendees({});
                }}
              >
                {eventSessions.length === 0 ? <option value="">No upcoming sessions on sale</option> : null}
                {eventSessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {formatDateTime(s.starts_at)} · {s.venue || 'Venue TBC'}</option>
                ))}
              </select>
              {eventSession ? (
                <span className="hint">Doors {eventSession.doors_open ? formatDateTime(eventSession.doors_open) : '—'} · starts {formatDateTime(eventSession.starts_at)}</span>
              ) : null}
            </label>
            {eventTicketTypes.length > 0 ? (
              <div className="stack-sm">
                {eventTicketTypes.map((tt) => {
                  const qty = ticketQty[tt.id] ?? 0;
                  const remaining = tt.remaining ?? tt.quantity_total;
                  const soldOut = remaining <= 0;
                  const names = attendees[tt.id] ?? [];
                  return (
                    <div key={tt.id} className="card-soft">
                      <div className="row-between">
                        <div>
                          <strong>{tt.name}</strong>
                          <div className="small muted">{formatMoney(tt.price, tt.currency)} · {soldOut ? 'Sold out' : `${remaining} remaining`}{tt.description ? ` · ${tt.description}` : ''}</div>
                        </div>
                        <input
                          className="input input-sm"
                          style={{ width: 82 }}
                          type="number"
                          min={0}
                          max={Math.max(0, Math.min(tt.max_per_order || 10, remaining))}
                          value={qty}
                          disabled={soldOut}
                          aria-label={`${tt.name} quantity`}
                          onChange={(e) => setTicketQuantity(tt.id, Number(e.target.value))}
                        />
                      </div>
                      <div className="small muted mt-1">Min {tt.min_per_order} · max {tt.max_per_order} per order{tt.restrictions ? ` · ${tt.restrictions}` : ''}</div>
                      {qty > 0 ? (
                        <div className="stack-sm mt-1">
                          <span className="field-label">Attendee names (optional — printed on tickets)</span>
                          {Array.from({ length: Math.min(qty, 12) }).map((_, idx) => (
                            <input
                              key={idx}
                              className="input input-sm"
                              placeholder={`Attendee ${idx + 1} name`}
                              value={names[idx] ?? ''}
                              onChange={(e) => {
                                const next = [...names];
                                next[idx] = e.target.value;
                                setAttendees((prev) => ({ ...prev, [tt.id]: next }));
                              }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="note">No ticket types are on sale for this session.</p>
            )}
          </>
        ) : null}

        <div>
          <span className="field-label">Coupon code</span>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input
              className="input"
              placeholder="e.g. WELCOME10"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }}
              aria-label="Coupon code"
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon}>{appliedCoupon && couponInput.trim().toUpperCase() === appliedCoupon ? 'Reapply' : 'Apply'}</button>
          </div>
          {appliedCoupon ? (
            <div className="row mt-1">
              <Badge tone="info">Code: {appliedCoupon}</Badge>
              <button type="button" className="btn-link small" onClick={() => { setAppliedCoupon(''); setCouponInput(''); setCouponNotice('Coupon removed.'); }}>Remove</button>
            </div>
          ) : null}
          {couponNotice ? <span className="hint">{couponNotice}</span> : null}
          {couponProblem ? <div className="alert alert-warn mt-1" style={{ marginBottom: 0 }}>{couponProblem}</div> : null}
          {appliedCoupon && quote?.valid && quote.breakdown.coupon ? (
            <div className="alert alert-ok mt-1" style={{ marginBottom: 0 }}>Coupon applied — you save {formatMoney(quote.breakdown.coupon.amount, quote.breakdown.currency)}.</div>
          ) : null}
        </div>

        {quoteError ? <ErrorBox error={quoteError} /> : null}
        {otherProblems.length > 0 ? (
          <div className="alert alert-warn" style={{ marginBottom: 0 }}>
            <strong>The server could not price this selection yet</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {otherProblems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        ) : null}
        {quote && quote.valid ? (
          <div>
            <Breakdown breakdown={quote.breakdown} currency={listing.currency} showBalance />
            <PolicyNote breakdown={quote.breakdown} />
            {!isEnquiry && !isRequest && quote.breakdown.depositDue > 0 && quote.breakdown.depositPolicy !== 'PAY_LATER' ? (
              <p className="note">Inventory is held for {HOLD_MINUTES} minutes once you continue to payment. A booking is only confirmed after the payment is verified.</p>
            ) : null}
            {isEnquiry ? <p className="note">No payment and no card details are taken at enquiry stage.</p> : null}
            {isRequest ? <p className="note">The host reviews your request first. If approved, the payment step becomes available (or the booking is confirmed for pay-later listings).</p> : null}
          </div>
        ) : null}
        {quoteLoading ? <p className="note mb-0">Updating server quote…</p> : null}

        {listing.status === 'LIVE' ? (
          <>
            <div className="divider" style={{ margin: '4px 0' }} />
            <div className="form-grid">
              <label className="field span-2">
                <span>Lead guest name</span>
                <input className="input" value={contact.name} onChange={(e) => { setTouchedContact(true); setContact({ ...contact, name: e.target.value }); }} placeholder="Full name" autoComplete="name" />
              </label>
              <label className="field">
                <span>Email</span>
                <input className="input" type="email" value={contact.email} onChange={(e) => { setTouchedContact(true); setContact({ ...contact, email: e.target.value }); }} placeholder="you@example.com" autoComplete="email" />
              </label>
              <label className="field">
                <span>Phone</span>
                <input className="input" type="tel" value={contact.phone} onChange={(e) => { setTouchedContact(true); setContact({ ...contact, phone: e.target.value }); }} placeholder="+254 7xx xxx xxx" autoComplete="tel" />
              </label>
            </div>
            {submitError ? (
              <div className="alert alert-danger" role="alert">
                <strong>Booking not created</strong>
                {submitError}
                {submitProblems.length > 0 ? (
                  <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                    {submitProblems.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                ) : null}
              </div>
            ) : null}
            <button type="button" className="btn btn-accent btn-lg btn-block" disabled={submitting || !canQuote} onClick={submit}>
              {submitting ? 'Creating booking…' : user ? primaryLabel : 'Sign in to book'}
            </button>
            {!canQuote && !quoteLoading ? <p className="note mt-1">Fix the selection above to continue.</p> : null}
            {!user ? (
              <p className="note mt-1">
                You will be asked to <Link href={`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`}>sign in</Link> so the booking, voucher and messages appear in your account. New here? <Link href={`/register?next=${encodeURIComponent(`/listing/${listing.id}`)}`}>Create an account</Link>.
              </p>
            ) : null}
          </>
        ) : (
          <Alert tone="warn" title="Preview only">
            This listing is in status <strong>{listing.status.replace(/_/g, ' ')}</strong> and cannot be booked until it is live.
          </Alert>
        )}
      </div>
    </div>
  );
}
