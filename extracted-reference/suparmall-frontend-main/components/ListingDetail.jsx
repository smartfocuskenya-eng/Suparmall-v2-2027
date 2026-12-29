'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import FlowStepper from './FlowStepper';
import DemoDisclosure from './DemoDisclosure';
import { useApp } from './AppProviders';
import { FLOWS, flowOf } from '@/lib/flows';
import { fmt, makeRef } from '@/lib/format';
import { MARKETS } from '@/lib/markets';
import { listingState } from '@/lib/listings';
import { bookingTypeForListing } from '@/lib/booking-types';
import { BOOKING_FLOW_CONFIG } from '@/lib/booking-flow-config';
import BookingExperience from './bookings/BookingExperience';
import AvailabilityCalendar from './property/AvailabilityCalendar';
import QrTicket from './bookings/QrTicket';
import { issueEventTickets, issueBookingPass } from '@/lib/booking-demo';
import { REVIEW_POOL } from '@/lib/reviews';
import { fmtDay } from '@/lib/property';
import { typeOfListing, freshMilestones } from '@/lib/services';

const SLOTS = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];
const LAYOUTS = ['Theatre', 'Banquet', 'Classroom', 'Boardroom', 'Standing'];
const TICKETS = [
  { id: 'general', label: 'General Admission', mult: 1 },
  { id: 'vip', label: 'VIP', mult: 1.8 },
  { id: 'group', label: 'Group of 4', mult: 3.6 },
];

const iso = (offsetDays) => {
  // Local date, not toISOString() — Nairobi is UTC+3 and a UTC slice drifts a day.
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};

const nightsBetween = (a, b) => {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.max(1, Math.round(ms / 86400000));
};

function defaultsFor(flowKey) {
  // Keep SSR/client first render deterministic to avoid hydration mismatches.
  // Date-relative defaults are applied when the booking form is opened.
  return {
    fullName: '',
    email: '',
    phone: '',
    checkIn: '',
    checkOut: '',
    guests: '2',
    rooms: '1',
    eventDate: '',
    startTime: '10:00',
    endTime: '16:00',
    attendance: '150',
    layout: 'Banquet',
    pickupDate: '',
    pickupTime: '09:00',
    returnDate: '',
    pickupLocation: 'Nairobi CBD',
    driver: 'Chauffeur included',
    ticketType: 'general',
    qty: '2',
    departure: '',
    participants: '2',
    pickupPoint: 'Nairobi CBD',
    appointmentDate: '',
    slot: '10:30',
    staff: '',
    preferredDate: '',
    budget: '',
    jobScope: '',
    viewingDate: '',
    viewingTime: '10:30',
    note: '',
    cvUrl: '',
    address: 'Nairobi',
  };
}

function datedDefaults() {
  return {
    checkIn: iso(7),
    checkOut: iso(9),
    eventDate: iso(21),
    pickupDate: iso(5),
    returnDate: iso(7),
    departure: iso(14),
    appointmentDate: iso(3),
    preferredDate: iso(4),
    viewingDate: iso(3),
  };
}

/* Which form fields belong to which flow — meta carries only its own flow's
   fields, so confirmations and tracking pages never show another flow's rows. */
const FLOW_META = {
  stay: ['checkIn', 'checkOut', 'guests', 'rooms'],
  venue: ['eventDate', 'startTime', 'endTime', 'attendance', 'layout'],
  vehicle: ['pickupDate', 'pickupTime', 'returnDate', 'pickupLocation', 'driver'],
  travel: ['departure', 'participants', 'pickupPoint'],
  health: ['appointmentDate', 'slot', 'staff'],
  serv: ['preferredDate', 'budget', 'jobScope'],
  estate: ['viewingDate', 'viewingTime', 'note'],
  jobs: ['jobScope', 'cvUrl'],
  classifieds: ['note'],
  shop: ['address'],
  event: ['ticketType', 'qty'],
};

function depositRate(flowKey) {
  if (flowKey === 'event' || flowKey === 'shop') return 1;
  if (flowKey === 'health' || flowKey === 'estate' || flowKey === 'jobs' || flowKey === 'classifieds') return 0;
  if (flowKey === 'serv') return 0; /* hire now · wallet checkout only at sign-off */
  return 0.5;
}

