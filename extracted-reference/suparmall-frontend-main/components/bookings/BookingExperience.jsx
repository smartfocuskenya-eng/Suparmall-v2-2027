'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Icon from '../Icon';
import FlowStepper from '../FlowStepper';
import DemoDisclosure from '../DemoDisclosure';
import QrTicket from './QrTicket';
import EventCheckIn from './EventCheckIn';
import { BOOKING_FLOW_CONFIG, BOOKING_EXTRA_MAP } from '@/lib/booking-flow-config';
import { FLOWS } from '@/lib/flows';
import { fmt, makeRef } from '@/lib/format';
import { issueEventTickets, getTicketsByRef, saveBookingState, getBookingState, issueBookingPass, getPassesByRef } from '@/lib/booking-demo';
import { useApp } from '../AppProviders';

const iso = (offsetDays) => { const d = new Date(); d.setDate(d.getDate() + offsetDays); return d.toISOString().slice(0, 10); };
const nightsBetween = (a, b) => Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
const EVENT_TICKETS = [
  { id: 'early', label: 'Early Bird', mult: 0.85, status: 'Limited' },
  { id: 'general', label: 'General Admission', mult: 1, status: 'On sale' },
  { id: 'vip', label: 'VIP', mult: 1.8, status: 'On sale' },
  { id: 'vvip', label: 'VVIP', mult: 2.6, status: 'Few left' },
  { id: 'student', label: 'Student', mult: 0.7, status: 'On sale' },
];

function defaults(slug, listing, user) {
  const name = user?.name?.replace(/^(Buyer|Provider|Staff|Super Admin|Marketplace Review) — /, '') || '';
  const base = { fullName: name, email: user?.email || '', phone: '', note: '', terms: false };
  if (slug === 'stays') return { ...base, checkIn: iso(7), checkOut: iso(9), guests: '2', rooms: '1', arrangement: 'Entire property', arrivalNote: '' };
  if (slug === 'venues') return { ...base, eventDate: iso(21), hireModel: 'Full-day', startTime: '10:00', endTime: '16:00', attendance: '150', layout: 'Banquet', eventPurpose: 'Wedding', setupNote: '' };
  if (slug === 'vehicle-hire') return { ...base, pickupDate: iso(5), pickupTime: '09:00', returnDate: iso(7), returnTime: '17:00', pickupLocation: 'Nairobi CBD', returnLocation: '', driverOption: 'Chauffeur included', licenceNote: '' };
  if (slug === 'events') return { ...base, ticketType: 'general', qty: '2', attendeeName: name, specialAccess: '' };
  if (slug === 'travel') return { ...base, departure: iso(14), participants: '2', travellerMix: 'Adults', pickupPoint: 'Nairobi CBD', requirementsNote: '' };
  return { ...base, appointmentDate: iso(3), slot: '10:00', duration: '45 minutes', staff: 'Any available', delivery: 'In person', reason: '' };
}

