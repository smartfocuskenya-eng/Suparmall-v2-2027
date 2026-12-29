'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Icon from './Icon';
import FlowStepper from './FlowStepper';
import DemoDisclosure from './DemoDisclosure';
import QrTicket from './bookings/QrTicket';
import EventCheckIn from './bookings/EventCheckIn';
import { useApp } from './AppProviders';
import { FLOWS } from '@/lib/flows';
import { SEED_ORDERS, displayOrder } from '@/lib/live-orders';
import { SEED_VIEWINGS } from '@/lib/property';
import { BOOKING_FLOW_CONFIG } from '@/lib/booking-flow-config';
import { getTicketsByRef, getBookingState } from '@/lib/booking-demo';
import { fmt } from '@/lib/format';
import { hireToOrder } from '@/lib/services';
import HirePanel from './services/HirePanel';

const EXAMPLES = [
    ['HR-301986', 'Service gig · sign-off & wallet checkout'],
    ['HR-300877', 'Service gig · disputed — checkout frozen'],
    ['RQ-418203', 'Stay · Host confirms dates'],
    ['RQ-418198', 'Venue · 50% deposit holds the date'],
    ['RV-771044', 'Vehicle · security hold'],
    ['TK-902118', 'Event · QR at the gate'],
    ['RQ-418150', 'Travel · seats per departure'],
    ['RQ-418122', 'Appointment · provider confirmation'],
];

const stageFor = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('complete') || s.includes('qr') || s.includes('confirmed') || s.includes('issued') || s.includes('shortlisted')) return 5;
    if (s.includes('schedule') || s.includes('hold') || s.includes('packaging') || s.includes('packing') || s.includes('accepted')) return 4;
    if (s.includes('await') || s.includes('pending') || s.includes('due')) return 3;
    return 3;
};

