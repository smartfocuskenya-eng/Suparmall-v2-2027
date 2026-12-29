'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Icon from './Icon';
import FlowStepper from './FlowStepper';
import { useApp } from './AppProviders';
import { LISTINGS } from '@/lib/listings';
import { FLOWS, flowOf } from '@/lib/flows';
import { MARKETS } from '@/lib/markets';
import { PACKAGES } from '@/lib/packages';
import { WALLET } from '@/lib/wallet';
import { DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import { fmt } from '@/lib/format';
import { SEED_ORDERS, displayOrder } from '@/lib/live-orders';
import PropertyWorkspace from '@/components/property/PropertyWorkspace';
import MessagesView from '@/components/chat/MessagesView';
import ServiceWorkspace from '@/components/services/ServiceWorkspace';
import HirePanel from '@/components/services/HirePanel';
import ProjectsWorkspace from '@/components/projects/ProjectsWorkspace';
import { fmtShort } from '@/lib/format';
import { isResolved, payCalc, nextStepOf, outcomeText } from '@/lib/services';
import { PROJECT_TRADES } from '@/lib/projects';

/* ---------------------------------------------------------------------------
   Seeded operational data. Every row carries its own flow so the tracking
   column, the status chip and the detail drawer speak that type's language.
--------------------------------------------------------------------------- */
const CLIENTS = [
    { id: 'c1', name: 'Amina Wanjiru', company: 'Personal', phone: '0722 118 440', email: 'amina@example.com', segment: 'Repeat buyer', orders: 7, ltv: 68400, last: '2 min ago', channel: 'WhatsApp', note: 'Prefers Saturday check-ins. Always asks for a late checkout.' },
    { id: 'c2', name: 'Brian Otieno', company: 'Otieno Events', phone: '0733 905 221', email: 'brian@otienoevents.co.ke', segment: 'Event planner', orders: 12, ltv: 412000, last: '18 min ago', channel: 'Phone', note: 'Books venues quarterly. Needs setup buffers of at least 3 hours.' },
    { id: 'c3', name: 'Mercy Wambui', company: 'Savannah Tech', phone: '0711 220 908', email: 'mercy@savannah.co.ke', segment: 'Corporate', orders: 4, ltv: 96000, last: '3 hrs ago', channel: 'Email', note: 'Procurement requires an LPO before every booking.' },
    { id: 'c4', name: 'Kevin Njoroge', company: 'Personal', phone: '0700 331 772', email: 'kevin.n@example.com', segment: 'New buyer', orders: 1, ltv: 36000, last: '1 hr ago', channel: 'SMS', note: 'First vehicle hire — security hold questions. Send the condition checklist.' },
    { id: 'c5', name: 'Faith Achieng', company: 'Personal', phone: '0722 441 907', email: 'faith.a@example.com', segment: 'Walk-in', orders: 2, ltv: 3400, last: 'Yesterday', channel: 'WhatsApp', note: 'Walked in from a guest recommendation. Books chair 2 with Sam.' },
    { id: 'c6', name: 'Peter Kamau', company: 'Kamau & Sons', phone: '0733 905 118', email: 'peter@kamausons.co.ke', segment: 'Group travel', orders: 3, ltv: 147000, last: 'Yesterday', channel: 'Phone', note: 'Travels with a group of 6–10. Always needs a written departure confirmation.' },
];

const REVIEW_QUEUE = [
    { id: 'SH-118', title: 'Solar Home Bundle 200W', market: 'Shop', who: 'Rift Gear Outfitters', age: '16 min', risk: 'Low', doc: 'KRA PIN + product photos', flow: 'shop' },
    { id: 'BK-021', title: 'Garden Wedding Venue — Naivasha', market: 'Bookings · Venues', who: 'Lakeview Gardens', age: '42 min', risk: 'Medium', doc: 'Title + public liability cover', flow: 'venue' },
    { id: 'ES-044', title: 'Half-Acre Plot — Ngong', market: 'Property', who: 'Ngong Land Brokers', age: '1 hr', risk: 'High', doc: 'Title search pending', flow: 'estate' },
    { id: 'JB-078', title: 'Barista — Full-time', market: 'Hire Professionals', who: 'Highlands Roastery', age: '2 hrs', risk: 'Low', doc: 'Employer KYC verified', flow: 'jobs' },
    { id: 'ST-012', title: 'Executive Suite — City Skyline', market: 'Bookings · Stays', who: 'Skyline Hospitality Group', age: '2 hrs', risk: 'Low', doc: 'Tourism licence verified', flow: 'stay' },
    { id: 'EV-031', title: 'Coastal Jazz Night — Tickets', market: 'Bookings · Events', who: 'Coast Escapes Ltd', age: '3 hrs', risk: 'Medium', doc: 'Venue permit + ticket tiers', flow: 'event' },
];

const TABS = {
    vendor: [
        ['overview', 'Overview', 'i-home'],
        ['property', 'Property listings', 'i-build'],
        ['viewings', 'Viewings & offers', 'i-eye'],
        ['services', 'Service listings', 'i-tool'],
        ['hires', 'Hires & gigs', 'i-case'],
        ['projects', 'Projects & jobs', 'i-file'],
        ['messages', 'Messages', 'i-msg'],
        ['listings', 'My listings', 'i-box'],
        ['requests', 'Requests & bookings', 'i-ticket'],
        ['clients', 'Clients & CRM', 'i-users'],
        ['wallet', 'Wallet & payouts', 'i-wallet'],
        ['packages', 'Packages', 'i-bolt'],
        ['team', 'Team & permissions', 'i-shield'],
        ['consistency', 'Consistency', 'i-trend'],
    ],
    buyer: [
        ['overview', 'Overview', 'i-home'],
        ['orders', 'Orders & bookings', 'i-ticket'],
        ['hires', 'Hires & gigs', 'i-case'],
        ['escrow', 'Escrow & payments', 'i-shield'],
        ['wallet', 'Wallet', 'i-wallet'],
        ['reviews', 'Reviews', 'i-star'],
        ['guest', 'Guest activity', 'i-user'],
    ],
    staff: [
        ['overview', 'My day', 'i-home'],
        ['tasks', 'Assigned tasks', 'i-check'],
        ['requests', 'Requests (read-only)', 'i-ticket'],
        ['clients', 'Clients (limited)', 'i-users'],
        ['consistency', 'Service record', 'i-trend'],
    ],
    review: [
        ['overview', 'Overview', 'i-home'],
        ['queue', 'Review queue', 'i-doc'],
        ['approved', 'Approved', 'i-check'],
        ['returned', 'Returned', 'i-arrow'],
        ['rejected', 'Rejected', 'i-x'],
        ['disputes', 'Disputes (read-only)', 'i-shield'],
        ['policy', 'Policy & SLAs', 'i-shield'],
    ],
    admin: [
        ['overview', 'Platform overview', 'i-home'],
        ['markets', 'Markets & categories', 'i-globe'],
        ['ledger', 'Commission ledger', 'i-bank'],
        ['disputes', 'Disputes', 'i-shield'],
        ['users', 'Users & roles', 'i-users'],
        ['audit', 'Audit log', 'i-doc'],
    ],
};

const ROLE_META = {
    vendor: { title: 'Provider Hub', sub: 'One account, many abilities — listings, requests, clients, money and team.', accent: 'orange', who: DEMO_ACCOUNTS[2] },
    buyer: { title: 'Buyer account', sub: 'Every order, booking, appointment and application in one place.', accent: 'green', who: DEMO_ACCOUNTS[3] },
    staff: { title: 'Staff workspace', sub: 'Only the tasks the owner assigned to you. No payouts, no pricing.', accent: 'purple', who: DEMO_ACCOUNTS[4] },
    review: { title: 'Marketplace Review', sub: 'Nothing goes live until a reviewer has seen it. Approve, return or reject.', accent: 'purple', who: DEMO_ACCOUNTS[1] },
    admin: { title: 'Super Admin', sub: 'Platform governance, commission ledger, disputes and audit.', accent: 'dark', who: DEMO_ACCOUNTS[0] },
};

const statusClass = (status = '') => {
    const s = status.toLowerCase();
    if (s.includes('qr') || s.includes('complete') || s.includes('confirmed') || s.includes('issued')) return 'live';
    if (s.includes('pending') || s.includes('await') || s.includes('due') || s.includes('held')) return 'pending';
    if (s.includes('reject') || s.includes('failed') || s.includes('overdue')) return 'red';
    if (s.includes('hold') || s.includes('schedule')) return 'prog';
    return 'req';
};

export default function DashboardView({ role }) {
    const { user, orders, signIn, notify, projs, patchProj } = useApp();
    const meta = ROLE_META[role] || ROLE_META.vendor;
    const tabs = TABS[role] || TABS.vendor;
    const [tab, setTab] = useState(tabs[0][0]);
    const [clientNote, setClientNote] = useState({});
    const [tracked, setTracked] = useState(null);
    const [queueState, setQueueState] = useState({});
    const [selectedClient, setSelectedClient] = useState(CLIENTS[0].id);

    const persona = meta.who;
    const signedIn = user?.role === role;
    const allOrders = useMemo(() => {
        const mine = (orders || []).filter((o) => FLOWS[o.flow]);
        return [...mine, ...SEED_ORDERS].map(displayOrder);
    }, [orders]);

    const vendorListings = LISTINGS.filter((l) => l.m === 'shop' || l.m === 'book' || l.m === 'services');

    const activeClient = CLIENTS.find((c) => c.id === selectedClient) || CLIENTS[0];

    const act = (label) => notify(`${label} — demo action recorded in the audit trail.`);

    /* Project & job postings submitted from the Provider Hub join the review
       queue; approving here opens them for bids in Hire Professionals. */
    const reviewQueue = useMemo(() => {
        const rows = (projs || [])
            .filter((p) => p.st === 'review')
            .map((p) => ({
                id: p.ref,
                title: p.title,
                market: `Hire Professionals · ${p.kind === 'project' ? 'Project tender' : 'Job brief'}`,
                who: p.owner,
                age: 'just now',
                risk: PROJECT_TRADES[p.trade]?.risk || 'Medium',
                doc: 'Work brief + proof of availability & integrity',
                flow: 'jobs',
                onApprove: () => patchProj(p.ref, {
                    st: 'open',
                    log: [...(p.log || []), { ts: new Date().toISOString(), by: 'system', text: 'Marketplace Review approved the brief — proof of availability & integrity checked. Open for bids in Hire Professionals.' }],
                    when: 'Just now',
                }),
            }));
        return [...rows, ...REVIEW_QUEUE];
    }, [projs, patchProj]);

    return (
        <div className="wrap page-pad">
            <div className="crumbs">
                <Link href="/">Home</Link><span>›</span>
                <span>{meta.title}</span>
            </div>

            <div className="dash-head">
                <div className={`dash-avatar ${meta.accent}`}>{persona.initials}</div>
                <div style={{ flex: 1, minWidth: 220 }}>
                    <h1 className="page-title" style={{ margin: 0, fontSize: 'clamp(24px,3vw,34px)' }}>{meta.title}</h1>
                    <p className="small muted" style={{ marginTop: 2 }}>{meta.sub}</p>
                </div>
                <div className="row-wrap">
          <span className={`status-pill ${signedIn ? 'live' : 'review'}`}>
            {signedIn ? `Signed in as ${user.name}` : `Previewing as ${persona.email}`}
          </span>
                    {!signedIn && (
                        <button className="btn btn-or btn-sm" onClick={() => { signIn(persona); notify(`Signed in as ${persona.name}`); }}>
                            Sign in as this terminal
                        </button>
                    )}
                    <button className="btn btn-white btn-sm" onClick={() => act('Export CSV')}><Icon name="i-doc" /> Export</button>
                </div>
            </div>

            <div className="dash-shell">
                <aside className="dash-side">
                    {tabs.map(([key, label, icon]) => (
                        <button key={key} className={`dash-tab ${tab === key ? 'on' : ''}`} onClick={() => setTab(key)}>
                            <Icon name={icon} />
                            <span>{label}</span>
                        </button>
                    ))}
                    <div className="notice" style={{ marginTop: 10 }}>
                        <Icon name="i-bolt" />
                        <span>Prototype data only. Every action is simulated and stored in this browser.</span>
                    </div>
                </aside>

                <div className="dash-main">
                    {role === 'vendor' && <VendorTabs tab={tab} orders={allOrders} listings={vendorListings} act={act} clients={CLIENTS} activeClient={activeClient} selectedClient={selectedClient} setSelectedClient={setSelectedClient} clientNote={clientNote} setClientNote={setClientNote} onTrack={setTracked} />}
                    {role === 'buyer' && <BuyerTabs tab={tab} orders={allOrders.slice(0, 8)} act={act} onTrack={setTracked} />}
                    {role === 'staff' && <StaffTabs tab={tab} orders={allOrders.slice(0, 6)} clients={CLIENTS.slice(0, 4)} act={act} onTrack={setTracked} />}
                    {role === 'review' && <ReviewTabs tab={tab} queue={reviewQueue} queueState={queueState} setQueueState={setQueueState} act={act} />}
                    {role === 'admin' && <AdminTabs tab={tab} act={act} onTrack={setTracked} />}
                </div>
            </div>

            {tracked ? (
                <div className="modal on" role="dialog" aria-modal="true" aria-label="Order tracking">
                    <div className="m-bg" onClick={() => setTracked(null)} />
                    <div className="m-card" style={{ maxWidth: 640 }}>
                        <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={() => setTracked(null)} aria-label="Close">
                            <Icon name="i-x" />
                        </button>
                        <TrackPanel order={tracked} onClose={() => setTracked(null)} />
                    </div>
                </div>
            ) : null}
        </div>
    );
}

/* ------------------------------- vendor ------------------------------- */
function VendorTabs({ tab, orders, listings, act, clients, activeClient, selectedClient, setSelectedClient, clientNote, setClientNote, onTrack }) {
    if (tab === 'property' || tab === 'viewings') {
        return <PropertyWorkspace tab={tab} orders={orders} act={act} onTrack={onTrack} />;
    }

    if (tab === 'services' || tab === 'hires') {
        return <ServiceWorkspace tab={tab} act={act} />;
    }

    if (tab === 'projects') {
        return <ProjectsWorkspace tab={tab} act={act} />;
    }

    if (tab === 'messages') {
        return (
            <>
                <div className="panel" style={{ padding: '14px 16px' }}>
                    <h4><Icon name="i-msg" /> Messages — reply as the business</h4>
                    <p className="small muted">
                        The same threads a visitor sees on their side, mirrored. Answer enquiries from your listings here —
                        replies land in the visitor’s inbox instantly. The visitor is anonymous until they choose to share details.
                    </p>
                </div>
                <MessagesView embedded asProvider />
            </>
        );
    }

    if (tab === 'overview') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-ticket" tone="orange" value={orders.length} label="Open requests & bookings" />
                    <Metric icon="i-wallet" tone="green" value={fmt(WALLET.bal)} label="Wallet available" />
                    <Metric icon="i-clock" tone="purple" value={fmt(WALLET.pending)} label="In escrow / pending" />
                    <Metric icon="i-trend" tone="orange" value="97.4%" label="On-time completion" />
                </div>

                <div className="panel">
                    <h4><Icon name="i-bolt" /> Requests that need you now</h4>
                    <p className="small muted" style={{ marginBottom: 12 }}>
                        Each card is written in that listing type&apos;s own words — a stay is confirmed by a Host, a vehicle by a Fleet owner, a ticket by an Organiser.
                    </p>
                    <div className="stack">
                        {orders.slice(0, 5).map((o) => (
                            <button key={o.ref} className="spread" onClick={() => onTrack(o)} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '11px 13px', background: '#fff', textAlign: 'left', width: '100%' }}>
                <span>
                  <b style={{ fontSize: 13.4 }}>{o.title}</b>
                  <span className="tiny muted" style={{ display: 'block' }}>{o.party} · {o.meta}</span>
                </span>
                                <span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="panel">
                    <h4><Icon name="i-users" /> Clients you should contact today</h4>
                    <div className="table-scroll">
                        <table className="tbl">
                            <thead><tr><th>Client</th><th>Segment</th><th>Orders</th><th>Lifetime value</th><th>Last contact</th><th /></tr></thead>
                            <tbody>
                            {clients.slice(0, 4).map((c) => (
                                <tr key={c.id}>
                                    <td><b>{c.name}</b><span className="tiny muted" style={{ display: 'block' }}>{c.company}</span></td>
                                    <td><span className="status-pill req">{c.segment}</span></td>
                                    <td>{c.orders}</td>
                                    <td>{fmt(c.ltv)}</td>
                                    <td className="small muted">{c.last}</td>
                                    <td><button className="btn btn-white btn-sm" onClick={() => act(`Reminder sent to ${c.name} via ${c.channel}`)}>Follow up</button></td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'listings') {
        return (
            <>
                <div className="panel">
                    <div className="spread" style={{ marginBottom: 12 }}>
                        <h4 style={{ margin: 0 }}><Icon name="i-box" /> My listings</h4>
                        <button className="btn btn-or btn-sm" onClick={() => act('New listing draft opened')}><Icon name="i-plus" /> New listing</button>
                    </div>
                    <div className="table-scroll">
                        <table className="tbl">
                            <thead><tr><th>Listing</th><th>Type</th><th>Price</th><th>Status</th><th>Views</th><th>Next action</th></tr></thead>
                            <tbody>
                            {listings.slice(0, 9).map((l) => {
                                const f = FLOWS[flowOf(l)];
                                return (
                                    <tr key={l.id}>
                                        <td><Link href={`/listing/${l.id}`} className="linkish">{l.title}</Link><span className="tiny muted" style={{ display: 'block' }}>{l.id} · {l.cat}</span></td>
                                        <td><span className="status-pill req">{f.txn}</span></td>
                                        <td>{fmt(l.pr)}{l.per ? <span className="tiny muted"> {l.per}</span> : null}</td>
                                        <td><span className={`status-pill ${l.st === 'live' ? 'live' : 'review'}`}>{l.st === 'live' ? 'Live' : 'In review'}</span></td>
                                        <td>{Math.round(l.done * 4.2)}</td>
                                        <td className="small muted">{l.st === 'live' ? 'Fulfil requests' : 'Wait for Review'}</td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-shield" />
                    <span>Only Provider Hub can change price, availability and payout details. Staff accounts can never edit these fields.</span>
                </div>
            </>
        );
    }

    if (tab === 'requests') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-ticket" tone="orange" value={orders.length} label="All requests" />
                    <Metric icon="i-clock" tone="purple" value={orders.filter((o) => statusClass(o.status) === 'pending').length} label="Awaiting your action" />
                    <Metric icon="i-check" tone="green" value={orders.filter((o) => statusClass(o.status) === 'live').length} label="Confirmed / issued" />
                    <Metric icon="i-shield" tone="orange" value={fmt(orders.reduce((a, o) => a + o.total, 0))} label="Value in play" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-ticket" /> Requests &amp; bookings — one queue, six booking dialects</h4>
                    <p className="small muted" style={{ marginBottom: 12 }}>The same queue never uses one generic status. Click a row to open that type&apos;s tracking drawer.</p>
                    <div className="table-scroll">
                        <table className="tbl">
                            <thead><tr><th>Reference</th><th>What</th><th>Counterparty</th><th>Type</th><th>Value</th><th>State</th><th>Age</th></tr></thead>
                            <tbody>
                            {orders.map((o) => {
                                const f = FLOWS[o.flow];
                                return (
                                    <tr key={o.ref} style={{ cursor: 'pointer' }} onClick={() => onTrack(o)}>
                                        <td><b>{o.ref}</b></td>
                                        <td>{o.title}<span className="tiny muted" style={{ display: 'block' }}>{o.meta}</span></td>
                                        <td>{o.party}</td>
                                        <td><span className="status-pill req">{f.txn}</span></td>
                                        <td>{o.total ? fmt(o.total) : '—'}</td>
                                        <td><span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span></td>
                                        <td className="small muted">{o.when}</td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'clients') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-users" tone="orange" value={clients.length} label="Clients in CRM" />
                    <Metric icon="i-trend" tone="green" value={fmt(clients.reduce((a, c) => a + c.ltv, 0))} label="Combined lifetime value" />
                    <Metric icon="i-ticket" tone="purple" value={clients.reduce((a, c) => a + c.orders, 0)} label="Orders placed" />
                    <Metric icon="i-msg" tone="orange" value="4" label="Follow-ups due today" />
                </div>

                <div className="panel">
                    <div className="spread" style={{ marginBottom: 12 }}>
                        <h4 style={{ margin: 0 }}><Icon name="i-users" /> Clients &amp; CRM</h4>
                        <div className="row-wrap">
                            <button className="btn btn-white btn-sm" onClick={() => act('Segment created: Repeat buyers')}>Segment</button>
                            <button className="btn btn-or btn-sm" onClick={() => act('New client form opened')}><Icon name="i-plus" /> Add client</button>
                        </div>
                    </div>

                    <div className="crm-grid">
                        <div className="crm-list">
                            {clients.map((c) => (
                                <button key={c.id} className={`crm-item ${selectedClient === c.id ? 'on' : ''}`} onClick={() => setSelectedClient(c.id)}>
                                    <span className="crm-ava">{c.name[0]}</span>
                                    <span style={{ flex: 1, minWidth: 0 }}>
                    <b>{c.name}</b>
                    <span className="tiny muted" style={{ display: 'block' }}>{c.segment} · {c.orders} orders · {fmt(c.ltv)}</span>
                  </span>
                                    <span className="tiny muted">{c.last}</span>
                                </button>
                            ))}
                        </div>

                        <div className="crm-detail">
                            <div className="spread">
                                <div>
                                    <h4 style={{ marginBottom: 2 }}>{activeClient.name}</h4>
                                    <span className="small muted">{activeClient.company} · {activeClient.segment}</span>
                                </div>
                                <span className="status-pill live">LTV {fmt(activeClient.ltv)}</span>
                            </div>

                            <div className="fact-grid" style={{ marginTop: 14 }}>
                                <div className="fact"><span>Phone</span><b>{activeClient.phone}</b></div>
                                <div className="fact"><span>Email</span><b style={{ fontSize: 12.5 }}>{activeClient.email}</b></div>
                                <div className="fact"><span>Preferred channel</span><b>{activeClient.channel}</b></div>
                                <div className="fact"><span>Orders</span><b>{activeClient.orders} completed</b></div>
                            </div>

                            <p className="small" style={{ marginTop: 14, background: 'var(--or-soft)', borderColor: '#F8CBA4', border: '1px solid #F8CBA4', borderRadius: 10, padding: '10px 12px', color: '#8A4A08' }}>
                                <b>CRM note:</b> {activeClient.note}
                            </p>

                            <div className="field" style={{ marginTop: 12 }}>
                                <label htmlFor="crm-note">Add a note (visible to your team only)</label>
                                <textarea
                                    id="crm-note"
                                    rows="2"
                                    value={clientNote[activeClient.id] || ''}
                                    onChange={(e) => setClientNote({ ...clientNote, [activeClient.id]: e.target.value })}
                                    placeholder="e.g. Called about a December venue — send the setup-buffer sheet."
                                />
                            </div>
                            <div className="row-wrap" style={{ marginTop: 10 }}>
                                <button className="btn btn-or btn-sm" onClick={() => { act(`Note saved for ${activeClient.name}`); setClientNote({ ...clientNote, [activeClient.id]: '' }); }}>Save note</button>
                                <button className="btn btn-white btn-sm" onClick={() => act(`WhatsApp draft opened for ${activeClient.name}`)}><Icon name="i-msg" /> Message</button>
                                <button className="btn btn-white btn-sm" onClick={() => act(`Client history exported for ${activeClient.name}`)}><Icon name="i-doc" /> Export history</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-shield" />
                    <span>Contact details are visible only because this client transacted with you. They are hidden from Staff accounts unless the owner grants the Clients permission.</span>
                </div>
            </>
        );
    }

    if (tab === 'wallet') {
        return <VendorWallet act={act} />;
    }

    if (tab === 'packages') {
        return (
            <>
                <div className="sec-head" style={{ textAlign: 'left', margin: '0 0 16px' }}>
                    <span className="eyebrow">Listing packages</span>
                    <h2 style={{ fontSize: 26 }}>What you buy decides where you appear</h2>
                    <p className="sub">Packages are per market. A Provider can hold different packages in different markets at the same time.</p>
                </div>
                <div className="type-grid">
                    {Object.entries(PACKAGES).map(([market, packs]) => (
                        <div className="panel" key={market}>
                            <h4><Icon name={MARKETS[market]?.icon || 'i-box'} /> {MARKETS[market]?.name}</h4>
                            <div className="stack">
                                {packs.map((p) => (
                                    <div key={p.n} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                                        <span><b style={{ fontSize: 13.2 }}>{p.n}</b><span className="tiny muted" style={{ display: 'block' }}>{p.d.join(' · ')}</span></span>
                                        <span style={{ textAlign: 'right' }}>
                      <b>{p.p}</b><span className="tiny muted" style={{ display: 'block' }}>{p.per}</span>
                      <button className="btn btn-white btn-sm" style={{ marginTop: 6 }} onClick={() => act(`${p.n} selected for ${MARKETS[market]?.name}`)}>{p.hot ? 'Recommended' : 'Choose'}</button>
                    </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </>
        );
    }

    if (tab === 'team') {
        return (
            <>
                <div className="panel">
                    <div className="spread" style={{ marginBottom: 12 }}>
                        <h4 style={{ margin: 0 }}><Icon name="i-shield" /> Team &amp; permissions</h4>
                        <button className="btn btn-or btn-sm" onClick={() => act('Invite sent — permissions chosen individually')}><Icon name="i-plus" /> Invite staff</button>
                    </div>
                    <div className="table-scroll">
                        <table className="tbl">
                            <thead><tr><th>Member</th><th>Role</th><th>Clients &amp; CRM</th><th>Requests</th><th>Listings</th><th>Wallet</th></tr></thead>
                            <tbody>
                            <tr><td><b>Joel M.</b><span className="tiny muted" style={{ display: 'block' }}>Owner</span></td><td><span className="status-pill live">Owner</span></td><td>Full</td><td>Full</td><td>Full</td><td>Full</td></tr>
                            <tr><td><b>Grace W.</b><span className="tiny muted" style={{ display: 'block' }}>grace@suparmall.com</span></td><td><span className="status-pill req">Staff</span></td><td>View</td><td>Respond</td><td>None</td><td>None</td></tr>
                            <tr><td><b>Sam K.</b><span className="tiny muted" style={{ display: 'block' }}>sam@highlands.co.ke</span></td><td><span className="status-pill req">Staff</span></td><td>None</td><td>Respond</td><td>None</td><td>None</td></tr>
                            <tr><td><b>Ruth A.</b><span className="tiny muted" style={{ display: 'block' }}>Invited · pending</span></td><td><span className="status-pill pending">Invited</span></td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="notice green" style={{ marginTop: 14 }}>
                    <Icon name="i-check" />
                    <span>Permissions are granted one by one — a staff account never inherits the owner&apos;s rights. Removing someone takes effect on their next request.</span>
                </div>
            </>
        );
    }

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-trend" tone="green" value="97.4%" label="On-time completion" />
                <Metric icon="i-star" tone="orange" value="4.8 / 5" label="Average rating" />
                <Metric icon="i-check" tone="purple" value="214" label="Completed transactions" />
                <Metric icon="i-clock" tone="orange" value="38 min" label="Median response time" />
            </div>
            <div className="panel">
                <h4><Icon name="i-trend" /> Consistency by listing type</h4>
                <p className="small muted" style={{ marginBottom: 14 }}>A single on-time score is not enough — a Host who is excellent at check-ins may be slower at venue handovers. We score each type separately.</p>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Type</th><th>Transactions</th><th>On-time</th><th>Response</th><th>Disputes</th><th>Verified</th></tr></thead>
                        <tbody>
                        {[
                            ['shop', 92, '98.4%', '21 min', 0],
                            ['event', 64, '96.1%', '9 min', 1],
                            ['serv', 38, '97.2%', '44 min', 0],
                            ['venue', 12, '100%', '1 hr 10', 0],
                            ['stay', 8, '95.8%', '18 min', 1],
                        ].map(([flowKey, n, on, resp, disp]) => (
                            <tr key={flowKey}>
                                <td><b>{FLOWS[flowKey].txn}</b><span className="tiny muted" style={{ display: 'block' }}>{FLOWS[flowKey].biz} ↔ {FLOWS[flowKey].cust}</span></td>
                                <td>{n}</td>
                                <td><span className="status-pill live">{on}</span></td>
                                <td>{resp}</td>
                                <td>{disp ? <span className="status-pill red">{disp} open</span> : <span className="status-pill done">None</span>}</td>
                                <td><span className="status-pill live">KYC</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="panel">
                <h4><Icon name="i-clock" /> Latest flow checkpoints</h4>
                <div className="stack">
                    {orders.slice(0, 4).map((o) => (
                        <div key={o.ref} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                            <span className="small"><b>{o.ref}</b> · {FLOWS[o.flow].txn} · {o.title}</span>
                            <span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

/* --------------------- vendor · wallet & payouts ----------------------- */
/* Static seed statements stay; gig payouts that actually ran in this
   browser (wallet checkouts, releases, commission lines) appear on top. */
function VendorWallet({ act }) {
    const { wallets, hires, notify } = useApp();
    const p = wallets.provider;
    const frozen = hires.filter((h) => h.dispute && !isResolved(h.dispute));
    const pending = frozen.reduce((a, h) => a + payCalc(h.quote?.amount).amount, 0);

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-wallet" tone="green" value={fmt(p.bal)} label="Withdrawable now" />
                <Metric icon="i-shield" tone="orange" value={fmt(p.escrow)} label="Held in escrow" />
                <Metric icon="i-bank" tone="purple" value={fmt(138500)} label="Paid out this year" />
                <Metric icon="i-trend" tone="orange" value="8% gigs · 4.8% blended" label="Commission" />
            </div>

            {frozen.length ? (
                <div className="notice" style={{ marginBottom: 14 }}>
                    <Icon name="i-shield" />
                    <span>{frozen.length} gig{frozen.length === 1 ? '' : 's'} frozen by an open dispute ({fmtShort(pending)} parked) — payouts unlock only after Super Admin resolves the case.</span>
                </div>
            ) : null}

            <div className="panel">
                <div className="spread" style={{ marginBottom: 12 }}>
                    <h4 style={{ margin: 0 }}><Icon name="i-case" /> Gig payouts — wallet checkouts run in this browser</h4>
                </div>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Date</th><th>Description</th><th>Direction</th><th>Amount</th><th>Status</th></tr></thead>
                        <tbody>
                        {p.txns.slice(0, 8).map((t, i) => (
                            <tr key={i}>
                                <td className="small muted">{new Date(t.ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                                <td>{t.t}</td>
                                <td><span className={`status-pill ${t.io === 'in' ? 'live' : 'prog'}`}>{t.io === 'in' ? 'Credit' : 'Debit'}</span></td>
                                <td><b>{fmt(t.a)}</b></td>
                                <td><span className="status-pill done">{t.s}</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
                <div className="row-wrap" style={{ marginTop: 12 }}>
                    <button className="btn btn-white btn-sm" onClick={() => act('Withdrawal to M-Pesa queued (T+1)')}>Withdraw</button>
                    <button className="btn btn-or btn-sm" onClick={() => act('Statement downloaded')}>Statement</button>
                </div>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
                <h4><Icon name="i-wallet" /> Shop &amp; packages — seeded statement</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Date</th><th>Description</th><th>Direction</th><th>Amount</th><th>Status</th></tr></thead>
                        <tbody>
                        {WALLET.txns.map((t, i) => (
                            <tr key={i}>
                                <td className="small muted">{t.d}</td>
                                <td>{t.t}</td>
                                <td><span className={`status-pill ${t.io === 'in' ? 'live' : 'prog'}`}>{t.io === 'in' ? 'Credit' : 'Debit'}</span></td>
                                <td><b>{fmt(t.a)}</b></td>
                                <td><span className="status-pill done">{t.s}</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="notice" style={{ marginTop: 14 }}>
                <Icon name="i-bank" />
                <span>Gig money moves wallet to wallet at sign-off: the client pays in full, the 8% services commission is deducted from the payout, and a dispute freezes both sides until Super Admin decides.</span>
            </div>
        </>
    );
}

/* ------------------------------- buyer ------------------------------- */
function BuyerTabs({ tab, orders, act, onTrack }) {
    if (tab === 'overview') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-ticket" tone="green" value={orders.length} label="Active orders & bookings" />
                    <Metric icon="i-shield" tone="orange" value={fmt(48500)} label="Protected in escrow" />
                    <Metric icon="i-star" tone="purple" value="4.9" label="Your buyer rating" />
                    <Metric icon="i-user" tone="orange" value="2" label="Guest contributions" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-ticket" /> Your requests — each in its own words</h4>
                    <div className="stack">
                        {orders.slice(0, 6).map((o) => (
                            <button key={o.ref} className="spread" onClick={() => onTrack(o)} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '11px 13px', background: '#fff', textAlign: 'left', width: '100%' }}>
                                <span><b style={{ fontSize: 13.4 }}>{o.title}</b><span className="tiny muted" style={{ display: 'block' }}>{o.who} · {o.meta}</span></span>
                                <span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span>
                            </button>
                        ))}
                    </div>
                </div>
                <div className="panel">
                    <h4><Icon name="i-heart" /> Saved &amp; recommended</h4>
                    <div className="row-wrap">
                        {LISTINGS.slice(0, 4).map((l) => (
                            <Link key={l.id} className="chip" href={`/listing/${l.id}`}>{l.title.slice(0, 34)}…</Link>
                        ))}
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'orders') {
        return (
            <div className="panel">
                <h4><Icon name="i-ticket" /> Orders &amp; bookings</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Reference</th><th>Item</th><th>Type</th><th>Total</th><th>Status</th><th /></tr></thead>
                        <tbody>
                        {orders.map((o) => (
                            <tr key={o.ref}>
                                <td><b>{o.ref}</b></td>
                                <td>{o.title}<span className="tiny muted" style={{ display: 'block' }}>{o.meta}</span></td>
                                <td><span className="status-pill req">{FLOWS[o.flow].txn}</span></td>
                                <td>{o.total ? fmt(o.total) : '—'}</td>
                                <td><span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span></td>
                                <td><button className="btn btn-white btn-sm" onClick={() => onTrack(o)}>Track</button></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-bolt" />
                    <span>No account? Guest checkouts appear in this tab only for the browser that made them. Guest activity has its own tab.</span>
                </div>
            </div>
        );
    }

    if (tab === 'hires') {
        return <BuyerHires act={act} />;
    }

    if (tab === 'escrow') {
        return (
            <>
                <div className="panel">
                    <h4><Icon name="i-shield" /> Escrow &amp; payments</h4>
                    <div className="table-scroll">
                        <table className="tbl">
                            <thead><tr><th>Reference</th><th>Money rule</th><th>Held now</th><th>Releases when</th><th>State</th></tr></thead>
                            <tbody>
                            {orders.filter((o) => o.total > 0).slice(0, 8).map((o) => {
                                const f = FLOWS[o.flow];
                                return (
                                    <tr key={o.ref}>
                                        <td><b>{o.ref}</b><span className="tiny muted" style={{ display: 'block' }}>{o.title}</span></td>
                                        <td className="small">{f.pay}</td>
                                        <td>{fmt(Math.round(o.total * (o.flow === 'event' ? 1 : o.flow === 'health' ? 0 : 0.5)))}</td>
                                        <td className="small muted">{f.steps[f.steps.length - 1]}</td>
                                        <td><span className="status-pill pending">Protected</span></td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="notice green" style={{ marginTop: 14 }}>
                    <Icon name="i-check" />
                    <span>Escrow is not one rule for everyone: tickets are paid in full, venues and service jobs hold 50%, clinics charge at the visit, and viewings cost nothing.</span>
                </div>
            </>
        );
    }

    if (tab === 'wallet') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-wallet" tone="green" value={fmt(12500)} label="Refunds & credits" />
                    <Metric icon="i-shield" tone="orange" value={fmt(48500)} label="Currently in escrow" />
                    <Metric icon="i-bank" tone="purple" value={fmt(236800)} label="Spent on Suparmall" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-wallet" /> Recent activity</h4>
                    <div className="stack">
                        {[['Refund — cancelled venue date', 22500, 'in'], ['M-Pesa payment — RQ-418203', 19500, 'out'], ['Refund — food order not delivered', 2300, 'in'], ['M-Pesa payment — TK-902118', 4500, 'out']].map(([t, a, io]) => (
                            <div key={t} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                                <span className="small">{t}</span>
                                <b style={{ color: io === 'in' ? 'var(--gr-d)' : 'var(--ink)' }}>{io === 'in' ? '+' : '−'} {fmt(a)}</b>
                            </div>
                        ))}
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'reviews') {
        return (
            <div className="panel">
                <h4><Icon name="i-star" /> Reviews you have written</h4>
                <div className="stack">
                    {[
                        ['Highlands Roastery', 'shop', 5, 'Beans arrived the same day and the roast date was printed on the bag.'],
                        ['Acacia Gardens Ltd', 'venue', 4, 'Beautiful setup, but handover ran 20 minutes late.'],
                        ['Fade Room Studio', 'health', 5, 'Sam remembered my last cut. Booked again before I left.'],
                    ].map(([who, flow, r, txt]) => (
                        <div key={who} className="rev">
                            <div className="rev-h"><div className="rev-ava">{who[0]}</div><div><b>{who}</b><div className="tiny muted">{FLOWS[flow].biz} · {FLOWS[flow].txn}</div></div><span className="rate"><Icon name="i-star" />{r}.0</span></div>
                            <p>{txt}</p>
                        </div>
                    ))}
                </div>
                <button className="btn btn-white btn-sm" style={{ marginTop: 14 }} onClick={() => act('Review draft opened')}>Write a review</button>
            </div>
        );
    }

    return (
        <div className="panel">
            <h4><Icon name="i-user" /> Guest activity — no account needed</h4>
            <p className="small muted" style={{ marginBottom: 14 }}>These contributions were made with a phone number only. They never created an account, and the number is used only to deliver replies and moderation notices.</p>
            <div className="stack">
                {[
                    ['Recommended Highlands Roastery', 'Guests · 0722 ••• 440', 'Published'],
                    ['Rated Fade Room Studio 5.0', 'Guests · 0722 ••• 440', 'Awaiting verification'],
                    ['Asked about The Acacia Garden', 'Guests · 0722 ••• 440', 'Answered'],
                ].map(([t, src, st]) => (
                    <div key={t} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                        <span className="small"><b>{t}</b><span className="tiny muted" style={{ display: 'block' }}>{src}</span></span>
                        <span className={`status-pill ${st === 'Published' ? 'live' : 'pending'}`}>{st}</span>
                    </div>
                ))}
            </div>
            <div className="notice" style={{ marginTop: 14 }}>
                <Icon name="i-bolt" />
                <span>Signing in later links these contributions to the account only with your consent — they are never merged silently.</span>
            </div>
        </div>
    );
}

/* ------------------------------- staff ------------------------------- */
function StaffTabs({ tab, orders, clients, act, onTrack }) {
    if (tab === 'overview') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-check" tone="purple" value={4} label="Tasks due today" />
                    <Metric icon="i-ticket" tone="orange" value={orders.length} label="Requests in your queue" />
                    <Metric icon="i-clock" tone="green" value="31 min" label="Your response time" />
                    <Metric icon="i-star" tone="orange" value="4.7" label="Service rating" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-check" /> Your day</h4>
                    <div className="stack">
                        {[
                            ['Confirm check-in for Lakeside Cottage', '09:00', '12–15 Dec booking · guest Amina W.'],
                            ['Prepare venue handover checklist', '11:30', 'Acacia Garden · 180 guests · setup from 08:00'],
                            ['Reply to vehicle condition question', '14:00', 'Prado hire · security hold explanation'],
                            ['Upload delivery photos for coffee order', '16:30', 'SO-31077 · rider handover evidence'],
                        ].map(([t, time, sub]) => (
                            <div key={t} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                                <span className="small"><b>{t}</b><span className="tiny muted" style={{ display: 'block' }}>{sub}</span></span>
                                <span className="status-pill prog">{time}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-shield" />
                    <span>You cannot see prices, payouts or client contact details unless the owner granted those permissions individually.</span>
                </div>
            </>
        );
    }

    if (tab === 'tasks') {
        return (
            <div className="panel">
                <h4><Icon name="i-check" /> Assigned tasks</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Task</th><th>Linked request</th><th>Due</th><th>Permission used</th><th>Status</th><th /></tr></thead>
                        <tbody>
                        {[
                            ['Confirm check-in', 'RQ-418203', 'Today 09:00', 'Respond to requests', 'In progress'],
                            ['Venue handover checklist', 'RQ-418198', 'Today 11:30', 'Respond to requests', 'Not started'],
                            ['Upload evidence photos', 'SO-31077', 'Today 16:30', 'Respond to requests', 'In progress'],
                            ['Update guest preferences note', 'c1', 'Tomorrow', 'View clients', 'Done'],
                        ].map(([t, ref, due, perm, st]) => (
                            <tr key={t}>
                                <td><b>{t}</b></td>
                                <td>{ref}</td>
                                <td>{due}</td>
                                <td><span className="status-pill req">{perm}</span></td>
                                <td><span className={`status-pill ${st === 'Done' ? 'done' : st === 'In progress' ? 'prog' : 'pending'}`}>{st}</span></td>
                                <td><button className="btn btn-white btn-sm" onClick={() => act(`Task updated: ${t}`)}>Update</button></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    if (tab === 'requests') {
        return (
            <div className="panel">
                <h4><Icon name="i-ticket" /> Requests — read-only price, full response</h4>
                <div className="stack">
                    {orders.map((o) => (
                        <button key={o.ref} className="spread" onClick={() => onTrack(o)} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '11px 13px', background: '#fff', textAlign: 'left', width: '100%' }}>
                            <span><b style={{ fontSize: 13.3 }}>{o.ref} · {o.title}</b><span className="tiny muted" style={{ display: 'block' }}>{FLOWS[o.flow].txn} · {o.meta}</span></span>
                            <span className={`status-pill ${statusClass(o.status)}`}>{o.status}</span>
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    if (tab === 'clients') {
        return (
            <div className="panel">
                <h4><Icon name="i-users" /> Clients — limited view</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Client</th><th>Segment</th><th>Orders</th><th>Preferred channel</th><th>Contact</th></tr></thead>
                        <tbody>
                        {clients.map((c) => (
                            <tr key={c.id}>
                                <td><b>{c.name}</b></td>
                                <td>{c.segment}</td>
                                <td>{c.orders}</td>
                                <td>{c.channel}</td>
                                <td><span className="status-pill review">Hidden by owner</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <h4><Icon name="i-trend" /> Service record</h4>
            <div className="stack">
                {[['Check-ins completed', '38 / 40 on time'], ['Venue handovers', '11 / 12 on time'], ['Evidence uploads', '96% within 2 hours'], ['Client follow-ups', '18 completed this month']].map(([k, v]) => (
                    <div key={k} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                        <span className="small">{k}</span><b>{v}</b>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ------------------------------- review ------------------------------- */
function ReviewTabs({ tab, queue, queueState, setQueueState, act }) {
    if (tab === 'queue') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-doc" tone="purple" value={queue.length} label="In the queue" />
                    <Metric icon="i-clock" tone="orange" value="38 min" label="Median decision" />
                    <Metric icon="i-check" tone="green" value="142" label="Approved this month" />
                    <Metric icon="i-x" tone="orange" value="9" label="Returned this month" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-doc" /> Review queue</h4>
                    <p className="small muted" style={{ marginBottom: 12 }}>Review checks the listing, not the whole business. High-risk items (land, property mandates, events) need documents before approval.</p>
                    <div className="stack">
                        {queue.map((q) => {
                            const state = queueState[q.id];
                            return (
                                <div key={q.id} className="spread" style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px', flexWrap: 'wrap', opacity: state ? 0.7 : 1 }}>
                  <span style={{ minWidth: 220 }}>
                    <b style={{ fontSize: 13.4 }}>{q.title}</b>
                    <span className="tiny muted" style={{ display: 'block' }}>{q.id} · {q.who} · {q.market}</span>
                    <span className="tiny muted" style={{ display: 'block' }}>{q.doc} · waiting {q.age}</span>
                  </span>
                                    <span className="row-wrap">
                    <span className={`status-pill ${q.risk === 'High' ? 'red' : q.risk === 'Medium' ? 'review' : 'live'}`}>{q.risk} risk</span>
                                        {state ? (
                                            <span className={`status-pill ${state === 'Approved' ? 'live' : state === 'Returned' ? 'pending' : 'red'}`}>{state}</span>
                                        ) : (
                                            <>
                                                <button className="btn btn-or btn-sm" onClick={() => { setQueueState((s) => ({ ...s, [q.id]: 'Approved' })); q.onApprove?.(); act(`${q.id} approved — live in ${q.market}`); }}>Approve</button>
                                                <button className="btn btn-white btn-sm" onClick={() => { setQueueState((s) => ({ ...s, [q.id]: 'Returned' })); act(`${q.id} returned to the Provider`); }}>Return</button>
                                                <button className="btn btn-white btn-sm" onClick={() => { setQueueState((s) => ({ ...s, [q.id]: 'Rejected' })); act(`${q.id} rejected`); }}>Reject</button>
                                            </>
                                        )}
                  </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'approved' || tab === 'returned' || tab === 'rejected') {
        const rows = {
            approved: [['SH-101', 'Hand-thrown ceramic mugs', '3 days ago', 'Approved'], ['BK-019', 'Garden wedding venue — Karen', '4 days ago', 'Approved'], ['FD-088', 'Vegan meal-prep boxes', '5 days ago', 'Approved']],
            returned: [['ES-040', '3-bedroom maisonette — Syokimau', '2 days ago', 'Returned — title photo unclear'], ['SV-092', 'Solar panel installation', '4 days ago', 'Returned — licence expired']],
            rejected: [['ES-039', '8-acre plot — Kitengela', '6 days ago', 'Rejected — unverified title'], ['BK-018', 'Concert tickets — no permit', '1 week ago', 'Rejected — no venue permit']],
        }[tab];
        return (
            <div className="panel">
                <h4><Icon name={tab === 'approved' ? 'i-check' : tab === 'returned' ? 'i-arrow' : 'i-x'} /> {tab[0].toUpperCase() + tab.slice(1)}</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>ID</th><th>Listing</th><th>Decision</th><th>When</th></tr></thead>
                        <tbody>
                        {rows.map(([id, title, when, decision]) => (
                            <tr key={id}><td><b>{id}</b></td><td>{title}</td><td><span className={`status-pill ${tab === 'approved' ? 'live' : tab === 'returned' ? 'pending' : 'red'}`}>{decision}</span></td><td className="small muted">{when}</td></tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    if (tab === 'disputes') {
        return <ReviewDisputes />;
    }

    return (
        <div className="panel">
            <h4><Icon name="i-shield" /> Policy &amp; SLAs</h4>
            <div className="stack">
                {[
                    ['Identity / KYC', 'Verified against national ID or passport before the first payout.', '24 hours'],
                    ['Property titles', 'Title search and mandate checked before a Property listing can go live.', '48 hours'],
                    ['Event permits', 'Venue permit and ticket tiers checked before tickets go on sale.', '24 hours'],
                    ['Food hygiene', 'County health certificate checked for kitchens handling food.', '24 hours'],
                    ['Standard listing', 'Photos, description, price and category checked.', '4 working hours'],
                    ['Service profiles', 'Rates, call-out fees and proof of work checked before a service goes live.', '4 working hours'],
                    ['Gig disputes', 'Evidence from both sides, then a decision — payments stay frozen meanwhile.', '48 hours'],
                ].map(([k, d, sla]) => (
                    <div key={k} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                        <span className="small"><b>{k}</b><span className="tiny muted" style={{ display: 'block' }}>{d}</span></span>
                        <span className="status-pill req">{sla}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* --------------------- buyer · hires & gigs --------------------------- */
/* The demand side of the Services market: wallet card, gig list, and the
   full HirePanel (milestones, quote acceptance, wallet checkout, disputes). */
function BuyerHires({ act }) {
    const { hires, wallets, topUpWallet, notify } = useApp();
    const [openRef, setOpenRef] = useState(hires[0]?.ref || null);

    const w = wallets.client;
    const active = hires.filter((h) => h.stage === 'active').length;
    const signoff = hires.filter((h) => h.stage === 'delivered' && !(h.dispute && !isResolved(h.dispute))).length;
    const frozen = hires.filter((h) => h.dispute && !isResolved(h.dispute)).length;
    const spent = hires.filter((h) => h.stage === 'closed' && (h.outcome === 'paid' || h.outcome === 'released')).reduce((a, h) => a + payCalc(h.quote?.amount).amount, 0);

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-wallet" tone="green" value={fmt(w.bal)} label="Wallet balance" />
                <Metric icon="i-bolt" tone="orange" value={active} label="Gigs in progress" />
                <Metric icon="i-check" tone="purple" value={signoff} label="Awaiting your sign-off" />
                <Metric icon="i-shield" tone="orange" value={frozen} label="Frozen by dispute" />
            </div>

            <div className="panel">
                <div className="spread" style={{ marginBottom: 12 }}>
                    <h4 style={{ margin: 0 }}><Icon name="i-wallet" /> Client wallet</h4>
                    <div className="row-wrap">
                        <button className="btn btn-or btn-sm" onClick={() => { topUpWallet('client', 50000); notify('Demo top-up — KES 50,000 added to the client wallet.'); }}><Icon name="i-plus" /> Top up (demo)</button>
                    </div>
                </div>
                <div className="sv-wallet-row">
                    <div className="fact"><span>Available to pay gigs</span><b>{fmt(w.bal)}</b></div>
                    <div className="fact"><span>Paid for completed gigs</span><b>{fmtShort(spent)}</b></div>
                    <div className="fact"><span>Money rule</span><b>Pay only at sign-off</b></div>
                </div>
                <div className="stack" style={{ marginTop: 12 }}>
                    {w.txns.slice(0, 4).map((t, i) => (
                        <div key={i} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                            <span className="small">{t.t}<span className="tiny muted" style={{ display: 'block' }}>{new Date(t.ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></span>
                            <b style={{ color: t.io === 'in' ? 'var(--gr-d)' : 'var(--ink)' }}>{t.io === 'in' ? '+' : '−'} {fmt(t.a)}</b>
                        </div>
                    ))}
                </div>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
                <h4><Icon name="i-case" /> Your hires — quote, track, sign off</h4>
                <div className="stack" style={{ marginTop: 10 }}>
                    {hires.map((h) => {
                        const open = openRef === h.ref;
                        const frozen = h.dispute && !isResolved(h.dispute);
                        return (
                            <div key={h.ref} className="sv-hire-row">
                                <button className="spread" onClick={() => setOpenRef(open ? null : h.ref)} style={{ width: '100%', background: open ? 'var(--or-soft)' : '#fff', border: '1px solid var(--line)', borderRadius: 11, padding: '10px 12px', textAlign: 'left', cursor: 'pointer' }}>
                                    <span className="small"><b>{h.ref}</b> · {h.title}<span className="tiny muted" style={{ display: 'block' }}>{h.who} · {nextStepOf(h)}</span></span>
                                    <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {h.quote ? <b className="tiny">{fmt(h.quote.amount)}</b> : null}
                                        <span className={`status-pill ${frozen ? 'red' : h.stage === 'closed' && (h.outcome === 'paid' || h.outcome === 'released') ? 'live' : h.stage === 'delivered' ? 'pending' : h.stage === 'active' ? 'prog' : 'req'}`}>{frozen ? 'Frozen' : outcomeText(h) !== 'Closed' ? outcomeText(h) : h.stage[0].toUpperCase() + h.stage.slice(1)}</span>
                    <Icon name="i-chev" style={{ transform: open ? 'rotate(90deg)' : 'none', width: 14, height: 14 }} />
                  </span>
                                </button>
                                {open && <div style={{ marginTop: 10 }}><HirePanel hireRef={h.ref} /></div>}
                            </div>
                        );
                    })}
                </div>
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-bolt" />
                    <span>Hires created in this browser (guest or signed in) appear here and on the public tracking page — same reference, same progress.</span>
                </div>
            </div>
        </>
    );
}

/* ------------------------------- admin ------------------------------- */
function AdminTabs({ tab, act, onTrack }) {
    if (tab === 'overview') {
        return (
            <>
                <div className="metric-grid">
                    <Metric icon="i-globe" tone="dark" value="7" label="Markets live" />
                    <Metric icon="i-box" tone="orange" value={LISTINGS.length} label="Listings in the catalogue" />
                    <Metric icon="i-users" tone="green" value="12,480" label="Registered users" />
                    <Metric icon="i-bank" tone="purple" value={fmt(1842600)} label="Commission this quarter" />
                </div>
                <div className="panel">
                    <h4><Icon name="i-bolt" /> Platform health</h4>
                    <div className="stack">
                        {[
                            ['Escrow held across all markets', fmt(742100), 'live'],
                            ['Disputes open', '6', 'pending'],
                            ['Review queue over SLA', '2', 'red'],
                            ['Failed M-Pesa callbacks (24h)', '0', 'done'],
                            ['Providers awaiting KYC', '11', 'pending'],
                        ].map(([k, v, st]) => (
                            <div key={k} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                                <span className="small">{k}</span><span className={`status-pill ${st}`}>{v}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </>
        );
    }

    if (tab === 'markets') {
        return (
            <div className="panel">
                <h4><Icon name="i-globe" /> Markets &amp; categories</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Market</th><th>Supply side</th><th>Commission</th><th>Categories</th><th>Live listings</th><th>State</th></tr></thead>
                        <tbody>
                        {Object.values(MARKETS).map((m) => (
                            <tr key={m.key}>
                                <td><b>{m.name}</b></td>
                                <td>{m.termPl}</td>
                                <td className="small">{m.comm}</td>
                                <td>{m.cats.length}</td>
                                <td>{LISTINGS.filter((l) => l.m === m.key).length}</td>
                                <td><span className="status-pill live">Live</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-cal" />
                    <span>Bookings is one marketplace with six products — it correctly appears as a single market with six internal booking types.</span>
                </div>
            </div>
        );
    }

    if (tab === 'ledger') {
        return (
            <div className="panel">
                <h4><Icon name="i-bank" /> Commission ledger</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Market</th><th>Collected</th><th>Commission rule</th><th>Commission</th><th>Provider payouts</th></tr></thead>
                        <tbody>
                        {[
                            ['Shop', 4820000, '5%', 241000, 4579000],
                            ['Property', 1240000, '2% closure', 24800, 1215200],
                            ['Bookings', 3480000, '5–12%', 296400, 3183600],
                            ['Services', 2840000, '8%', 227200, 2612800],
                            ['Classifieds', 180000, 'featured ads', 36000, 144000],
                            ['Hire Professionals', 420000, 'posting packs', 62000, 358000],
                        ].map(([m, c, rule, comm, pay]) => (
                            <tr key={m}>
                                <td><b>{m}</b></td><td>{fmt(c)}</td><td>{rule}</td><td><b>{fmt(comm)}</b></td><td>{fmt(pay)}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
                <div className="notice green" style={{ marginTop: 14 }}>
                    <Icon name="i-check" />
                    <span>Commission is recognised only when money is actually collected — never on an unpaid appointment or an unconfirmed viewing.</span>
                </div>
            </div>
        );
    }

    if (tab === 'disputes') {
        return <AdminDisputes act={act} />;
    }

    if (tab === 'users') {
        return (
            <div className="panel">
                <h4><Icon name="i-users" /> Users &amp; roles</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Account</th><th>Type</th><th>KYC</th><th>Markets</th><th>Staff</th><th>State</th></tr></thead>
                        <tbody>
                        {[
                            ['Highlands Roastery', 'Provider', 'Verified', 'Shop · Hire Professionals', 2, 'Active'],
                            ['Skyline Hospitality Group', 'Provider', 'Verified', 'Bookings (Stays, Venues)', 5, 'Active'],
                            ['Amina Wanjiru', 'Buyer', 'Phone verified', '—', 0, 'Active'],
                            ['Grace W.', 'Staff', 'Inherited KYC', 'Provider Hub', 0, 'Active'],
                            ['Ngong Land Brokers', 'Provider', 'Pending', 'Property', 1, 'Restricted'],
                        ].map(([n, t, kyc, m, staff, st]) => (
                            <tr key={n}>
                                <td><b>{n}</b></td><td>{t}</td><td><span className={`status-pill ${kyc === 'Verified' ? 'live' : 'pending'}`}>{kyc}</span></td>
                                <td>{m}</td><td>{staff}</td><td><span className={`status-pill ${st === 'Active' ? 'live' : 'red'}`}>{st}</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <h4><Icon name="i-doc" /> Audit log</h4>
            <div className="stack">
                {[
                    ['admin@suparmall.com', 'Approved review queue item BK-021', '2 min ago'],
                    ['review@suparmall.com', 'Returned ES-044 — title search pending', '1 hr ago'],
                    ['system', 'Escrow released KES 22,500 to Skyline Events', '3 hrs ago'],
                    ['seller@suparmall.com', 'Invited grace@suparmall.com with Clients (view)', 'Yesterday'],
                    ['system', 'M-Pesa reconciliation completed — 0 mismatches', 'Yesterday'],
                ].map(([who, what, when]) => (
                    <div key={what} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                        <span className="small"><b>{who}</b> · {what}</span><span className="tiny muted">{when}</span>
                    </div>
                ))}
            </div>
            <div className="notice" style={{ marginTop: 14 }}>
                <Icon name="i-shield" />
                <span>Every admin action is attributed and immutable. Payout overrides require two-person approval.</span>
            </div>
        </div>
    );
}

/* ------------------- disputes · admin & review ------------------------- */
/* Live disputes carry real hire references and move money when resolved.
   Super Admin acts; Marketplace Review watches the same list read-only. */
const STATIC_DISPUTES = [
    { ref: 'DSP-1042', kind: 'Shop order', claim: 'Item not as described', amount: 3200, age: '2 days', state: 'Evidence requested' },
    { ref: 'DSP-1041', kind: 'Venue booking', claim: 'Handover 40 minutes late', amount: 22500, age: '3 days', state: 'Under review' },
    { ref: 'DSP-1039', kind: 'Vehicle hire', claim: 'Fuel level disagreement at return', amount: 5000, age: '5 days', state: 'Security hold retained' },
    { ref: 'DSP-1036', kind: 'Food order', claim: 'Wrong platter delivered', amount: 2300, age: '6 days', state: 'Refunded' },
];

function AdminDisputes({ act }) {
    const { disputes, advanceDispute, notify } = useApp();
    const [openRef, setOpenRef] = useState(disputes[0]?.ref || null);
    const [err, setErr] = useState('');

    const actOn = (ref, action) => {
        const res = advanceDispute(ref, action);
        if (!res.ok) return setErr(res.error);
        setErr('');
        const words = { evidence: 'Evidence requested — payments stay frozen.', review: 'Case moved to Under review.', 'resolved-release': 'Released to the provider — wallet checkout executed.', 'resolved-refund': 'Resolved for the client — gig closed with no cash flow.' };
        notify(words[res.state] || 'Dispute updated.');
        act(`Dispute ${ref}: ${res.state}`);
    };

    const resolved = (d) => d.decision === 'release' || d.decision === 'refund';
    const open = disputes.filter((d) => !resolved(d)).length;

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-flag" tone="orange" value={open} label="Open disputes" />
                <Metric icon="i-shield" tone="purple" value={disputes.length} label="Cases on file" />
                <Metric icon="i-bank" tone="green" value={fmtShort(disputes.filter((d) => d.decision === 'release').reduce((a, d) => a + d.amount, 0))} label="Released to providers" />
                <Metric icon="i-clock" tone="orange" value="48 hrs" label="Decision SLA" />
            </div>

            <div className="notice" style={{ marginBottom: 14 }}>
                <Icon name="i-shield" />
                <span>While a dispute is open the gig is frozen: the client wallet cannot pay and the provider cannot be paid. Only a decision here unfreezes it — release pays the provider from the client wallet; refund closes the gig with no cash flow.</span>
            </div>

            {err ? <p className="small" style={{ color: '#B42318' }}><Icon name="i-info" /> {err}</p> : null}

            <div className="stack">
                {disputes.map((d) => {
                    const openRow = openRef === d.ref;
                    const done = resolved(d);
                    return (
                        <div key={d.ref} className="sv-dispute">
                            <button className="spread" onClick={() => setOpenRef(openRow ? null : d.ref)} style={{ width: '100%', background: openRow ? 'var(--or-soft)' : '#fff', border: '1px solid var(--line)', borderRadius: 11, padding: '10px 12px', textAlign: 'left', cursor: 'pointer' }}>
                                <span className="small"><b>{d.ref}</b> · {d.title}<span className="tiny muted" style={{ display: 'block' }}>{d.reason} · {d.who} vs {d.client}</span></span>
                                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {d.amount ? <b className="tiny">{fmt(d.amount)}</b> : null}
                                    <span className={`status-pill ${done ? 'done' : d.state === 'Under review' ? 'prog' : 'pending'}`}>{d.state}</span>
                  <Icon name="i-chev" style={{ transform: openRow ? 'rotate(90deg)' : 'none', width: 14, height: 14 }} />
                </span>
                            </button>
                            {openRow && (
                                <div style={{ marginTop: 10 }}>
                                    <div className="sv-brief"><Icon name="i-doc" /><span><b>The client says:</b> {d.detail}</span></div>
                                    <h4 style={{ margin: '12px 0 8px' }}><Icon name="i-clock" /> Case trail</h4>
                                    <div className="sv-log">
                                        {[...d.log].reverse().map((e, i) => (
                                            <div key={i} className={`sv-log-row ${e.by}`}>
                                                <span className={`sv-log-dot ${e.by}`} />
                                                <span className="small" style={{ flex: 1 }}>{e.text}</span>
                                                <span className="tiny muted">{new Date(e.ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {new Date(e.ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        ))}
                                    </div>
                                    {!done && (
                                        <div className="row-wrap" style={{ marginTop: 12 }}>
                                            {d.state === 'Opened' && <button className="btn btn-white btn-sm" onClick={() => actOn(d.ref, 'evidence')}><Icon name="i-doc" /> Request evidence</button>}
                                            {(d.state === 'Opened' || d.state === 'Evidence requested') && <button className="btn btn-white btn-sm" onClick={() => actOn(d.ref, 'review')}><Icon name="i-search" /> Start review</button>}
                                            {d.state === 'Under review' && (
                                                <>
                                                    <button className="btn btn-or btn-sm" onClick={() => actOn(d.ref, 'release')}><Icon name="i-bank" /> Release to provider — pay from client wallet</button>
                                                    <button className="btn btn-white btn-sm" onClick={() => actOn(d.ref, 'refund')}><Icon name="i-x" /> Rule for the client — close with no payment</button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                    {done && (
                                        <div className={`sv-outcome ${d.decision === 'refund' ? 'bad' : ''}`} style={{ marginTop: 12 }}>
                                            <Icon name={d.decision === 'release' ? 'i-bank' : 'i-x'} />
                                            {d.decision === 'release' ? 'Released to the provider — the client wallet paid the provider wallet.' : 'Resolved for the client — gig closed, no cash flow.'}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
                <h4><Icon name="i-doc" /> Other market disputes (seeded reference)</h4>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Case</th><th>Type</th><th>Claim</th><th>Amount</th><th>Age</th><th>State</th></tr></thead>
                        <tbody>
                        {STATIC_DISPUTES.map((s) => (
                            <tr key={s.ref}>
                                <td><b>{s.ref}</b></td><td>{s.kind}</td><td>{s.claim}</td><td>{fmt(s.amount)}</td><td className="small muted">{s.age}</td>
                                <td><span className={`status-pill ${s.state === 'Refunded' ? 'done' : 'pending'}`}>{s.state}</span></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

function ReviewDisputes() {
    const { disputes } = useApp();
    return (
        <>
            <div className="panel">
                <h4><Icon name="i-shield" /> Gig disputes — read-only for reviewers</h4>
                <p className="small muted" style={{ marginBottom: 12 }}>
                    Reviewers watch every service-gig dispute and its freeze state. Decisions and wallet movements happen in the Super Admin
                    terminal — never here, and never while a case is still open.
                </p>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Case</th><th>Gig</th><th>Reason</th><th>Amount</th><th>Opened</th><th>State</th></tr></thead>
                        <tbody>
                        {disputes.map((d) => {
                            const done = d.decision === 'release' || d.decision === 'refund';
                            return (
                                <tr key={d.ref}>
                                    <td><b>{d.ref}</b></td>
                                    <td>{d.title}<span className="tiny muted" style={{ display: 'block' }}>{d.hireRef || d.projRef || d.ref} · {d.who}</span></td>
                                    <td className="small">{d.reason}</td>
                                    <td>{d.amount ? fmt(d.amount) : '—'}</td>
                                    <td className="small muted">{new Date(d.openedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                                    <td><span className={`status-pill ${done ? 'done' : d.state === 'Under review' ? 'prog' : 'pending'}`}>{d.state}</span></td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="notice" style={{ marginTop: 14 }}>
                <Icon name="i-shield" />
                <span>Freeze rule: an open dispute blocks the wallet checkout on the gig — the client cannot pay and the provider cannot be paid until Super Admin decides.</span>
            </div>
        </>
    );
}

/* ------------------------------- shared ------------------------------- */
function Metric({ icon, value, label, tone = 'orange' }) {
    const bg = tone === 'green' ? 'var(--gr-soft)' : tone === 'purple' ? '#EDE9FE' : tone === 'dark' ? '#E6EAEC' : 'var(--or-soft)';
    const fg = tone === 'green' ? 'var(--gr-d)' : tone === 'purple' ? '#6D28D9' : tone === 'dark' ? 'var(--ink)' : 'var(--or-d)';
    return (
        <div className="metric">
            <div className="m-ic" style={{ background: bg, color: fg }}><Icon name={icon} /></div>
            <b>{value}</b>
            <span>{label}</span>
        </div>
    );
}

function TrackPanel({ order, onClose }) {
    const f = FLOWS[order.flow];
    const stepIndex = { pending: 3, prog: 4, live: 5 }[statusClass(order.status)] ?? 3;

    return (
        <>
            <span className="eyebrow">{f.txn} · {order.ref}</span>
            <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 24, margin: '6px 0 4px' }}>{order.title}</h3>
            <p className="small muted" style={{ marginBottom: 14 }}>{order.who} · {order.meta}</p>

            <div className="ticket-stub">
                <div className="sum-row"><span>Status</span><b>{order.status}</b></div>
                <div className="sum-row"><span>Next step</span><b>{order.next}</b></div>
                <div className="sum-row"><span>{f.biz}</span><b>{order.who}</b></div>
                <div className="sum-row"><span>{f.cust}</span><b>{order.party}</b></div>
                {order.total ? <div className="sum-row"><span>Value</span><b>{fmt(order.total)}</b></div> : null}
            </div>

            <div style={{ marginTop: 16 }}>
                <FlowStepper flowKey={order.flow} current={stepIndex} />
            </div>

            <div className="escrow-note" style={{ marginTop: 14 }}>
                <Icon name="i-shield" /><span>{f.escrow}</span>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button className="btn btn-white" onClick={onClose} style={{ flex: 1 }}>Close</button>
                <Link className="btn btn-or" href={`/track?ref=${order.ref}`} style={{ flex: 1 }}>Open full tracking</Link>
            </div>
        </>
    );
}