function Field({ field, value, onChange, listing }) {
  const common = { value: value ?? '', onChange: (e) => onChange(field.key, e.target.value) };
  if (field.type === 'textarea') return <textarea rows={3} {...common} placeholder={field.placeholder || ''} />;
  if (field.type === 'select') return <select {...common}>{(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  if (field.type === 'ticketType') {
    return (
      <select {...common}>
        {EVENT_TICKETS.map((t) => <option key={t.id} value={t.id}>{t.label} — {fmt(Math.round((listing?.pr || 0) * t.mult))} · {t.status}</option>)}
      </select>
    );
  }
  return <input type={field.type || 'text'} min={field.min} max={field.max} placeholder={field.placeholder || ''} {...common} />;
}

export default function BookingExperience({ listing, bookingType }) {
  const slug = bookingType?.slug || listing?.bt;
  const cfg = BOOKING_FLOW_CONFIG[slug];
  const flowKey = bookingType?.flow || (slug === 'appointments' ? 'health' : slug === 'vehicle-hire' ? 'vehicle' : slug === 'events' ? 'event' : slug);
  const f = FLOWS[flowKey];
  const { user, addOrder, notify } = useApp();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({});
  const [extras, setExtras] = useState({});
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const canBook = listing?.st === 'live';
  if (!cfg || !f) return null;

  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const toggleExtra = (k) => setExtras((s) => ({ ...s, [k]: !s[k] }));

  const pricing = useMemo(() => {
    let units = 1;
    if (slug === 'stays') units = nightsBetween(values.checkIn || iso(7), values.checkOut || iso(8));
    if (slug === 'vehicle-hire') units = nightsBetween(values.pickupDate || iso(5), values.returnDate || iso(6));
    if (slug === 'events') units = Math.max(1, Number(values.qty || 1));
    if (slug === 'travel') units = Math.max(1, Number(values.participants || 1));
    if (slug === 'events') {
      const tier = EVENT_TICKETS.find((t) => t.id === values.ticketType) || EVENT_TICKETS[1];
      var base = Math.round((listing.pr || 0) * tier.mult) * units;
    } else {
      var base = Math.round((listing.pr || 0) * units);
    }
    const extraTotal = Object.entries(extras).filter(([, v]) => v).reduce((sum, [k]) => {
      const ex = (BOOKING_EXTRA_MAP[slug] || {})[k];
      if (!ex) return sum;
      if (slug === 'events') return sum + ex.price;
      if (ex.basis?.includes('per guest') || ex.basis?.includes('per traveller')) return sum + ex.price * (Number(values.guests || values.participants || 1));
      if (ex.basis?.includes('per night') || ex.basis?.includes('per day')) return sum + ex.price * units;
      return sum + ex.price;
    }, 0);
    const total = base + extraTotal;
    const dueNow = Math.round(total * (cfg.depositRate ?? 0));
    return { units, base, extraTotal, total, dueNow, tier: slug === 'events' ? (EVENT_TICKETS.find((t) => t.id === values.ticketType) || EVENT_TICKETS[1]) : null };
  }, [slug, values, extras, listing, cfg]);

  const openFlow = () => {
    if (!canBook) return notify('This listing is not bookable right now. Published, available and bookable are different states.');
    setValues(defaults(slug, listing, user));
    setExtras({});
    setError('');
    setConfirmed(null);
    setOpen(true);
  };

  const validate = () => {
    for (const section of cfg.sections) {
      for (const field of section.fields) {
        if (field.required && !String(values[field.key] ?? '').trim()) return `Please complete: ${field.label}.`;
      }
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return 'Enter a valid email address.';
    if (slug === 'stays' && new Date(values.checkOut) <= new Date(values.checkIn)) return 'Check-out must be after check-in.';
    if (slug === 'vehicle-hire' && new Date(values.returnDate) < new Date(values.pickupDate)) return 'Return date cannot be before pickup.';
    if (slug === 'venues' && values.endTime <= values.startTime && cfg.sections) {
      // allow same-day long hires in demo? keep simple
    }
    if (!values.terms) return 'Please accept the terms/policies for this booking type before continuing.';
    return '';
  };

  const submit = (e) => {
    e.preventDefault();
    const msg = validate();
    if (msg) return setError(msg);
    const ref = makeRef(slug === 'events' ? 'TK' : 'RQ');
    const order = {
      ref,
      listingId: listing.id,
      title: listing.title,
      who: listing.who,
      flow: flowKey,
      bookingType: bookingType?.name,
      total: pricing.total,
      dueNow: pricing.dueNow,
      status: cfg.statuses[0],
      statusIndex: 0,
      meta: { ...values, units: pricing.units, extras: Object.keys(extras).filter((k) => extras[k]), ticketTypeLabel: pricing.tier?.label },
      guest: !user,
      name: values.fullName,
      email: values.email,
      phone: values.phone,
    };
    if (slug === 'events') {
      order.tickets = issueEventTickets({ orderRef: ref, listing, qty: Math.max(1, Number(values.qty || 1)), attendeeName: values.attendeeName || values.fullName, ticketType: pricing.tier?.label || 'General' });
      order.status = cfg.statuses[2] || 'QR tickets issued';
      order.statusIndex = 2;
    } else if (slug === 'travel') {
      order.pass = issueBookingPass({
        ref,
        listing,
        bookingType: slug,
        holder: values.fullName,
        kind: 'TRIP',
        meta: { departure: values.departure, participants: values.participants, pickupPoint: values.pickupPoint, travellerMix: values.travellerMix, email: values.email, phone: values.phone },
      });
      order.status = cfg.statuses[Math.min(3, cfg.statuses.length - 1)] || order.status;
      order.statusIndex = Math.min(3, cfg.statuses.length - 1);
    } else if (slug === 'appointments') {
      order.pass = issueBookingPass({
        ref,
        listing,
        bookingType: slug,
        holder: values.fullName,
        kind: 'APPT',
        meta: { appointmentDate: values.appointmentDate, slot: values.slot, duration: values.duration, staff: values.staff, delivery: values.delivery, email: values.email, phone: values.phone },
      });
      order.status = cfg.statuses[Math.min(2, cfg.statuses.length - 1)] || order.status;
      order.statusIndex = Math.min(2, cfg.statuses.length - 1);
    }
    addOrder(order);
    saveBookingState(ref, { status: order.status, statusIndex: order.statusIndex, slug, listingId: listing.id });
    setConfirmed(order);
    setError('');
    notify(`${f.verb} — ${ref}`);
  };

  const advanceStatus = () => {
    if (!confirmed) return;
    const st = getBookingState(confirmed.ref);
    const idx = Math.min(((st?.statusIndex ?? confirmed.statusIndex ?? 0) + 1), cfg.statuses.length - 1);
    const status = cfg.statuses[idx];
    saveBookingState(confirmed.ref, { status, statusIndex: idx });
    setConfirmed((c) => c ? { ...c, status, statusIndex: idx } : c);
    setTick((t) => t + 1);
    notify(`Demo status updated: ${status}`);
  };

  const tickets = confirmed?.ref && slug === 'events' ? (confirmed.tickets?.length ? confirmed.tickets : getTicketsByRef(confirmed.ref)) : [];
  const pass = confirmed?.ref && (slug === 'travel' || slug === 'appointments') ? (confirmed.pass || getPassesByRef(confirmed.ref)[0] || null) : null;
  void tick;

  return (
    <>
      <button className="btn btn-or" style={{ flex: 1 }} onClick={openFlow} disabled={!canBook}>
        <Icon name={slug === 'events' ? 'i-ticket' : 'i-cal'} /> {canBook ? cfg.action : 'Not available yet'}
      </button>

      <div className={`modal ${open ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label={cfg.txn}>
        <div className="m-bg" onClick={() => setOpen(false)} />
        <div className="m-card" style={{ maxWidth: 780 }}>
          <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={() => setOpen(false)} aria-label="Close"><Icon name="i-x" /></button>
          {confirmed ? (
            <div>
              <div className="confirm-hero">
                <div className="big-check"><Icon name="i-check" style={{ width: 40, height: 40, color: 'var(--gr)' }} /></div>
                <h2>{confirmed.status || f.verb}</h2>
                <p className="small muted">{cfg.customer} flow · {cfg.business}: {listing.who}. Demo booking (no real payment/inventory hold).</p>
                <div className="ref-pill">{confirmed.ref}</div>
              </div>

              {slug === 'events' ? (
                <div style={{ marginTop: 14 }}>
                  <h4><Icon name="i-ticket" /> Your QR tickets (real, scannable payload)</h4>
                  <p className="small muted">Each ticket has its own QR/code and is valid for <b>one check-in only</b>. Staff can scan with a phone camera (supported browsers) or enter the code manually.</p>
                  <div className="stack" style={{ marginTop: 10 }}>
                    {tickets.map((t) => <QrTicket key={t.token} ticket={t} compact={tickets.length > 1} onCheckIn={() => setCheckInOpen(true)} />)}
                  </div>
                  {checkInOpen ? <EventCheckIn listingId={listing.id} title={`Check in — ${listing.title}`} onDone={() => setTick((n) => n + 1)} /> : (
                    <button type="button" className="btn btn-white btn-sm" style={{ marginTop: 10 }} onClick={() => setCheckInOpen(true)}><Icon name="i-ticket" /> Host/staff check-in demo</button>
                  )}
                </div>
              ) : null}

              {(slug === 'travel' || slug === 'appointments') && pass ? (
                <div style={{ marginTop: 14 }}>
                  <h4><Icon name="i-ticket" /> {slug === 'travel' ? 'Trip pass (QR for departure/check-in)' : 'Appointment pass (QR for arrival/check-in)'}</h4>
                  <p className="small muted">
                    {slug === 'travel'
                      ? 'Present this pass/QR at departure or pickup for manifest check-in. Staff can validate the code in demo check-in flow.'
                      : 'Present this pass/QR at reception/provider check-in. Staff can validate arrival/slot in demo check-in flow.'}
                  </p>
                  <div className="stack" style={{ marginTop: 10 }}>
                    <QrTicket ticket={pass} label={slug === 'travel' ? 'Trip Pass' : 'Appointment Pass'} onCheckIn={() => setCheckInOpen(true)} />
                  </div>
                  {checkInOpen ? <EventCheckIn listingId={listing.id} title={`Check in — ${listing.title}`} onDone={() => setTick((n) => n + 1)} /> : (
                    <button type="button" className="btn btn-white btn-sm" style={{ marginTop: 10 }} onClick={() => setCheckInOpen(true)}><Icon name="i-ticket" /> Host/staff check-in demo</button>
                  )}
                </div>
              ) : null}

              <div className="ticket-stub" style={{ textAlign: 'left', marginTop: 16 }}>
                <div className="sum-row"><span>Listing</span><b>{listing.title}</b></div>
                <div className="sum-row"><span>{cfg.business}</span><b>{listing.who}</b></div>
                <div className="sum-row"><span>{cfg.txn} total</span><b>{fmt(confirmed.total)}</b></div>
                <div className="sum-row"><span>Due now (demo)</span><b>{confirmed.dueNow ? fmt(confirmed.dueNow) : 'No charge now'}</b></div>
                {(cfg.confirmationFacts(confirmed) || []).filter((x) => x[1]).map(([k, v]) => <div className="sum-row" key={k}><span>{k}</span><b>{String(v)}</b></div>)}
              </div>

              <div style={{ textAlign: 'left', marginTop: 16 }}>
                <div className="spread" style={{ marginBottom: 8 }}><h4 style={{ margin: 0 }}><Icon name="i-clock" /> Buyer testing flow</h4><button type="button" className="btn btn-white btn-sm" onClick={advanceStatus}>Simulate next step</button></div>
                <FlowStepper flowKey={flowKey} current={Math.min(2 + (confirmed.statusIndex || 0), 6)} />
                <div className="stack" style={{ marginTop: 10 }}>
                  {cfg.statuses.map((s, i) => (
                    <div key={s} className="spread" style={{ fontSize: 12.5, borderBottom: '1px dashed var(--line)', paddingBottom: 6, opacity: i <= (confirmed.statusIndex || 0) ? 1 : 0.55 }}>
                      <span>{s}</span><span className={`status-pill ${i < (confirmed.statusIndex || 0) ? 'done' : i === (confirmed.statusIndex || 0) ? 'live' : ''}`}>{i < (confirmed.statusIndex || 0) ? 'Done' : i === (confirmed.statusIndex || 0) ? 'Current' : 'Pending'}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="escrow-note" style={{ textAlign: 'left', marginTop: 14 }}><Icon name="i-shield" /><span><b>Terms/payment (demo):</b> {cfg.paymentTiming}</span></div>
              <DemoDisclosure compact />
              <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                <button className="btn btn-white" onClick={() => setOpen(false)} style={{ flex: 1 }}>Keep browsing</button>
                <Link className="btn btn-or" href={`/track?ref=${confirmed.ref}`} style={{ flex: 1 }}><Icon name="i-ticket" /> Track {cfg.txn.toLowerCase()}</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <span className="eyebrow">{bookingType?.name} · {cfg.txn}</span>
              <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 24, margin: '6px 0 4px' }}>{cfg.action}</h3>
              <p className="small muted" style={{ marginBottom: 6 }}><b>What you reserve:</b> {cfg.whatYouReserve} <b>Counted as:</b> {cfg.inventory}.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cfg.hero} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 12, margin: '8px 0 12px', border: '1px solid var(--line)' }} loading="lazy" />

              {cfg.sections.map((section) => (
                <div key={section.title} style={{ marginTop: 14 }}>
                  <h4 style={{ fontSize: 14, marginBottom: 6 }}>{section.title}</h4>
                  {section.hint ? <p className="tiny muted" style={{ marginBottom: 8 }}>{section.hint}</p> : null}
                  <div className="form-grid">
                    {section.fields.map((field) => (
                      <div className={`field${field.type === 'textarea' || field.full ? ' full' : ''}`} key={field.key}>
                        <label>{field.label}{field.required ? ' *' : ''}</label>
                        <Field field={field} value={values[field.key]} onChange={set} listing={listing} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {cfg.extras?.length ? (
                <div style={{ marginTop: 14 }}>
                  <h4 style={{ fontSize: 14, marginBottom: 8 }}>Extras (optional)</h4>
                  <div className="fx-checks">
                    {cfg.extras.map((ex) => (
                      <button type="button" key={ex.key} className={`chip${extras[ex.key] ? ' on' : ''}`} onClick={() => toggleExtra(ex.key)}>
                        {ex.label} · {fmt(ex.price)} <span className="tiny muted">{ex.basis}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="summary-box" style={{ marginTop: 16 }}>
                <div className="sum-row"><span>Base ({listing.per || 'rate'})</span><b>{fmt(listing.pr)}</b></div>
                {slug === 'events' && pricing.tier ? <div className="sum-row"><span>Ticket tier</span><b>{pricing.tier.label}</b></div> : null}
                <div className="sum-row"><span>Units ({cfg.summaryUnit})</span><b>{pricing.units}</b></div>
                {pricing.extraTotal ? <div className="sum-row"><span>Extras (demo)</span><b>{fmt(pricing.extraTotal)}</b></div> : null}
                <div className="sum-total">
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Estimated total</span><span>{fmt(pricing.total)}</span></span>
                  <span style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}><span>Due now (demo)</span><span>{pricing.dueNow ? fmt(pricing.dueNow) : slug === 'appointments' ? 'KES 0 — pay at visit' : 'KES 0'}</span></span>
                  <div className="tiny muted" style={{ fontWeight: 600, marginTop: 4 }}>{cfg.paymentTiming}</div>
                </div>
              </div>

              <div className="panel" style={{ marginTop: 14, padding: 14 }}>
                <h4 style={{ fontSize: 13, marginBottom: 8 }}><Icon name="i-file" /> {cfg.termsTitle}</h4>
                <div className="stack" style={{ gap: 6 }}>
                  {cfg.terms.map((t) => <div className="check-line tiny" key={t}><Icon name="i-check" /><span>{t}</span></div>)}
                </div>
                <label className="terms-check" style={{ marginTop: 10 }}>
                  <input type="checkbox" checked={!!values.terms} onChange={(e) => set('terms', e.target.checked)} />
                  <span>I accept these {bookingType?.name} terms/policies (demo) and understand this is a prototype — no real payment, ticket stock hold, or booking confirmation is created by a backend.</span>
                </label>
              </div>

              {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}
              <DemoDisclosure compact />
              <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <button className="btn btn-white" type="button" onClick={() => setOpen(false)} style={{ flex: 1 }}>Cancel</button>
                <button className="btn btn-or" type="submit" style={{ flex: 1.5 }}><Icon name={slug === 'events' ? 'i-ticket' : 'i-check'} /> {cfg.submit}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