export default function TrackView() {
    const params = useSearchParams();
    const initial = params.get('ref') || '';
    const { orders, hires, user, notify } = useApp();
    const [q, setQ] = useState(initial);
    const [seen, setSeen] = useState(initial);
    const [checkInOpen, setCheckInOpen] = useState(false);
    const [clientTick, setClientTick] = useState(0);

    const history = useMemo(() => [
        ...hires.map(hireToOrder),
        ...(orders || []),
        ...SEED_ORDERS,
        ...SEED_VIEWINGS,
    ].map(displayOrder), [orders, hires]);

    const order = useMemo(
        () => history.find((o) => o.ref.toLowerCase() === String(seen).trim().toLowerCase()) || null,
        [history, seen],
    );

    const submit = (e) => {
        e.preventDefault();
        if (!q.trim()) return;
        setSeen(q.trim());
        if (!history.some((o) => o.ref.toLowerCase() === q.trim().toLowerCase())) {
            notify('That reference was not found in this browser. Try one of the examples below.');
        }
    };

    const f = order ? FLOWS[order.flow] : null;
    const isHire = !!order && hires.some((h) => h.ref === order.ref);
    const savedState = order?.ref && typeof window !== 'undefined' ? getBookingState(order.ref) : null;
    const cfg = savedState?.slug ? BOOKING_FLOW_CONFIG[savedState.slug] : (order?.bookingType ? Object.values(BOOKING_FLOW_CONFIG).find((c) => c.txn === order.bookingType || c.listingWord === order.bookingType) : null);
    const current = order ? Math.max(stageFor(order.status), (savedState?.statusIndex ?? 0) + 2) : 0;
    const tickets = order?.flow === 'event' && typeof window !== 'undefined' ? getTicketsByRef(order.ref) : [];
    void clientTick;

    useEffect(() => { setCheckInOpen(false); }, [seen]);

    return (
        <div className="wrap page-pad">
            <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Track</span></div>
            <span className="eyebrow">Guest retrieval — no account required</span>
            <h1 className="page-title">Track a booking, order, enquiry or ticket</h1>
            <p className="page-sub">
                Enter the reference sent after a guest transaction. One box — but the timeline you see is written for that exact type. A stay is tracked from
                check-in to check-out, a venue from setup to handover, a vehicle from pickup to return check, a ticket from QR issue to gate scan.
            </p>

            <form className="hdr-search" onSubmit={submit} style={{ maxWidth: 560, marginTop: 18, background: '#fff', border: '1.5px solid var(--line)', borderRadius: 12 }} role="search">
                <Icon name="i-search" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Enter a reference, e.g. RQ-418203 or TK-902118" aria-label="Booking reference" />
                <button className="btn btn-or btn-sm" type="submit">Track</button>
            </form>

            <div className="row-wrap" style={{ marginTop: 10 }}>
                <span className="tiny muted">Try:</span>
                {EXAMPLES.map(([ref, label]) => (
                    <button key={ref} className="chip" onClick={() => { setQ(ref); setSeen(ref); }} title={label}>{ref}</button>
                ))}
            </div>

            {order && f ? (
                <div className="detail-grid" style={{ marginTop: 26 }}>
                    <div className="stack">
                        <div className="panel">
                            <div className="spread">
                                <div>
                                    <span className="eyebrow">{f.txn} · {order.ref}</span>
                                    <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 25, margin: '6px 0 2px' }}>{order.title}</h2>
                                    <p className="small muted">{order.who} · {order.meta}</p>
                                </div>
                                <span className={`status-pill ${current >= 5 ? 'live' : 'pending'}`}>{order.status}</span>
                            </div>

                            <div className="divider" />
                            <FlowStepper flowKey={order.flow} current={isHire ? (order.stageIndex ?? 3) : current} />
                        </div>

                        {!isHire && (
                            <div className="panel">
                                <h4><Icon name="i-clock" /> {f.txn} activity — in {f.biz} &amp; {f.cust} words</h4>
                                <div className="stack">
                                    {f.steps.map((step, i) => {
                                        const done = i < current;
                                        const active = i === current;
                                        return (
                                            <div key={step} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 10, opacity: done || active ? 1 : 0.55 }}>
                      <span className="small" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <span style={{ width: 22, height: 22, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: done ? 'var(--gr-soft)' : active ? 'var(--or-soft)' : 'var(--alt)', color: done ? 'var(--gr-d)' : active ? 'var(--or-d)' : 'var(--mut)', fontSize: 11, fontWeight: 800 }}>
                          {done ? '✓' : i + 1}
                        </span>
                        <span>
                          <b>{step}</b>
                          <span className="tiny muted" style={{ display: 'block' }}>
                            {i === 0 ? `${f.biz} action` : i === current ? `Next: ${order.next}` : i < current ? `${f.cust} confirmed` : 'Pending'}
                          </span>
                        </span>
                      </span>
                                                <span className={`status-pill ${done ? 'done' : active ? 'pending' : ''}`}>{done ? 'Done' : active ? 'Current' : 'Pending'}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {!isHire && (
                            <div className="panel">
                                <h4><Icon name="i-shield" /> Money rule for this {f.txnWord}</h4>
                                <p className="small" style={{ color: '#3D4E58' }}>{f.escrow}</p>
                                <div className="fact-grid" style={{ marginTop: 12 }}>
                                    <div className="fact"><span>{f.biz}</span><b>{order.who}</b></div>
                                    <div className="fact"><span>{f.cust}</span><b>{order.party}</b></div>
                                    <div className="fact"><span>Value</span><b>{order.total ? fmt(order.total) : 'No payment yet'}</b></div>
                                    {order.dueNow > 0 && order.dueNow !== order.total ? (
                                        <div className="fact"><span>Due now</span><b>{fmt(order.dueNow)}</b></div>
                                    ) : null}
                                    <div className="fact"><span>Rule</span><b>{f.pay}</b></div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="stack">
                        {isHire ? (
                            <HirePanel hireRef={order.ref} readOnly />
                        ) : (
                            <div className="panel">
                                <h4><Icon name="i-ticket" /> At a glance</h4>
                                <div className="ticket-stub">
                                    <div className="sum-row"><span>Reference</span><b>{order.ref}</b></div>
                                    <div className="sum-row"><span>Status</span><b>{order.status}</b></div>
                                    <div className="sum-row"><span>Next step</span><b>{order.next}</b></div>
                                    <div className="sum-row"><span>Last update</span><b>{order.when}</b></div>
                                </div>

                                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                                    <button className="btn btn-white btn-sm" onClick={() => notify(`Message sent to ${order.who} (demo)`)}><Icon name="i-msg" /> Message {f.biz.toLowerCase()}</button>
                                    <button className="btn btn-white btn-sm" onClick={() => notify('Dispute opened — escrow is frozen until a decision.')}><Icon name="i-shield" /> Raise a dispute</button>
                                </div>
                                {!user && (
                                    <div className="notice" style={{ marginTop: 14 }}>
                                        <Icon name="i-user" />
                                        <span>You are tracking as a guest. <Link className="linkish" href="/signin">Sign in</Link> to see every order in one place.</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {order.flow === 'event' && (
                            <div className="panel">
                                <h4><Icon name="i-ticket" /> QR tickets & check-in</h4>
                                {tickets.length ? (
                                    <div className="stack" style={{ marginTop: 10 }}>
                                        {tickets.map((t) => <QrTicket key={t.token} ticket={t} compact={tickets.length > 1} onCheckIn={() => setCheckInOpen(true)} />)}
                                    </div>
                                ) : (
                                    <div className="notice" style={{ marginTop: 10 }}><Icon name="i-shield" /><span>No stored QR tickets found in this browser for {order.ref}. Complete an event booking in this demo to generate real, one-time scannable QR tickets.</span></div>
                                )}
                                <p className="tiny muted" style={{ marginTop: 10 }}>Gate rule: each QR/ticket code is accepted once. Reused scans are rejected with a clear status.</p>
                                {checkInOpen ? (
                                    <EventCheckIn listingId={order.listingId || ''} title={`Staff check-in · ${order.title}`} onDone={() => setClientTick((n) => n + 1)} />
                                ) : (
                                    <button type="button" className="btn btn-white btn-sm" style={{ marginTop: 10 }} onClick={() => setCheckInOpen(true)}><Icon name="i-ticket" /> Open staff/host check-in (camera or code)</button>
                                )}
                            </div>
                        )}

                        <div className="notice">
                            <Icon name="i-bolt" />
                            <span>Tracking is not generic. The steps, the counterparty and the completion event above are generated from the listing type — {f.txn}, not a universal “order”.</span>
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ marginTop: 24 }}>
                    <div className="empty-state">
                        {seen ? `No ${seen} in this browser.` : 'Enter a reference above, or pick one of the examples.'}
                    </div>
                    <div className="panel" style={{ marginTop: 16 }}>
                        <h4><Icon name="i-clock" /> Recent activity in this browser</h4>
                        {history.slice(0, 6).length ? (
                            <div className="stack">
                                {history.slice(0, 6).map((o) => (
                                    <button key={o.ref} className="spread" onClick={() => { setQ(o.ref); setSeen(o.ref); }} style={{ border: '1px solid var(--line)', borderRadius: 11, padding: '10px 12px', background: '#fff', textAlign: 'left', width: '100%' }}>
                                        <span className="small"><b>{o.ref}</b> · {o.title}</span>
                                        <span className="status-pill pending">{FLOWS[o.flow]?.txn}</span>
                                    </button>
                                ))}
                            </div>
                        ) : <p className="small muted">Nothing yet — your next booking will appear here.</p>}
                    </div>
                </div>
            )}
            <DemoDisclosure />
        </div>
    );
}