export default function ListingDetail({ listing }) {
  const flowKey = flowOf(listing);
  const f = FLOWS[flowKey];
  const market = MARKETS[listing.m];
  const bookingType = bookingTypeForListing(listing);
  const { user, addToCart, addOrder, addHire, notify, orders, viewStages } = useApp();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [values, setValues] = useState(() => defaultsFor(flowKey));
  const [error, setError] = useState('');
  const [terms, setTerms] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [ratingPhone, setRatingPhone] = useState('');
  const [ratingCode, setRatingCode] = useState('');
  const [ratingStar, setRatingStar] = useState('5');
  const [ratingText, setRatingText] = useState('');
  const [guestReviews, setGuestReviews] = useState([]);
  const [ratingDone, setRatingDone] = useState(false);
  const state = listingState(listing);
  const t = bookingType;
  const isBooking = listing.m === 'book' && !!bookingType && !!BOOKING_FLOW_CONFIG[bookingType.slug];

  const reviews = useMemo(() => {
    const seeded = [REVIEW_POOL[5], REVIEW_POOL[0], REVIEW_POOL[2], REVIEW_POOL[3]].map((r) => ({
      ...r,
      txt: r.txt
          .replace('{WHO}', listing.who)
          .replace('{LOC}', listing.loc)
          .replace('{DONE}', listing.done)
          .replace('{ONT}', listing.ontime),
    }));
    return [...guestReviews, ...seeded];
  }, [listing, guestReviews]);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const units = useMemo(() => {
    if (flowKey === 'stay') return nightsBetween(values.checkIn, values.checkOut);
    if (flowKey === 'vehicle') return nightsBetween(values.pickupDate, values.returnDate);
    if (flowKey === 'event') {
      const t = TICKETS.find((x) => x.id === values.ticketType) || TICKETS[0];
      return Math.max(1, Number(values.qty || 1)) * t.mult;
    }
    if (flowKey === 'travel') return Math.max(1, Number(values.participants || 1));
    if (flowKey === 'shop') return 1;
    return 1;
  }, [flowKey, values]);

  const total = Math.round(listing.pr * units);
  const dueNow = Math.round(total * depositRate(flowKey));
  const payable = depositRate(flowKey) > 0;
  const actionBarNote =
      flowKey === 'classifieds' ? 'pay the Advertiser directly after inspection'
          : flowKey === 'estate' ? 'viewings/enquiries · no payment at this stage'
              : flowKey === 'health' ? 'pay at the visit · nothing charged before confirmation'
                  : flowKey === 'jobs' ? 'proposal/milestone terms · demo'
                      : flowKey === 'serv' ? 'hire now · pay from wallet only at sign-off'
                          : payable ? 'payment/escrow flow · simulated in demo'
                              : `${f.txn} · demo flow`;

  const openChat = (intent) => {
    const params = new URLSearchParams({ to: listing.who, listing: listing.id });
    if (intent) params.set('intent', intent);
    router.push(`/messages?${params.toString()}`);
  };

  const startBooking = () => {
    if (listing.st !== 'live') {
      notify('This listing is not live yet — it cannot be booked.');
      return;
    }
    if (isBooking) return; // handled by BookingExperience
    if (flowKey === 'shop') {
      addToCart(listing, 1);
      notify(`${listing.title.slice(0, 40)}… added to cart — ${fmt(listing.pr)}`);
      return;
    }
    setValues((v) => ({
      ...defaultsFor(flowKey),
      ...datedDefaults(),
      /* typed values survive a re-open; empty carried fields (dates start '')
         fall back to the fresh defaults instead of clobbering them */
      ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '')),
      fullName: user?.name?.replace(/^(Buyer|Provider|Staff|Super Admin|Marketplace Review) — /, '') || v.fullName,
      email: user?.email || v.email,
      staff: v.staff || (flowKey === 'health' ? 'Any available practitioner' : ''),
    }));
    setConfirmed(null);
    setError('');
    setTerms(false);
    setOpen(true);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!values.fullName.trim()) return setError('Enter the name for this booking.');
    if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return setError('Enter a valid email address for the confirmation.');
    if (!values.phone.trim()) return setError('Enter a phone number for the provider to reach you.');
    if (flowKey === 'estate' && !values.viewingDate) return setError('Pick a viewing date on the Agent diary above.');
    if (flowKey === 'estate' && values.viewingConflict) {
      return setError('That window is already booked — keep it (view alongside another client) or pick a free time on the calendar.');
    }
    if (payable && !terms) return setError('Tick the box to accept the Terms of Service and Privacy Policy before continuing.');
    if (flowKey === 'serv' && values.jobScope.trim().length < 10) return setError('Describe the job briefly so the Professional can quote accurately.');
    if (flowKey === 'stay' && new Date(values.checkOut) <= new Date(values.checkIn)) return setError('Check-out must be after check-in.');
    if (flowKey === 'vehicle' && new Date(values.returnDate) < new Date(values.pickupDate)) return setError('Return date cannot be before pickup.');

    const ref = makeRef(flowKey === 'event' ? 'TK' : flowKey === 'shop' ? 'SO' : 'RQ');
    const keys = FLOW_META[flowKey];
    const meta = {
      ...(keys
          ? Object.fromEntries(keys.map((k) => [k, values[k]]).filter(([, v]) => v !== '' && v !== undefined && v !== null))
          : values),
      units,
    };
    const order = {
      ref,
      listingId: listing.id,
      title: listing.title,
      who: listing.who,
      flow: flowKey,
      bookingType: bookingType?.name || market?.name || 'Listing',
      total,
      dueNow,
      status: flowKey === 'event' ? 'Tickets issued' : flowKey === 'health' ? 'Awaiting clinic confirmation' : f.verb,
      meta,
      guest: !user,
      name: values.fullName.trim(),
      email: values.email,
      phone: values.phone,
    };
    // Issue the same real, scannable QR credentials the embedded booking
    // experience issues, so the quick modal path is not a lesser flow.
    if (flowKey === 'event') {
      order.tickets = issueEventTickets({
        orderRef: ref, listing, qty: Math.max(1, Number(values.qty || 1)),
        attendeeName: values.fullName, ticketType: TICKETS.find((x) => x.id === values.ticketType)?.label || 'General',
      });
    } else if (flowKey === 'travel') {
      order.pass = issueBookingPass({
        ref, listing, bookingType: 'travel', holder: values.fullName, kind: 'TRIP',
        meta: { departure: values.departure, participants: values.participants, pickupPoint: values.pickupPoint, email: values.email, phone: values.phone },
      });
    } else if (flowKey === 'health') {
      order.pass = issueBookingPass({
        ref, listing, bookingType: 'appointments', holder: values.fullName, kind: 'APPT',
        meta: { appointmentDate: values.appointmentDate, slot: values.slot, staff: values.staff, email: values.email, phone: values.phone },
      });
    }
    addOrder(order);
    /* A service hire is not an order — it becomes a tracked gig with
       milestones, a quote and a wallet checkout at sign-off. */
    if (flowKey === 'serv') {
      const typeKey = typeOfListing(listing);
      addHire({
        ref,
        listingId: listing.id,
        type: typeKey,
        title: listing.title,
        who: listing.who,
        client: order.name,
        party: `${f.cust} — ${order.name}`,
        email: order.email,
        phone: order.phone,
        brief: values.jobScope,
        budget: values.budget ? `Around KES ${Number(values.budget).toLocaleString('en-KE')}` : '',
        preferredStart: values.preferredDate,
        quote: null,
        milestones: freshMilestones(typeKey),
        log: [{ ts: new Date().toISOString(), by: 'client', text: `Hire request sent from the listing page — awaiting ${listing.who}'s quote. No money moves yet.` }],
      });
    }
    setConfirmed(order);
    setError('');
    notify(`${f.verb} — ${ref}`);
  };

  const close = () => {
    setOpen(false);
    setConfirmed(null);
    setError('');
  };

  const primaryLabel = flowKey === 'shop' ? `Add to cart · ${fmt(listing.pr)}` : f.cta[0];

  return (
      <>
        <div className="wrap" style={{ paddingTop: 26, paddingBottom: 40 }}>
          <Link className="back-link" href={bookingType ? `/bookings/${bookingType.slug}` : market?.href || '/'}>
            <Icon name="i-arrow" style={{ transform: 'rotate(180deg)' }} />
            <span>Back to {bookingType ? `Bookings · ${bookingType.name}` : market?.name}</span>
          </Link>

          <div className="detail-grid">
            <div>
              <div className="l-gallery">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={listing.img} alt={listing.title} />
                <span className="badge b-or">{bookingType ? `Bookings · ${bookingType.name}` : market?.name} · {listing.cat}</span>
              </div>

              <div className="card" style={{ marginTop: 20 }}>
                <h4><Icon name="i-file" /> About this listing</h4>
                <p style={{ fontSize: 14, color: '#3D4E58' }}>{listing.desc}</p>
                <div className="l-chips">
                  {listing.chips.map((c) => (
                      <span className="chip" key={c} style={{ cursor: 'default', padding: '6px 12px', fontSize: 12 }}>{c}</span>
                  ))}
                </div>

                <div className="divider" />
                <div className="fact-grid">
                  <div className="fact"><span>Payment</span><b>Prototype — simulated</b></div>
                  <div className="fact"><span>Market</span><b>{market?.name}</b></div>
                  <div className="fact"><span>Supply side</span><b>{f.biz}</b></div>
                  <div className="fact"><span>You are the</span><b>{f.cust}</b></div>
                  <div className="fact"><span>Action</span><b>{f.txn}</b></div>
                  {bookingType ? <div className="fact"><span>Counted as</span><b>{bookingType.inventory}</b></div> : null}
                </div>

                {t ? (
                    <>
                      <div className="divider" />
                      <h4 style={{ marginBottom: 10 }}><Icon name="i-check" /> What you see before you book</h4>
                      <div className="type-words" style={{ marginBottom: 12 }}>
                        {t.words.map((w) => <span key={w}>{w}</span>)}
                      </div>
                      <div className="stack">
                        {t.facts.map((x) => <div className="check-line" key={x}><Icon name="i-check" /><span>{x}</span></div>)}
                      </div>
                    </>
                ) : null}

                {flowKey === 'event' ? (
                    <>
                      <div className="divider" />
                      <h4 style={{ marginBottom: 10 }}><Icon name="i-ticket" /> Available tickets</h4>
                      <div className="table-scroll">
                        <table className="tbl">
                          <thead><tr><th>Ticket</th><th>Price</th><th>Availability</th></tr></thead>
                          <tbody>
                          {TICKETS.map((ticket) => (
                              <tr key={ticket.id}>
                                <td>{ticket.label}</td>
                                <td>{fmt(Math.round(listing.pr * ticket.mult))}</td>
                                <td><span className="status-pill live">Available</span></td>
                              </tr>
                          ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="tiny muted" style={{ marginTop: 8 }}>Ticket prices and availability illustrate the listing. Stock is held when you proceed; a second scan at the gate is refused.</p>
                    </>
                ) : null}
              </div>

              <div className="card" style={{ marginTop: 20 }}>
                <h4><Icon name="i-star" /> Reviews &amp; recommendations</h4>
                <div className="review-list">
                  {reviews.map((r) => (
                      <div className="rev" key={r.n}>
                        <div className="rev-h">
                          <div className="rev-ava">{r.n[0]}</div>
                          <div>
                            <b>{r.n}</b>
                            <div style={{ marginTop: 3, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                              {r.g ? <span className="guest-tag">Guest · no account</span> : null}
                              {r.rec ? <span className="rec-tag">Recommended {listing.who}</span> : null}
                            </div>
                          </div>
                          <span className="rate"><Icon name="i-star" />{r.r}.0</span>
                        </div>
                        <p>{r.txt}</p>
                      </div>
                  ))}
                </div>
                <div className="rating-box" style={{ marginTop: 14 }}>
                  <div className="spread">
                    <div>
                      <b style={{ fontSize: 13 }}>Rate as a guest — account-free, phone-verified</b>
                      <p className="tiny muted" style={{ marginTop: 2 }}>
                        No Suparmall account is created. In production a 4-digit OTP is sent to the phone number before the rating is published.
                        This demo sends no SMS — use code 1234.
                      </p>
                    </div>
                    <button className="btn btn-white btn-sm" onClick={() => setRatingOpen((v) => !v)} type="button">
                      {ratingOpen ? 'Close' : 'Rate as a guest'}
                    </button>
                  </div>
                  {ratingDone ? (
                      <div className="notice green" style={{ marginTop: 10 }}><Icon name="i-check" /><span>Rating received — thank you. This demo did not create an account.</span></div>
                  ) : ratingOpen ? (
                      <div className="form-grid" style={{ marginTop: 10 }}>
                        <div className="field"><label>Phone number</label><input value={ratingPhone} onChange={(e) => setRatingPhone(e.target.value)} placeholder="07XX XXX XXX" /></div>
                        <div className="field"><label>OTP</label><input value={ratingCode} onChange={(e) => setRatingCode(e.target.value)} placeholder="1234" maxLength={4} /></div>
                        <div className="field"><label>Stars</label><select value={ratingStar} onChange={(e) => setRatingStar(e.target.value)}>{[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} star{s === 1 ? '' : 's'}</option>)}</select></div>
                        <div className="field full"><label>Your review (optional)</label><textarea rows={2} value={ratingText} onChange={(e) => setRatingText(e.target.value)} placeholder="What went well, or what should improve?" /></div>
                        <div className="field" style={{ justifyContent: 'flex-end' }}>
                          <button
                              type="button"
                              className="btn btn-or btn-sm"
                              onClick={() => {
                                if (!/^0[17]\d{8}$/.test(ratingPhone.replace(/\s/g, ''))) return notify('Enter the mobile number the OTP would be sent to, e.g. 0712 345 678.');
                                if (ratingCode !== '1234') return notify('Demo OTP is 1234 — no real SMS is sent.');
                                setGuestReviews((v) => [{
                                  n: `Guest · ${ratingPhone.replace(/\s/g, '').slice(-4)}`,
                                  g: true,
                                  rec: Number(ratingStar) >= 4,
                                  r: ratingStar,
                                  txt: ratingText.trim() || 'Star rating only — no written review.',
                                }, ...v]);
                                setRatingDone(true);
                                notify(`Guest rating published — ${ratingStar} stars for ${listing.who}. No account created.`);
                              }}
                          >
                            Verify &amp; publish
                          </button>
                        </div>
                      </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="stack">
              <div className="card">
              <span className={`status-pill ${state.bookable ? 'live' : state.available ? 'pending' : 'review'}`}>
                {state.label}
              </span>
                <div className="state-mini">
                  <span className={state.published ? 'yes' : 'no'}>Published</span>
                  <span className={state.available ? 'yes' : 'no'}>Available</span>
                  <span className={state.bookable ? 'yes' : 'no'}>Bookable</span>
                </div>
                <div className="price-lg" style={{ marginTop: 10 }}>
                  {fmt(listing.pr)} {listing.per ? <small style={{ fontFamily: 'Inter', fontSize: 12, color: 'var(--mut)' }}>{listing.per}</small> : null}
                </div>
                <h1 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 29, lineHeight: 1.12, margin: '8px 0 10px' }}>{listing.title}</h1>
                <div className="l-chips">
                  {listing.chips.map((c) => (
                      <span className="chip" key={c} style={{ cursor: 'default', padding: '5px 10px', fontSize: 11.5 }}>{c}</span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: 'var(--mut)', fontSize: 12.5 }}>
                  <span className="row-wrap" style={{ gap: 5 }}><Icon name="i-pin" style={{ width: 14, height: 14 }} />{listing.loc}</span>
                  <span className="row-wrap" style={{ gap: 5 }}><Icon name="i-clock" style={{ width: 14, height: 14 }} />{f.biz}: {listing.who}</span>
                  <span className="row-wrap" style={{ gap: 5 }}><Icon name="i-star" style={{ width: 14, height: 14, color: '#F59E0B' }} />{listing.rating} ({Math.max(8, Math.round(listing.done * 0.6))} reviews)</span>
                </div>

                <div className="divider" />

                <h4 style={{ marginBottom: 14 }}>
                  <Icon name="i-clock" /> How this {f.txnWord} flows
                </h4>
                <p className="tiny muted" style={{ marginBottom: 12 }}>
                  {f.biz} words, not a generic flow. {f.cust} is the customer.
                </p>
                <FlowStepper flowKey={flowKey} current={listing.st === 'live' ? 3 : 1} />

                <div className="escrow-note" style={{ marginTop: 14 }}>
                  <Icon name="i-shield" />
                  <span><b>Money rule for this {f.txnWord}:</b> {f.escrow}</span>
                </div>
                <DemoDisclosure compact />

                <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                  {isBooking ? (
                      <div className="notice" style={{ flex: 1 }}><Icon name="i-cal" /><span>Use the <b>{bookingType?.name} booking form</b> (sticky bar below) — each type has its own fields, terms and demo confirmation flow.</span></div>
                  ) : (
                      <button className="btn btn-or" style={{ flex: 1 }} onClick={startBooking} disabled={listing.st !== 'live'}>
                        <Icon name={f.cta[1]} /> {listing.st === 'live' ? primaryLabel : 'Not bookable yet'}
                      </button>
                  )}
                  {flowKey === 'shop' ? (
                      <button className="btn btn-dark" onClick={() => { addToCart(listing, 1); router.push('/checkout'); }}>
                        Buy now
                      </button>
                  ) : (
                      <button className="btn btn-white" onClick={() => openChat('question')}>Ask a question</button>
                  )}
                </div>
              </div>

              <div className="card prov-card">
                <div className="pv-top">
                  <div className="pv-ava-b">{listing.who[0]}</div>
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 15 }}>{listing.who}</b>
                    <div style={{ fontSize: 12, color: 'var(--mut)', marginTop: 2 }}>
                      {f.biz} in {market?.name} · <span className="badge b-gr" style={{ marginLeft: 3 }}>KYC verified</span>
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--mut)' }}>
                  Consistency you can verify: this {f.biz.toLowerCase()} earns their rating by completing {f.txnWord}s on Suparmall — every completion, on-time record and review is public.
                </p>
                <div className="consist">
                  <div><b>{listing.rating}</b><span>Rating</span></div>
                  <div><b>{listing.done}</b><span>Completed</span></div>
                  <div><b>{listing.ontime}%</b><span>On-time</span></div>
                </div>
                <div style={{ display: 'flex', gap: 9, marginTop: 14 }}>
                  <button className="btn btn-white btn-sm" style={{ flex: 1 }} onClick={() => router.push(`/messages?to=${encodeURIComponent(listing.who)}&listing=${listing.id}`)}><Icon name="i-msg" /> Message</button>
                  <Link className="btn btn-white btn-sm" style={{ flex: 1 }} href={bookingType ? `/bookings/${bookingType.slug}` : market?.href || '/'}><Icon name="i-eye" /> All listings</Link>
                </div>
              </div>
            </div>
          </div>

          <div style={{ height: 20 }} />
          <div className="actionbar">
            <div className="ab-price">
              <b>{fmt(listing.pr)} {listing.per ? <small style={{ fontSize: 11.5, color: 'var(--mut)' }}>{listing.per}</small> : null}</b>
              <span>{listing.who} · {f.biz} · {actionBarNote}</span>
            </div>
            <div style={{ flex: 1 }} />
            {isBooking ? (
                <div style={{ minWidth: 220 }}><BookingExperience listing={listing} bookingType={bookingType} /></div>
            ) : (
                <button className="btn btn-or btn-lg" onClick={startBooking} disabled={listing.st !== 'live'}>
                  <Icon name={f.cta[1]} /> {listing.st === 'live' ? primaryLabel : 'Not available yet'}
                </button>
            )}
          </div>
        </div>

        <div className={`modal ${open ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label={`${f.txn} form`}>
          <div className="m-bg" onClick={close} />
          <div className="m-card">
            <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={close} aria-label="Close">
              <Icon name="i-x" />
            </button>

            {confirmed ? (
                <Confirmation order={confirmed} listing={listing} flowKey={flowKey} onClose={close} />
            ) : (
                <form onSubmit={submit}>
                  <span className="eyebrow">{f.txn} · {f.biz} words</span>
                  <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 24, margin: '6px 0 4px' }}>{f.cta[0]} — {listing.title}</h3>
                  <p className="small muted" style={{ marginBottom: 14 }}>
                    {f.wait}. No account is required for this guest flow — we only collect what the {f.biz.toLowerCase()} needs to fulfil it.
                  </p>

                  <div className="form-grid">
                    {flowKey === 'stay' && (
                        <>
                          <div className="field"><label>Check-in</label><input type="date" value={values.checkIn} onChange={set('checkIn')} /></div>
                          <div className="field"><label>Check-out</label><input type="date" value={values.checkOut} onChange={set('checkOut')} /></div>
                          <div className="field"><label>Guests</label><input type="number" min="1" value={values.guests} onChange={set('guests')} /></div>
                          <div className="field"><label>Rooms</label><input type="number" min="1" value={values.rooms} onChange={set('rooms')} /></div>
                        </>
                    )}

                    {flowKey === 'venue' && (
                        <>
                          <div className="field"><label>Event date</label><input type="date" value={values.eventDate} onChange={set('eventDate')} /></div>
                          <div className="field"><label>Expected attendance</label><input type="number" min="1" value={values.attendance} onChange={set('attendance')} /></div>
                          <div className="field"><label>Start time</label><input type="time" value={values.startTime} onChange={set('startTime')} /></div>
                          <div className="field"><label>End time</label><input type="time" value={values.endTime} onChange={set('endTime')} /></div>
                          <div className="field full">
                            <label>Seating layout</label>
                            <select value={values.layout} onChange={set('layout')}>{LAYOUTS.map((l) => <option key={l}>{l}</option>)}</select>
                            <span className="hint">Setup and cleanup buffers are blocked automatically around your slot.</span>
                          </div>
                        </>
                    )}

                    {flowKey === 'vehicle' && (
                        <>
                          <div className="field"><label>Pickup date</label><input type="date" value={values.pickupDate} onChange={set('pickupDate')} /></div>
                          <div className="field"><label>Pickup time</label><input type="time" value={values.pickupTime} onChange={set('pickupTime')} /></div>
                          <div className="field"><label>Return date</label><input type="date" value={values.returnDate} onChange={set('returnDate')} /></div>
                          <div className="field"><label>Pickup location</label><input value={values.pickupLocation} onChange={set('pickupLocation')} /></div>
                          <div className="field full">
                            <label>Driver</label>
                            <select value={values.driver} onChange={set('driver')}>
                              <option>Chauffeur included</option>
                              <option>Self-drive</option>
                            </select>
                            <span className="hint">A refundable security hold is recorded on the same escrow as the deposit.</span>
                          </div>
                        </>
                    )}

                    {flowKey === 'event' && (
                        <>
                          <div className="field full">
                            <label>Ticket type</label>
                            <select value={values.ticketType} onChange={set('ticketType')}>
                              {TICKETS.map((t) => <option key={t.id} value={t.id}>{t.label} — {fmt(Math.round(listing.pr * t.mult))}</option>)}
                            </select>
                          </div>
                          <div className="field"><label>Quantity</label><input type="number" min="1" max="10" value={values.qty} onChange={set('qty')} /></div>
                          <div className="field"><label>Attendee name</label><input value={values.fullName} onChange={set('fullName')} placeholder="Name on the ticket" /></div>
                          <div className="field full">
                            <span className="hint">Each ticket gets its own QR identifier. The buyer and the attendee do not have to be the same person.</span>
                          </div>
                        </>
                    )}

                    {flowKey === 'travel' && (
                        <>
                          <div className="field"><label>Departure date</label><input type="date" value={values.departure} onChange={set('departure')} /></div>
                          <div className="field"><label>Travellers</label><input type="number" min="1" value={values.participants} onChange={set('participants')} /></div>
                          <div className="field full"><label>Pickup point</label><input value={values.pickupPoint} onChange={set('pickupPoint')} /></div>
                          <div className="field full"><span className="hint">Seats are inventory — this departure closes the moment the last seat is confirmed.</span></div>
                        </>
                    )}

                    {flowKey === 'health' && (
                        <>
                          <div className="field"><label>Appointment date</label><input type="date" value={values.appointmentDate} onChange={set('appointmentDate')} /></div>
                          <div className="field"><label>Time slot</label><select value={values.slot} onChange={set('slot')}>{SLOTS.map((s) => <option key={s}>{s}</option>)}</select></div>
                          <div className="field full">
                            <label>{listing.fl === 'health' ? 'Practitioner' : 'Staff member'}</label>
                            <select value={values.staff} onChange={set('staff')}>
                              <option>Any available practitioner</option>
                              <option>Dr. Wanjiku — 98% consistency</option>
                              <option>Dr. Otieno — 96% consistency</option>
                            </select>
                          </div>
                          <div className="field full"><span className="hint">Nothing is charged before your visit — payment is captured at the clinic.</span></div>
                        </>
                    )}

                    {flowKey === 'serv' && (
                        <>
                          <div className="field"><label>Preferred start date</label><input type="date" value={values.preferredDate} onChange={set('preferredDate')} /></div>
                          <div className="field"><label>Budget (optional)</label><input type="number" value={values.budget} onChange={set('budget')} placeholder="e.g. 5000" /></div>
                          <div className="field full">
                            <label>Describe the job</label>
                            <textarea rows="3" value={values.jobScope} onChange={set('jobScope')} placeholder="What needs doing, where, and anything the provider should bring or know." />
                          </div>
                          <div className="field full"><span className="hint">Hiring costs nothing now. The provider quotes, you accept, they deliver — you approve &amp; pay from your wallet only at sign-off, or open a dispute instead.</span></div>
                        </>
                    )}

                    {flowKey === 'classifieds' && (
                        <>
                          <div className="field full"><label>Message to the Advertiser</label><textarea rows="3" value={values.note} onChange={set('note')} placeholder="Ask about condition, collection or a viewing." /></div>
                          <div className="field"><label>Your offer (optional)</label><input placeholder="e.g. KES 70,000" /></div>
                          <div className="field"><label>Collection or delivery?</label><select><option>I will collect</option><option>Please arrange delivery</option></select></div>
                          <div className="field full"><span className="hint">Classifieds do not use platform payment. Inspect the item and pay the Advertiser directly.</span></div>
                        </>
                    )}

                    {flowKey === 'estate' && (
                        <>
                          <div className="field full">
                            <label>Viewing date &amp; time — live availability from the Agent's diary</label>
                            <AvailabilityCalendar
                                listing={listing}
                                orders={orders}
                                viewStages={viewStages}
                                value={{ date: values.viewingDate, time: values.viewingTime }}
                                onChange={(patch) => setValues((v) => ({ ...v, ...patch }))}
                                active={open}
                            />
                          </div>
                          <div className="field full"><label>Message to the Agent (optional)</label><textarea rows="2" value={values.note} onChange={set('note')} placeholder="Ask for the full details, service charge, deposit or a different viewing time." /></div>
                          <div className="field full"><span className="hint">Viewings are confirmed by the Agent, not self-booked. Booked windows show as taken — client identities are never shared. No payment is taken at this stage.</span></div>
                        </>
                    )}

                    {flowKey === 'jobs' && (
                        <>
                          <div className="field"><label>Budget or engagement</label><input placeholder="e.g. KES 80,000 project / monthly retainer" /></div>
                          <div className="field"><label>Timeline</label><select><option>Flexible</option><option>Within 2 weeks</option><option>Within a month</option><option>1–3 months</option></select></div>
                          <div className="field full"><label>What do you need done?</label><textarea rows="3" value={values.jobScope} onChange={set('jobScope')} placeholder="Describe the project, deliverables and anything the Professional should know." /></div>
                          <div className="field full"><label>Portfolio or reference link (optional)</label><input value={values.cvUrl} onChange={set('cvUrl')} placeholder="https://" /></div>
                          <div className="field full"><span className="hint">This is a proposal request, not a job application. No fee is charged to send it.</span></div>
                        </>
                    )}

                    {flowKey !== 'event' && (
                        <div className="field full"><label>Full name</label><input value={values.fullName} onChange={set('fullName')} placeholder="Name for the booking" /></div>
                    )}
                    <div className="field"><label>Email</label><input type="email" value={values.email} onChange={set('email')} placeholder="you@example.com" /></div>
                    <div className="field"><label>Phone</label><input value={values.phone} onChange={set('phone')} placeholder="07XX XXX XXX" /></div>
                    {(flowKey === 'shop') && (
                        <div className="field full"><label>Delivery address</label><input value={values.address} onChange={set('address')} /></div>
                    )}
                  </div>

                  <div className="summary-box" style={{ marginTop: 16 }}>
                    <div className="sum-row"><span>{listing.per || 'Base price'}</span><b>{fmt(listing.pr)}</b></div>
                    <div className="sum-row"><span>Units ({flowKey === 'stay' ? 'nights' : flowKey === 'vehicle' ? 'days' : flowKey === 'event' ? 'tickets' : flowKey === 'travel' ? 'travellers' : 'item'})</span><b>{units}</b></div>
                    <div className="sum-total">
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{payable ? 'Due into escrow now' : 'Due now'}</span>
                    <span>{payable ? fmt(dueNow) : flowKey === 'health' ? 'KES 0 — pay at the visit' : 'KES 0 — no payment at this stage'}</span>
                  </span>
                      <div className="tiny muted" style={{ fontWeight: 600, marginTop: 4 }}>Estimated total {fmt(total)} · commission is only charged on money actually collected.</div>
                    </div>
                  </div>

                  {payable && (
                      <label className="terms-check" style={{ marginTop: 12 }}>
                        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                        <span>
                    I accept the <Link href="/terms" target="_blank">Terms of Service</Link> and the <Link href="/privacy" target="_blank">Privacy Policy</Link> —
                    including escrow handling, cancellation rules and how my data is processed under the Kenya Data Protection Act, 2019.
                  </span>
                      </label>
                  )}

                  {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}

                  <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                    <button className="btn btn-white" type="button" onClick={close} style={{ flex: 1 }}>Cancel</button>
                    <button className="btn btn-or" type="submit" style={{ flex: 1.5 }}>
                      <Icon name={flowKey === 'event' ? 'i-ticket' : 'i-check'} /> {payable ? `Continue to M-Pesa · ${fmt(dueNow)}` : f.verb}
                    </button>
                  </div>
                </form>
            )}
          </div>
        </div>
      </>
  );
}

function Confirmation({ order, listing, flowKey, onClose }) {
  const f = FLOWS[flowKey];
  return (
      <div className="confirm-hero">
        <div className="big-check"><Icon name="i-check" style={{ width: 40, height: 40, color: 'var(--gr)' }} /></div>
        <h2>{f.verb}</h2>
        <p className="small muted">{f.wait}.</p>
        <div className="ref-pill">{order.ref}</div>

      {flowKey === 'event' ? (
        <>
          {(order.tickets || []).map((tk) => <QrTicket key={tk.token} ticket={tk} compact={(order.tickets || []).length > 1} />)}
          <p className="tiny muted">Each ticket has its own QR identifier. Scan at the gate — a second scan of the same ticket is refused.</p>
        </>
      ) : null}
      {order.pass ? <QrTicket ticket={order.pass} /> : null}

        <div className="ticket-stub" style={{ textAlign: 'left', marginTop: 16 }}>
          <div className="sum-row"><span>Listing</span><b>{listing.title}</b></div>
          <div className="sum-row"><span>{f.biz}</span><b>{listing.who}</b></div>
          <div className="sum-row"><span>{f.txn} total</span><b>{fmt(order.total)}</b></div>
          <div className="sum-row"><span>Paid now</span><b>{order.dueNow ? fmt(order.dueNow) : flowKey === 'health' ? 'Nothing — pay at the visit' : 'Nothing — no payment at this stage'}</b></div>
          {order.meta?.checkIn ? <div className="sum-row"><span>Dates</span><b>{order.meta.checkIn} → {order.meta.checkOut}</b></div> : null}
          {order.meta?.eventDate ? <div className="sum-row"><span>Event</span><b>{order.meta.eventDate} · {order.meta.startTime}–{order.meta.endTime}</b></div> : null}
          {order.meta?.pickupDate ? <div className="sum-row"><span>Hire</span><b>{order.meta.pickupDate} → {order.meta.returnDate}</b></div> : null}
          {order.meta?.departure ? <div className="sum-row"><span>Departure</span><b>{order.meta.departure} · {order.meta.participants} travellers</b></div> : null}
          {order.meta?.appointmentDate ? <div className="sum-row"><span>Appointment</span><b>{order.meta.appointmentDate} · {order.meta.slot}</b></div> : null}
          {order.meta?.viewingDate ? <div className="sum-row"><span>Viewing</span><b>{fmtDay(order.meta.viewingDate)} · {order.meta.viewingTime}</b></div> : null}
        </div>

        <div style={{ textAlign: 'left', marginTop: 16 }}>
          <FlowStepper flowKey={flowKey} current={flowKey === 'event' ? 4 : 3} />
        </div>

        <div className="escrow-note" style={{ textAlign: 'left' }}>
          <Icon name="i-shield" /><span>{f.escrow}</span>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="btn btn-white" onClick={onClose} style={{ flex: 1 }}>Keep browsing</button>
          <Link className="btn btn-or" href={`/track?ref=${order.ref}`} style={{ flex: 1 }}>
            <Icon name="i-ticket" /> Track this {f.txnWord}
          </Link>
        </div>
        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <Link
              className="small"
              style={{ fontWeight: 700, color: 'var(--or-d)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              href={`/messages?to=${encodeURIComponent(listing.who)}&listing=${listing.id}&ref=${order.ref}&text=${encodeURIComponent(`Hi ${listing.who} — I just sent ${f.txn.toLowerCase()} ${order.ref} for ${listing.title}. Quick question: `)}`}
          >
            <Icon name="i-msg" style={{ width: 15, height: 15 }} /> Message the {f.biz.toLowerCase()} about this {f.txnWord}
          </Link>
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>In production a copy would be sent to {order.email}. No account was created — keep the reference to retrieve this {f.txnWord}.</p>
      </div>
  );
}