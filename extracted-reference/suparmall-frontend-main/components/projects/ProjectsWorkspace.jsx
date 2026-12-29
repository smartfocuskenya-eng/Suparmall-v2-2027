'use client';

/* ---------------------------------------------------------------------------
   PROJECTS & JOBS WORKSPACE — the tendering side of the Provider Hub.

   Three tabs behind one dashboard link (“Projects & jobs”):

   · 'postings' — the OWNER side: the projects and jobs this account posted
                  because it needs professionals. The 5-step publishing
                  wizard (kind & trade → work details → budget & timeline →
                  proof of availability & integrity → review), the tender box
                  with competence-scored bids, the award decision, progress
                  tracking and the wallet sign-off at handover.
   · 'desk'     — the CONTRACTOR side: projects awarded to this account. The
                  winner is “the new boss”: they open roles under the
                  project, engage crew from the role applicants, pay the crew
                  from their wallet, post milestone updates and receive the
                  owner's payment at handover.
   · 'apps'     — MY applications: bids this account has sent to other
                  owners' tenders, with their live states.

   Money rules are the same as the Services market: nothing moves at award;
   the owner wallet pays the contractor wallet only at sign-off (8% platform
   commission); crew wages are the contractor's own cost paid from their
   wallet; while a dispute is open every payment on the posting is frozen.
--------------------------------------------------------------------------- */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { fmt, fmtShort, makeRef } from '@/lib/format';
import { nowIso } from '@/lib/chat';
import { DISPUTE_REASONS } from '@/lib/services';
import {
    PROJECT_TRADES, PROJECT_TRADE_KEYS, projStageMeta, frozenProj,
    CREW_PAY_MODELS, seatsLeftOf,
    scoredBids, recommendedBidRef, applyWordFor,
    projNextStep, crewDue, crewPaidTotal, projectPay, PROJECT_PHOTO_POOL, buildProjListing,
} from '@/lib/projects';

const OWNER_FALLBACK = 'Highlands Roastery';
const WIZ_STEPS = ['Kind & trade', 'Work details', 'Budget & timeline', 'Proof & integrity', 'Review & submit'];
const SCOPE_SUGGESTIONS = {
    build: ['Standard foundations', 'Masonry & plastering', 'Roofing & gutters', 'Plumbing & electrical', 'Tiling & finishes', 'Site clearing'],
    fitout: ['Partitions & glazing', 'Electrical & data', 'Joinery', 'Flooring & painting', 'AC ducting', 'Compliance sign-off'],
    tech: ['Discovery & spec', 'Design system', 'Core build sprints', 'Integrations', 'Testing & QA', 'Deployment & handover'],
    events: ['Guest management', 'Stage & sound', 'Catering coordination', 'Photography & video', 'Run-of-show', 'Breakdown & cleanup'],
    field: ['Route planning', 'Field enumeration', 'Fleet & fuel', 'Daily reporting', 'Supervision', 'Reconciliation'],
    pro: ['Kick-off & baseline', 'Research fieldwork', 'Analysis & drafts', 'Final deliverables', 'Management readout'],
};

const emptyDraft = () => ({
    kind: '', trade: '', title: '', loc: '', brief: '',
    scope: [], duration: '', startBy: '', closeOn: '',
    budget: { model: 'fixed', min: '', max: '', amount: '' },
    proof: { docs: [{ title: '', note: '' }], photos: [], links: [], commitment: false },
    owner: OWNER_FALLBACK,
});

export default function ProjectsWorkspace({ act }) {
    const [tab, setTab] = useState('postings');
    const sub = [
        ['postings', 'My postings', 'i-doc'],
        ['desk', 'Contractor desk', 'i-build'],
        ['apps', 'My applications', 'i-send'],
    ];
    return (
        <>
            <div className="row-wrap" style={{ marginBottom: 14, gap: 8 }}>
                {sub.map(([key, label, icon]) => (
                    <button key={key} className={`btn btn-sm ${tab === key ? 'btn-or' : 'btn-white'}`} onClick={() => setTab(key)}>
                        <Icon name={icon} /> {label}
                    </button>
                ))}
                <Link className="btn btn-white btn-sm" href="/markets/professionals">Open market <Icon name="i-arrow" /></Link>
            </div>
            {tab === 'postings' && <Postings act={act} />}
            {tab === 'desk' && <ContractorDesk act={act} />}
            {tab === 'apps' && <MyApplications act={act} />}
        </>
    );
}

/* ============================== postings ================================= */

function Postings({ act }) {
    const { projs, patchProj, wallets, notify } = useApp();
    const [wizard, setWizard] = useState(false);
    const [tenderFor, setTenderFor] = useState(null);
    const [trackFor, setTrackFor] = useState(null);
    const [payFor, setPayFor] = useState(null);
    const [disputeFor, setDisputeFor] = useState(null);

    const mine = useMemo(() => projs.filter((p) => p.mine), [projs]);
    const open = mine.filter((p) => p.st === 'open');
    const bidsPending = mine.filter((p) => p.st === 'open').reduce((a, p) => a + (p.bids || []).filter((b) => b.state === 'pending').length, 0);
    const running = mine.filter((p) => ['awarded', 'in_progress', 'delivered'].includes(p.st));
    const paidOut = mine.filter((p) => p.st === 'completed').reduce((a, p) => a + (p.award?.amount || 0), 0);

    const rowAction = (p) => {
        if (p.st === 'review') {
            patchProj(p.ref, {
                st: 'open',
                log: [...(p.log || []), { ts: nowIso(), by: 'system', text: 'Marketplace Review approved the brief — the proof of availability & integrity checked out. Open for bids.' }],
                when: 'Just now',
            });
            notify(`${p.ref} approved — now open for ${applyWordFor(p.kind)}s (demo approval).`);
            act(`${p.ref} approved by Marketplace Review`);
        } else if (p.st === 'open') setTenderFor(p.ref);
        else if (p.st === 'delivered') setPayFor(p.ref);
        else setTrackFor(p.ref);
    };

    const ctaFor = (p) => {
        switch (p.st) {
            case 'review': return 'Simulate approval';
            case 'open': return `Tender box (${(p.bids || []).length})`;
            case 'awarded': case 'in_progress': return 'Track work';
            case 'delivered': return 'Sign off & pay';
            default: return 'Details';
        }
    };

    const tenderP = projs.find((p) => p.ref === tenderFor);
    const trackP = projs.find((p) => p.ref === trackFor);
    const payP = projs.find((p) => p.ref === payFor);
    const disputeP = projs.find((p) => p.ref === disputeFor);

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-doc" tone="orange" value={open.length} label="Open for bids" />
                <Metric icon="i-send" tone="purple" value={bidsPending} label={`Bids & ${applyWordFor('job')}s to review`} />
                <Metric icon="i-build" tone="green" value={running.length} label="Awarded & running" />
                <Metric icon="i-bank" tone="orange" value={fmtShort(paidOut)} label="Paid through wallets" />
            </div>

            <div className="panel">
                <div className="spread" style={{ marginBottom: 12 }}>
                    <h4 style={{ margin: 0 }}><Icon name="i-build" /> Projects & jobs this account posted</h4>
                    <button className="btn btn-or btn-sm" onClick={() => setWizard(true)}><Icon name="i-plus" /> Post a project or job</button>
                </div>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Brief</th><th>Kind</th><th>Budget</th><th>Bids</th><th>Stage</th><th>Next step</th><th /></tr></thead>
                        <tbody>
                        {mine.map((p) => {
                            const meta = projStageMeta(p.st);
                            const frozen = frozenProj(p);
                            return (
                                <tr key={p.ref}>
                                    <td><Link href={`/projects/${p.ref}`} className="linkish">{p.title}</Link><span className="tiny muted" style={{ display: 'block' }}>{p.ref} · {p.loc}{p.mine ? ' · posted by this account' : ''}</span></td>
                                    <td><span className={`status-pill ${p.kind === 'project' ? 'review' : 'req'}`}>{p.kind === 'project' ? 'Project tender' : 'Job'}</span></td>
                                    <td><b>{p.budget?.model === 'range' ? `${fmtShort(p.budget.min)}–${fmtShort(p.budget.max)}` : fmt(p.budget?.amount)}</b></td>
                                    <td>{(p.bids || []).length}{(p.bids || []).some((b) => b.state === 'pending') ? <span className="tiny muted"> · {(p.bids || []).filter((b) => b.state === 'pending').length} new</span> : null}</td>
                                    <td><span className={`status-pill ${frozen ? 'red' : meta.pill}`}>{frozen ? 'Frozen — dispute' : meta.label}</span></td>
                                    <td className="small muted">{projNextStep(p)}</td>
                                    <td><button className="btn btn-white btn-sm" onClick={() => rowAction(p)}>{ctaFor(p)}</button></td>
                                </tr>
                            );
                        })}
                        {!mine.length && <tr><td colSpan={7} className="small muted">Nothing posted yet — use “Post a project or job”.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="detail-grid" style={{ marginTop: 16 }}>
                <div className="panel">
                    <h4><Icon name="i-shield" /> How the tender route runs</h4>
                    <div className="stack small" style={{ color: '#3D4E58' }}>
                        <span><b>1. Post with proof</b> — work details, budget and proof of availability &amp; integrity (title deed, approved plan, budget proof). Review sees these first.</span>
                        <span><b>2. Open for bids</b> — approved briefs go public in Hire Professionals. Contractors tender with a price, a programme and their past works.</span>
                        <span><b>3. Award to the most competent</b> — every bid carries a competence score. You award; no money moves at award.</span>
                        <span><b>4. The winner becomes the boss</b> — on big projects they open roles under your project, engage crew, and pay the crew from their own wallet. You pay only at handover.</span>
                    </div>
                </div>
                <div className="panel">
                    <h4><Icon name="i-bank" /> Money rule on postings</h4>
                    <p className="small" style={{ color: '#3D4E58' }}>
                        Your wallet pays the awarded contractor only when you sign off the delivered work — never at award, never mid-build.
                        The platform deducts its 8% commission from the contractor&apos;s payout. Crew wages are the contractor&apos;s own cost.
                        If you dispute the work, every payment on the posting freezes until Super Admin resolves it.
                    </p>
                    <div className="fact-grid" style={{ marginTop: 12 }}>
                        <div className="fact"><span>At award</span><b>No money moves</b></div>
                        <div className="fact"><span>At handover</span><b>Owner wallet → contractor wallet</b></div>
                        <div className="fact"><span>Crew wages</span><b>Contractor&apos;s wallet</b></div>
                        <div className="fact"><span>Dispute</span><b>Everything freezes</b></div>
                    </div>
                </div>
            </div>

            <div className="notice" style={{ marginTop: 16 }}>
                <Icon name="i-bolt" />
                <span>Postings are stored in this browser and labelled “posted by this account”. Owner wallet balance: <b>{fmt(wallets.client.bal)}</b>.</span>
            </div>

            {wizard ? <PostWizard onClose={() => setWizard(false)} act={act} /> : null}
            {tenderP ? <TenderBox p={tenderP} onClose={() => setTenderFor(null)} act={act} /> : null}
            {trackP ? <OwnerTrack p={trackP} onClose={() => setTrackFor(null)} onPay={() => { setTrackFor(null); setPayFor(trackP.ref); }} onDispute={() => { setTrackFor(null); setDisputeFor(trackP.ref); }} act={act} /> : null}
            {payP ? <PayProjectModal p={payP} onClose={() => setPayFor(null)} act={act} /> : null}
            {disputeP ? <DisputeModal p={disputeP} onClose={() => setDisputeFor(null)} act={act} /> : null}
        </>
    );
}

function Metric({ icon, value, label }) {
    return (
        <div className="metric">
            <div className="m-ic" style={{ background: 'var(--or-soft)', color: 'var(--or-d)' }}><Icon name={icon} /></div>
            <b>{value}</b>
            <span>{label}</span>
        </div>
    );
}

/* ------------------------------ tender box ------------------------------- */

function TenderBox({ p, onClose, act }) {
    const { awardProj, notify } = useApp();
    const [confirmBid, setConfirmBid] = useState(null);
    const sorted = scoredBids(p);
    const best = recommendedBidRef(p);

    const award = (bid) => {
        const res = awardProj(p.ref, bid.ref);
        if (!res.ok) return notify(res.error);
        notify(`Awarded to ${bid.name} — no money moves at award${p.kind === 'project' ? '; the winner opens roles next' : ''}.`);
        act(`Award on ${p.ref} → ${bid.name}`);
        setConfirmBid(null);
        onClose();
    };

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Tender box">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 760, maxHeight: '86vh', overflowY: 'auto' }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Tender box · {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 2px' }}>{p.kind === 'project' ? 'Tenders received' : 'Applications received'}</h3>
                <p className="tiny muted" style={{ marginBottom: 12 }}>
                    {p.title} — {p.budget?.model === 'range' ? `your range ${fmt(p.budget.min)}–${fmt(p.budget.max)}` : `your budget ${fmt(p.budget?.amount)}`}.
                    Award to the most competent, not just the cheapest — the score helps.
                </p>

                {sorted.length === 0 && <div className="empty-state small">No bids yet. Approved briefs sit in the public market until professionals bid.</div>}

                <div className="stack">
                    {sorted.map((b) => {
                        const rec = b.ref === best;
                        return (
                            <div key={b.ref} className={`pj-bid ${rec ? 'rec' : ''}`}>
                                <div className="spread" style={{ alignItems: 'flex-start' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <b style={{ fontSize: 13.6 }}>{b.name}</b>
                                        <span className="row-wrap" style={{ gap: 6, marginTop: 3 }}>
                      <span className={`status-pill ${b.verified ? 'live' : 'pending'}`}>{b.verified ? 'Verified pro' : 'Unverified'}</span>
                      <span className="tiny muted"><Icon name="i-star" style={{ width: 12, height: 12, color: '#F59E0B' }} /> {b.rating ?? 4.5}</span>
                                            {rec && b.state === 'pending' ? <span className="status-pill review">Recommended — top competence</span> : null}
                                            {b.state === 'won' ? <span className="status-pill live">Awarded</span> : null}
                                            {b.state === 'lost' ? <span className="status-pill req">Not awarded</span> : null}
                    </span>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <b style={{ fontSize: 15 }}>{fmt(b.amount)}</b>
                                        <div className="tiny muted">{b.days ? `${b.days} day${b.days === 1 ? '' : 's'}` : 'programme on request'}</div>
                                    </div>
                                </div>
                                {b.plan ? <p className="tiny" style={{ margin: '8px 0 6px', color: '#3D4E58' }}>{b.plan}</p> : null}
                                <div className="row-wrap" style={{ gap: 8, alignItems: 'center' }}>
                                    <span className="pj-score"><span style={{ width: `${b.score}%` }} /></span>
                                    <span className="tiny muted">Competence {b.score}/100</span>
                                    {b.link ? <a className="linkish tiny" href={b.link} target="_blank" rel="noreferrer">past work <Icon name="i-arrow" style={{ width: 11, height: 11 }} /></a> : null}
                                    {b.state === 'pending' && p.st === 'open' ? (
                                        <button className="btn btn-or btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setConfirmBid(b)}><Icon name="i-check" /> Award {fmt(b.amount)}</button>
                                    ) : null}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flow-note" style={{ marginTop: 14 }}>
                    <Icon name="i-shield" />
                    <span>Awarding does not move money. You pay from your wallet only when the delivered work is signed off — and a dispute freezes everything.</span>
                </div>
            </div>

            {confirmBid ? (
                <div className="modal on" role="dialog" aria-modal="true" aria-label="Confirm award">
                    <div className="m-bg" onClick={() => setConfirmBid(null)} />
                    <div className="m-card" style={{ maxWidth: 440 }}>
                        <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20, margin: '0 0 8px' }}>Award to {confirmBid.name}?</h3>
                        <div className="ticket-stub">
                            <div className="sum-row"><span>{p.kind === 'project' ? 'Contract sum' : 'Agreed total'}</span><b>{fmt(confirmBid.amount)}</b></div>
                            <div className="sum-row"><span>Programme</span><b>{confirmBid.days ? `${confirmBid.days} days` : '—'}</b></div>
                            <div className="sum-row"><span>Money moves now</span><b>Nothing — KES 0</b></div>
                            <div className="sum-row"><span>You pay</span><b>At handover, from your wallet</b></div>
                        </div>
                        {p.kind === 'project' ? (
                            <p className="tiny muted" style={{ marginTop: 8 }}>
                                {confirmBid.name.split('—')[0].trim()} becomes the main contractor: they will open roles under this project for the
                                parts they cannot handle alone, engage the crew, and pay the crew from their own wallet.
                            </p>
                        ) : null}
                        <div className="spread" style={{ marginTop: 14 }}>
                            <button className="btn btn-white btn-sm" onClick={() => setConfirmBid(null)}>Not yet</button>
                            <button className="btn btn-or btn-sm" onClick={() => award(confirmBid)}><Icon name="i-check" /> Award &amp; notify</button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

/* ----------------------------- owner track ------------------------------- */

function OwnerTrack({ p, onClose, onPay, onDispute }) {
    const frozen = frozenProj(p);
    const done = (p.milestones || []).filter((x) => x.state === 'done').length;
    const total = (p.milestones || []).length || 1;
    const pay = projectPay(p);
    const crew = p.crew || [];
    const due = crewDue(p);

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Track posting">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 700, maxHeight: '86vh', overflowY: 'auto' }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">{p.kind === 'project' ? 'Project' : 'Job'} · {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20, margin: '4px 0 2px' }}>{p.title}</h3>
                <p className="tiny muted" style={{ marginBottom: 10 }}>Awarded to <b>{p.award?.winner}</b> at {fmt(p.award?.amount)} — you track every update here and pay only at sign-off.</p>

                {frozen && (
                    <div className="sv-frozen big">
                        <Icon name="i-shield" />
                        <span><b>Dispute {p.dispute.ref} open — {p.dispute.state}.</b> No cash flow proceeds on this posting: not your payout, not the crew wages. Super Admin decides.</span>
                    </div>
                )}

                <div className="sv-progress"><span style={{ width: `${Math.round((done / total) * 100)}%` }} /></div>
                <div className="stack" style={{ marginTop: 10 }}>
                    {(p.milestones || []).map((x, i) => (
                        <div key={x.key} className={`sv-ms ${x.state}`} style={{ opacity: x.state === 'todo' ? 0.55 : 1 }}>
                            <span className={`sv-ms-dot ${x.state}`}>{x.state === 'done' ? '✓' : i + 1}</span>
                            <span style={{ flex: 1 }}>
                <b>{x.label}</b>
                                {x.note ? <span className="tiny muted" style={{ display: 'block' }}>{x.note}</span> : null}
              </span>
                            <span className={`status-pill ${x.state === 'done' ? 'done' : x.state === 'active' ? 'prog' : 'req'}`}>
                {x.state === 'done' ? 'Done' : x.state === 'active' ? 'In progress' : 'Queued'}
              </span>
                        </div>
                    ))}
                </div>

                {p.kind === 'project' && crew.length > 0 && (
                    <>
                        <h4 style={{ margin: '16px 0 8px' }}><Icon name="i-users" /> Crew on site — engaged by {p.award?.winner?.split('—')[0]?.trim()}</h4>
                        <div className="table-scroll">
                            <table className="tbl">
                                <thead><tr><th>Worker</th><th>Role</th><th>Wages</th><th>Settled</th></tr></thead>
                                <tbody>
                                {crew.map((c) => (
                                    <tr key={c.id}>
                                        <td><b>{c.name}</b></td>
                                        <td className="small">{c.roleTitle}</td>
                                        <td>{fmt(c.amount)}<span className="tiny muted" style={{ display: 'block' }}>{c.detail}</span></td>
                                        <td><span className={`status-pill ${c.state === 'paid' ? 'done' : 'pending'}`}>{c.state === 'paid' ? `Paid — ${fmt(c.paidTotal)}` : 'Due'}</span></td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="tiny muted" style={{ marginTop: 6 }}>
                            Wages are the contractor&apos;s own cost — paid from their wallet{due ? `. Currently due: ${fmt(due)}` : ' — all settled so far'}. You never pay the crew directly.
                        </p>
                    </>
                )}

                {p.st === 'delivered' && !frozen ? (
                    <div className="notice green" style={{ marginTop: 14 }}>
                        <Icon name="i-check" />
                        <span>All milestones are done and {p.award?.winner} has handed over. Inspect the work, then sign off &amp; pay {fmt(pay.amount)} from your wallet.</span>
                    </div>
                ) : null}

                {['awarded', 'in_progress', 'delivered'].includes(p.st) && !frozen && (
                    <div className="row-wrap" style={{ marginTop: 14 }}>
                        {p.st === 'delivered'
                            ? <button className="btn btn-or btn-sm" onClick={onPay}><Icon name="i-wallet" /> Sign off &amp; pay {fmt(pay.amount)}</button>
                            : <button className="btn btn-white btn-sm" onClick={onDispute}><Icon name="i-shield" /> Open a dispute — freeze all payments</button>}
                    </div>
                )}

                <h4 style={{ margin: '16px 0 8px' }}><Icon name="i-clock" /> Activity</h4>
                <div className="sv-log">
                    {[...(p.log || [])].reverse().map((e, i) => (
                        <div key={i} className={`sv-log-row ${e.by}`}>
                            <span className={`sv-log-dot ${e.by === 'owner' ? 'client' : e.by === 'contractor' ? 'provider' : e.by}`} />
                            <span className="small" style={{ flex: 1 }}>{e.text}</span>
                            <span className="tiny muted">{fmtWhen(e.ts)}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* --------------------------- pay & dispute ------------------------------- */

function PayProjectModal({ p, onClose, act }) {
    const { payProjectFromWallet, topUpWallet, notify, wallets } = useApp();
    const [err, setErr] = useState('');
    const pay = projectPay(p);
    const bal = wallets.client.bal;
    const short = pay.amount - bal;

    const go = () => {
        const res = payProjectFromWallet(p.ref);
        if (!res.ok) return setErr(res.error);
        notify(`Paid — KES ${Number(res.amount).toLocaleString('en-KE')} moved to ${p.award?.winner}'s wallet. Posting complete.`);
        act(`Sign-off payment on ${p.ref}`);
        onClose();
    };

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Sign off and pay">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 470 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Final checkout · {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>Sign off &amp; pay — wallet to wallet</h3>
                <div className="ticket-stub">
                    <div className="sum-row"><span>{p.kind === 'project' ? 'Contract sum' : 'Agreed total'}</span><b>{fmt(pay.amount)}</b></div>
                    <div className="sum-row"><span>From your wallet</span><b>− {fmt(pay.amount)}</b></div>
                    <div className="sum-row"><span>To {p.award?.winner}&apos;s wallet</span><b>+ {fmt(pay.net)}</b></div>
                    <div className="sum-row"><span>Platform commission (8%)</span><b>{fmt(pay.commission)}</b></div>
                    <div className="sum-row"><span>Wallet balance after</span><b>{fmt(Math.max(0, bal - pay.amount))}</b></div>
                </div>
                {short > 0 && (
                    <div className="notice" style={{ marginTop: 12 }}>
                        <Icon name="i-info" />
                        <span>Your wallet is short by {fmt(short)}. Top up the demo wallet to complete the checkout.</span>
                        <div style={{ marginTop: 8 }}>
                            <button className="btn btn-or btn-sm" onClick={() => topUpWallet('client', Math.ceil(short / 100000) * 100000)}><Icon name="i-plus" /> Top up {fmt(Math.ceil(short / 100000) * 100000)}</button>
                        </div>
                    </div>
                )}
                <p className="tiny muted" style={{ marginTop: 10 }}>
                    By signing off you confirm the delivered work matches the brief. If anything is wrong, cancel here and open a dispute instead —
                    a dispute freezes every payment on this posting until Super Admin resolves it.
                </p>
                {err ? <p className="small" style={{ color: '#B42318' }}><Icon name="i-info" /> {err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Not yet</button>
                    <button className="btn btn-or btn-sm" onClick={go} disabled={short > 0}><Icon name="i-shield" /> Pay {fmt(pay.amount)} from wallet</button>
                </div>
            </div>
        </div>
    );
}

function DisputeModal({ p, onClose, act }) {
    const { openProjDispute, notify } = useApp();
    const [reason, setReason] = useState(DISPUTE_REASONS[0]);
    const [detail, setDetail] = useState('');
    const [err, setErr] = useState('');
    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Open a dispute on a posting">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 480 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">{p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 6px' }}>Open a dispute</h3>
                <p className="small muted" style={{ marginTop: 0 }}>
                    Tell Super Admin what went wrong. Opening a dispute freezes this posting — the contractor&apos;s payout AND the crew wages
                    already due stay locked until the case is resolved and both parties are satisfied.
                </p>
                <div className="form-grid">
                    <div className="field full">
                        <label>What is the problem?</label>
                        <select value={reason} onChange={(e) => setReason(e.target.value)}>
                            {DISPUTE_REASONS.map((r) => <option key={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="field full">
                        <label>Explain what happened</label>
                        <textarea rows={4} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="What was awarded, what was delivered, what is wrong…" />
                    </div>
                </div>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (detail.trim().length < 12) return setErr('Give Super Admin enough detail to judge the case (at least 12 characters).');
                        openProjDispute({ projRef: p.ref, reason, detail: detail.trim() });
                        notify(`Dispute opened on ${p.ref} — every payment on the posting is frozen.`);
                        act(`Dispute opened on ${p.ref}`);
                        onClose();
                    }}><Icon name="i-flag" /> Freeze &amp; open dispute</button>
                </div>
            </div>
        </div>
    );
}

/* =============================== wizard ================================== */

function PostWizard({ onClose, act }) {
    const { addProj, notify } = useApp();
    const [step, setStep] = useState(0);
    const [d, setD] = useState(emptyDraft);
    const [err, setErr] = useState('');
    const [customScope, setCustomScope] = useState('');
    const set = (patch) => { setD((v) => ({ ...v, ...patch })); setErr(''); };
    const trade = PROJECT_TRADES[d.trade];
    const docCount = d.proof.docs.filter((x) => x.title).length + d.proof.photos.length;

    const validate = () => {
        if (step === 0) {
            if (!d.kind) return 'Choose what this is — a one-off job or a project that goes the full tender route.';
            if (!d.trade) return 'Pick the trade so the right professionals see the brief.';
        }
        if (step === 1) {
            if (d.title.trim().length < 8) return 'Write a brief title professionals will recognise (at least 8 characters).';
            if (!d.loc.trim()) return 'Enter the location — most crews price mobilisation by it.';
            if (d.brief.trim().length < 30) return 'Describe the work in at least 30 characters — scope, site conditions, what the winner must deliver.';
            if (!d.scope.length) return 'Add at least one scope item so bidders can price line by line.';
            if (!d.duration.trim()) return 'Give an expected duration.';
        }
        if (step === 2) {
            if (d.budget.model === 'fixed') {
                if (!d.budget.amount || Number(d.budget.amount) <= 0) return 'Enter the fixed budget — Review rejects briefs without a figure.';
            } else if (!d.budget.min || !d.budget.max || Number(d.budget.max) <= Number(d.budget.min)) {
                return 'Enter a budget range with a maximum above the minimum.';
            }
            if (!d.closeOn.trim()) return 'Set a closing date for the tender.';
        }
        if (step === 3) {
            if (docCount === 0) return 'Add at least one proof document — a title/mandate, an approved plan or a budget proof. Review checks availability & integrity.';
            const bad = d.proof.docs.find((x) => (x.title || x.note) && !x.title);
            if (bad) return 'Each proof document needs a title — fill the row or clear it.';
            if (!d.proof.commitment) return 'Confirm the availability & integrity declaration — it is what Review checks first.';
        }
        return '';
    };

    const next = () => {
        const v = validate();
        if (v) return setErr(v);
        setErr('');
        setStep((s) => Math.min(s + 1, WIZ_STEPS.length - 1));
    };
    const back = () => { setErr(''); setStep((s) => Math.max(s - 1, 0)); };

    const submit = () => {
        const v = validate();
        if (v) return setErr(v);
        const clean = {
            ...d,
            budget: {
                model: d.budget.model,
                min: Number(d.budget.min) || 0,
                max: Number(d.budget.max) || 0,
                amount: Number(d.budget.amount) || 0,
            },
            proof: { ...d.proof, docs: d.proof.docs.filter((x) => x.title) },
        };
        const posting = buildProjListing({ ...clean, ref: makeRef(d.kind === 'project' ? 'PR' : 'JB') });
        addProj(posting);
        notify(`${posting.ref} submitted to Marketplace Review — proof of availability & integrity checks first (demo).`);
        act(`${posting.ref} “${posting.title}” posted for review`);
        onClose();
    };

    const toggleScope = (s) => setD((v) => ({ ...v, scope: v.scope.includes(s) ? v.scope.filter((x) => x !== s) : [...v.scope, s] }));
    const addCustomScope = () => {
        const s = customScope.trim();
        if (!s) return;
        if (!d.scope.includes(s)) set({ scope: [...d.scope, s] });
        setCustomScope('');
    };
    const setDoc = (i, patch) => setD((v) => ({ ...v, proof: { ...v.proof, docs: v.proof.docs.map((x, xi) => (xi === i ? { ...x, ...patch } : x)) } }));
    const addDoc = () => set({ proof: { ...d.proof, docs: [...d.proof.docs, { title: '', note: '' }] } });
    const removeDoc = (i) => set({ proof: { ...d.proof, docs: d.proof.docs.filter((_, xi) => xi !== i) } });
    const togglePhoto = (url) => setD((v) => ({ ...v, proof: { ...v.proof, photos: v.proof.photos.includes(url) ? v.proof.photos.filter((x) => x !== url) : [...v.proof.photos, url] } }));

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Post a project or job wizard">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card wiz-card">
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>

                <span className="eyebrow">Provider Hub · Projects &amp; jobs</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 23, margin: '4px 0 2px' }}>Need professionals? Post the work</h3>
                <p className="tiny muted" style={{ marginBottom: 12 }}>State what you need and prove the site is real — nothing opens for bids before Marketplace Review.</p>

                <div className="wiz-steps">
                    {WIZ_STEPS.map((label, i) => (
                        <button key={label} className={`wiz-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => { if (i < step) { setStep(i); setErr(''); } }}>
                            <span>{i < step ? '✓' : i + 1}</span>{label}
                        </button>
                    ))}
                </div>

                {step === 0 && (
                    <>
                        <div className="type-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                            {[['job', 'i-tool'], ['project', 'i-build']].map(([k, ic]) => (
                                <button key={k} className={`wiz-type ${d.kind === k ? 'on' : ''}`} onClick={() => set({ kind: k })}>
                                    <span className="wiz-type-head"><Icon name={ic} /> {k === 'job' ? 'A job — direct engagement' : 'A project — full tender route'}</span>
                                    <span className="tiny muted">{k === 'job'
                                        ? 'Smaller, one-off work. Professionals apply individually with a bid; you award one applicant who does the work and is paid at sign-off.'
                                        : 'A scoped build. Contractors tender; you award to the most competent; the winner opens roles under the project, engages and pays a crew, and you pay the winner at handover.'}</span>
                                    <span className="row-wrap" style={{ gap: 6, marginTop: 4 }}>
                    <span className="status-pill req">{k === 'job' ? 'Applications · single award' : 'Tender · bid · award · roles'}</span>
                  </span>
                                </button>
                            ))}
                        </div>
                        <div className="divider" style={{ margin: '14px 0' }} />
                        <b className="small">Trade</b>
                        <div className="type-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', marginTop: 8 }}>
                            {PROJECT_TRADE_KEYS.map((k) => {
                                const t = PROJECT_TRADES[k];
                                return (
                                    <button key={k} className={`wiz-type ${d.trade === k ? 'on' : ''}`} onClick={() => set({ trade: k })}>
                                        <span className="wiz-type-head"><Icon name={t.icon} /> {t.name}</span>
                                        <span className="tiny muted">{t.blurb}</span>
                                        <span className="row-wrap" style={{ gap: 6, marginTop: 4 }}>
                      <span className="status-pill req">{t.duration}</span>
                      <span className={`status-pill ${t.risk === 'High' ? 'red' : t.risk === 'Medium' ? 'pending' : 'live'}`}>{t.risk} risk</span>
                    </span>
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}

                {step === 1 && trade && (
                    <>
                        <div className="form-grid">
                            <div className="field full"><label>{d.kind === 'project' ? 'Project title' : 'Job title'}</label><input value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Two-shop arcade — foundation to roof, Nakuru" /></div>
                            <div className="field"><label>Location</label><input value={d.loc} onChange={(e) => set({ loc: e.target.value })} placeholder="e.g. Nakuru town, Milimani" /></div>
                            <div className="field"><label>Expected duration</label><input value={d.duration} onChange={(e) => set({ duration: e.target.value })} placeholder={trade.duration} /></div>
                            <div className="field full">
                                <label>Work details — what needs doing</label>
                                <textarea rows={4} value={d.brief} onChange={(e) => set({ brief: e.target.value })} placeholder="Scope, site conditions, access, what the winner must deliver, what you provide…" />
                            </div>
                        </div>
                        <div className="divider" />
                        <b className="small">Scope items — bidders price these line by line</b>
                        <div className="l-chips" style={{ marginTop: 8 }}>
                            {(SCOPE_SUGGESTIONS[d.trade] || []).map((s) => (
                                <button key={s} className={`chip ${d.scope.includes(s) ? 'on' : ''}`} onClick={() => toggleScope(s)} style={d.scope.includes(s) ? { background: 'var(--or-soft)', borderColor: 'var(--or-d)', color: 'var(--or-d)' } : null}>{s}</button>
                            ))}
                        </div>
                        <div className="row-wrap" style={{ marginTop: 10 }}>
                            <input style={{ maxWidth: 260 }} value={customScope} onChange={(e) => setCustomScope(e.target.value)} placeholder="Add your own scope item" />
                            <button className="btn btn-white btn-sm" onClick={addCustomScope} type="button"><Icon name="i-plus" /> Add</button>
                            {d.scope.length ? <span className="tiny muted">{d.scope.length} selected</span> : null}
                        </div>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div className="row-wrap" style={{ gap: 8, marginBottom: 12 }}>
                            <button className={`btn btn-sm ${d.budget.model === 'fixed' ? 'btn-or' : 'btn-white'}`} onClick={() => set({ budget: { ...d.budget, model: 'fixed' } })}>Fixed budget</button>
                            <button className={`btn btn-sm ${d.budget.model === 'range' ? 'btn-or' : 'btn-white'}`} onClick={() => set({ budget: { ...d.budget, model: 'range' } })}>Budget range</button>
                        </div>
                        <div className="form-grid">
                            {d.budget.model === 'fixed' ? (
                                <div className="field"><label>Budget (KES)</label><input type="number" value={d.budget.amount} onChange={(e) => set({ budget: { ...d.budget, amount: e.target.value } })} placeholder="e.g. 980000" /><span className="hint">Bidders tender at or under this figure.</span></div>
                            ) : (
                                <>
                                    <div className="field"><label>Minimum (KES)</label><input type="number" value={d.budget.min} onChange={(e) => set({ budget: { ...d.budget, min: e.target.value } })} placeholder="e.g. 1200000" /></div>
                                    <div className="field"><label>Maximum (KES)</label><input type="number" value={d.budget.max} onChange={(e) => set({ budget: { ...d.budget, max: e.target.value } })} placeholder="e.g. 1600000" /></div>
                                </>
                            )}
                            <div className="field"><label>Tender / applications close on</label><input type="date" value={d.closeOn} onChange={(e) => set({ closeOn: e.target.value })} /></div>
                            <div className="field full">
                                <label>Payment rule</label>
                                <input value="Full payment at sign-off — owner wallet pays the contractor wallet. No money moves at award." readOnly />
                                <span className="hint">This is the Suparmall rule for postings — it is what makes professionals trust the brief.</span>
                            </div>
                        </div>
                        <div className="flow-note" style={{ marginTop: 14 }}>
                            <Icon name="i-shield" />
                            <span>Nothing is paid when you award. You pay in full only when the delivered work is signed off — and any dispute freezes the payout.</span>
                        </div>
                    </>
                )}

                {step === 3 && trade && (
                    <>
                        <b className="small">Proof of availability &amp; integrity</b>
                        <p className="tiny muted" style={{ margin: '4px 0 10px' }}>{trade.proofHint}</p>
                        <div className="stack">
                            {d.proof.docs.map((x, i) => (
                                <div key={i} className="sv-link-row">
                                    <div className="form-grid" style={{ flex: 1 }}>
                                        <div className="field"><label>Document</label><input value={x.title} onChange={(e) => setDoc(i, { title: e.target.value })} placeholder="e.g. Title deed — LR 209/45871" /></div>
                                        <div className="field full"><label>What it proves (optional)</label><input value={x.note} onChange={(e) => setDoc(i, { note: e.target.value })} placeholder="e.g. Registry search verified 20 Oct" /></div>
                                    </div>
                                    <button className="x-btn sv-link-x" onClick={() => removeDoc(i)} aria-label="Remove document"><Icon name="i-x" /></button>
                                </div>
                            ))}
                        </div>
                        <div className="row-wrap" style={{ marginTop: 10 }}>
                            <button className="btn btn-white btn-sm" onClick={addDoc} type="button"><Icon name="i-plus" /> Add a document</button>
                        </div>
                        <div className="divider" style={{ margin: '14px 0' }} />
                        <b className="small">Site / work photos</b>
                        <span className="tiny muted" style={{ marginLeft: 8 }}>show the real site or workspace</span>
                        <div className="cover-grid" style={{ marginTop: 8 }}>
                            {PROJECT_PHOTO_POOL.map((url) => (
                                <button key={url} className={`cover ${d.proof.photos.includes(url) ? 'on' : ''}`} onClick={() => togglePhoto(url)}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt="Site photo option" />
                                    {d.proof.photos.includes(url) ? <span className="sv-photo-tick">✓</span> : null}
                                </button>
                            ))}
                        </div>
                        <label className="terms-check" style={{ marginTop: 14 }}>
                            <input type="checkbox" checked={d.proof.commitment} onChange={(e) => set({ proof: { ...d.proof, commitment: e.target.checked } })} />
                            <span>I confirm the site/funds described are real and available, and I accept that Suparmall Review verifies this proof before the brief opens for bids.</span>
                        </label>
                        <div className={`notice ${docCount > 0 ? 'green' : ''}`} style={{ marginTop: 12 }}>
                            <Icon name={docCount > 0 ? 'i-check' : 'i-info'} />
                            <span>{docCount} proof item{docCount === 1 ? '' : 's'} added — at least one document or photo is required before submit.</span>
                        </div>
                    </>
                )}

                {step === 4 && (
                    <>
                        <div className="ticket-stub">
                            <div className="sum-row"><span>Type</span><b>{d.kind === 'project' ? 'Project — full tender route' : 'Job — direct engagement'}</b></div>
                            <div className="sum-row"><span>Trade</span><b>{trade?.name || '—'}</b></div>
                            <div className="sum-row"><span>Title</span><b>{d.title || '—'}</b></div>
                            <div className="sum-row"><span>Location · duration</span><b>{d.loc || '—'} · {d.duration || '—'}</b></div>
                            <div className="sum-row"><span>Budget</span><b>{d.budget.model === 'range' ? `${fmt(d.budget.min)}–${fmt(d.budget.max)}` : fmt(d.budget.amount)}</b></div>
                            <div className="sum-row"><span>Closes</span><b>{d.closeOn || '—'}</b></div>
                            <div className="sum-row"><span>Scope items</span><b>{d.scope.length}</b></div>
                            <div className="sum-row"><span>Proof</span><b>{d.proof.docs.filter((x) => x.title).length} docs · {d.proof.photos.length} photos</b></div>
                        </div>
                        <div className="divider" />
                        <b className="small">What happens after submit</b>
                        <div className="stack small" style={{ marginTop: 8, color: '#3D4E58' }}>
                            <span><b>1. Review</b> — Marketplace Review checks the brief and the proof of availability &amp; integrity. {d.kind === 'project' ? 'High-value builds get the strictest check.' : 'Job briefs are checked within a working day.'}</span>
                            <span><b>2. Public &amp; open for bids</b> — approved briefs appear in Hire Professionals; professionals {d.kind === 'project' ? 'tender with price, programme and past works' : 'apply with a bid and their experience'}.</span>
                            <span><b>3. You award</b> — competence scores help, you decide. No money moves.</span>
                            {d.kind === 'project'
                                ? <span><b>4. The winner runs it</b> — they open roles, engage crew and pay wages from their wallet; you track everything and pay the contract sum at handover.</span>
                                : <span><b>4. Work &amp; payment</b> — the winner delivers; you sign off and pay from your wallet.</span>}
                        </div>
                        <div className="flow-note" style={{ marginTop: 14 }}>
                            <Icon name="i-shield" />
                            <span>Milestones {d.kind === 'project' ? '(mobilisation → structure → finishes → handover)' : '(orientation → delivery → sign-off)'} are created automatically so progress is tracked on both sides.</span>
                        </div>
                    </>
                )}

                {err ? <p className="small" style={{ color: '#B42318', marginTop: 10 }}><Icon name="i-info" /> {err}</p> : null}

                <div className="spread" style={{ marginTop: 16 }}>
                    <button className="btn btn-white btn-sm" onClick={back} disabled={step === 0}><Icon name="i-arrow" style={{ transform: 'rotate(180deg)' }} /> Back</button>
                    {step < WIZ_STEPS.length - 1
                        ? <button className="btn btn-or btn-sm" onClick={next}>Continue <Icon name="i-arrow" /></button>
                        : <button className="btn btn-or btn-sm" onClick={submit}><Icon name="i-check" /> Submit for review</button>}
                </div>
            </div>
        </div>
    );
}

/* =========================== contractor desk ============================= */

function ContractorDesk({ act }) {
    const { projs, wallets, topUpWallet, postProjMilestone, payCrewFromWallet, notify } = useApp();
    const [noteFor, setNoteFor] = useState(null);
    const [note, setNote] = useState('');
    const [roleFor, setRoleFor] = useState(null);
    const [payErr, setPayErr] = useState({});

    /* Postings awarded to a bid sent by this account. */
    const mine = useMemo(() => projs.filter((p) => {
        if (!p.award) return false;
        const bid = (p.bids || []).find((b) => b.ref === p.award.bidRef);
        return !!bid?.mine;
    }), [projs]);
    const active = mine.filter((p) => ['awarded', 'in_progress'].includes(p.st));
    const due = mine.reduce((a, p) => a + crewDue(p), 0);
    const paid = mine.reduce((a, p) => a + crewPaidTotal(p), 0);
    const contractValue = active.reduce((a, p) => a + (p.award?.amount || 0), 0);

    const markDone = (p) => {
        const res = postProjMilestone(p.ref, note.trim());
        if (!res.ok) return notify(res.error);
        setNote(''); setNoteFor(null);
        notify(res.delivered ? `${p.ref} delivered — ${p.owner} can now sign off & pay.` : 'Milestone update posted.');
        act(res.delivered ? `${p.ref} marked delivered` : `Milestone update on ${p.ref}`);
    };

    const payCrew = (p, c) => {
        const res = payCrewFromWallet(p.ref, c.id);
        if (!res.ok) { setPayErr((e) => ({ ...e, [c.id]: res.error })); return; }
        setPayErr((e) => ({ ...e, [c.id]: '' }));
        notify(`Paid ${fmt(res.amount)} to ${c.name} from the wallet — recorded on ${p.ref}.`);
        act(`Crew payment on ${p.ref} → ${c.name}`);
    };

    if (!mine.length) {
        return (
            <div className="panel">
                <h4><Icon name="i-build" /> Contractor desk</h4>
                <p className="small muted">
                    When a tender you sent wins an award, the project lands here — you become “the new boss”: you open roles under the
                    project for the work you cannot handle alone, engage crew from the applicants, pay their wages from your wallet, and
                    receive the owner&apos;s payment at handover.
                </p>
                <Link className="btn btn-or btn-sm" href="/markets/professionals" style={{ marginTop: 8 }}>Find tenders to bid on <Icon name="i-arrow" /></Link>
            </div>
        );
    }

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-build" tone="orange" value={active.length} label="Projects you run" />
                <Metric icon="i-bank" tone="purple" value={fmtShort(contractValue)} label="Contract value running" />
                <Metric icon="i-users" tone="green" value={fmtShort(due)} label="Crew wages due" />
                <Metric icon="i-wallet" tone="orange" value={fmtShort(wallets.provider.bal)} label="Contractor wallet" />
            </div>

            <div className="notice" style={{ marginBottom: 14 }}>
                <Icon name="i-shield" />
                <span>You are paid by the owner at handover — the crew is paid by you. Pay wages from your wallet as phases complete;
        if the owner disputes the work, wages freeze with everything else until Super Admin resolves it.</span>
            </div>

            {mine.map((p) => {
                const frozen = frozenProj(p);
                const dueWages = crewDue(p);
                return (
                    <div className="panel" key={p.ref} style={{ marginBottom: 18 }}>
                        <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 10 }}>
                            <div>
                                <span className="eyebrow">{p.kind === 'project' ? 'Project you run' : 'Job awarded to you'} · {p.ref}</span>
                                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20, margin: '4px 0 2px' }}><Icon name="i-build" /> {p.title}</h3>
                                <p className="tiny muted" style={{ margin: 0 }}>Owner: {p.owner} · awarded at <b>{fmt(p.award?.amount)}</b> · <Link className="linkish" href={`/projects/${p.ref}`}>public page</Link></p>
                            </div>
                            <span className={`status-pill ${frozen ? 'red' : projStageMeta(p.st).pill}`}>{frozen ? 'Frozen — dispute' : projStageMeta(p.st).label}</span>
                        </div>

                        {frozen && (
                            <div className="sv-frozen big">
                                <Icon name="i-shield" />
                                <span><b>Dispute {p.dispute.ref} open — {p.dispute.state}.</b> Every payment on this posting is frozen: your wages due ({fmt(dueWages)}) and the owner payout alike. Super Admin decides.</span>
                            </div>
                        )}

                        <MilestoneDots p={p} />

                        {(() => {
                            const activeMs = (p.milestones || []).find((x) => x.state === 'active');
                            if (!activeMs) {
                                if (p.st === 'delivered') return <div className="sv-quote-line"><Icon name="i-clock" /> Delivered — waiting for {p.owner} to sign off &amp; pay {fmt(projectPay(p).amount)}.</div>;
                                return null;
                            }
                            return (
                                <>
                                    <div className="sv-ms-active"><b>{activeMs.label}</b><span className="tiny muted">current milestone</span></div>
                                    {noteFor === p.ref ? (
                                        <div className="sv-note-box">
                                            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did your crew complete? The owner sees this verbatim." />
                                            <div className="row-wrap" style={{ marginTop: 6 }}>
                                                <button className="btn btn-or btn-sm" onClick={() => markDone(p)}>Post &amp; mark done</button>
                                                <button className="btn btn-white btn-sm" onClick={() => { setNoteFor(null); setNote(''); }}>Cancel</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="kb-actions">
                                            <button className="btn btn-or btn-sm" onClick={() => { setNoteFor(p.ref); setNote(''); }}><Icon name="i-check" /> Mark milestone done</button>
                                        </div>
                                    )}
                                </>
                            );
                        })()}

                        {p.kind === 'project' && (
                            <>
                                <div className="spread" style={{ margin: '16px 0 8px' }}>
                                    <h4 style={{ margin: 0 }}><Icon name="i-users" /> Roles under this project — your crew hiring</h4>
                                    {!frozen && ['awarded', 'in_progress'].includes(p.st) && (
                                        <button className="btn btn-or btn-sm" onClick={() => setRoleFor(p.ref)}><Icon name="i-plus" /> Open a role</button>
                                    )}
                                </div>
                                <p className="tiny muted" style={{ marginTop: -2 }}>You cannot build it alone — list the roles you need under the project. Professionals apply; you engage the ones you want and pay them from your wallet.</p>
                                <div className="stack" style={{ marginTop: 8 }}>
                                    {(p.roles || []).map((r) => {
                                        const left = seatsLeftOf(r);
                                        return (
                                            <div key={r.id} className="pj-role-card">
                                                <div className="spread" style={{ alignItems: 'flex-start' }}>
                                                    <div>
                                                        <b style={{ fontSize: 13.4 }}>{r.title}</b>
                                                        <span className="tiny muted" style={{ display: 'block' }}>{r.trade} · {r.seats > 1 ? `${r.seats} seats` : '1 seat'} · {fmt(r.payAmount)} {String(r.payModel || '').toLowerCase()}{r.note ? ` — ${r.note}` : ''}</span>
                                                    </div>
                                                    <span className={`status-pill ${r.status === 'open' ? 'live' : 'prog'}`}>{r.status === 'open' ? (left < r.seats ? `Open — ${left} seat${left === 1 ? '' : 's'} left` : 'Open') : 'Filled'}</span>
                                                </div>
                                                {(r.applicants || []).length > 0 && (
                                                    <div className="stack" style={{ marginTop: 8 }}>
                                                        {r.applicants.map((a) => (
                                                            <div key={a.id} className="pj-applicant">
                                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                                    <b className="small">{a.name}</b>
                                                                    <span className="row-wrap" style={{ gap: 6, marginLeft: 8 }}>
                                    <span className={`status-pill ${a.verified ? 'live' : 'pending'}`}>{a.verified ? 'Verified' : 'Unverified'}</span>
                                    <span className="tiny muted"><Icon name="i-star" style={{ width: 12, height: 12, color: '#F59E0B' }} /> {a.rating ?? 4.5}</span>
                                  </span>
                                                                    {a.cv ? <span className="tiny muted" style={{ display: 'block' }}>{a.cv}</span> : null}
                                                                </div>
                                                                <b style={{ flexShrink: 0 }}>{fmt(a.bid)}</b>
                                                                {a.state === 'pending' ? (
                                                                    <span className="row-wrap" style={{ flexShrink: 0 }}>
                                    <EngageBtn p={p} r={r} a={a} act={act} />
                                    <DeclineBtn p={p} r={r} a={a} />
                                  </span>
                                                                ) : (
                                                                    <span className={`status-pill ${a.state === 'engaged' ? 'done' : 'req'}`}>{a.state === 'engaged' ? 'On the crew' : 'Declined'}</span>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {r.status === 'open' && !(r.applicants || []).length ? <div className="tiny muted" style={{ marginTop: 6 }}>Applications open — professionals apply from the project&apos;s public page.</div> : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {(p.crew || []).length > 0 && (
                            <>
                                <h4 style={{ margin: '16px 0 8px' }}><Icon name="i-wallet" /> Crew payments — from your wallet</h4>
                                <div className="table-scroll">
                                    <table className="tbl">
                                        <thead><tr><th>Worker</th><th>Role</th><th>Wages</th><th>State</th><th /></tr></thead>
                                        <tbody>
                                        {p.crew.map((c) => (
                                            <tr key={c.id}>
                                                <td><b>{c.name}</b></td>
                                                <td className="small">{c.roleTitle}<span className="tiny muted" style={{ display: 'block' }}>{c.detail}</span></td>
                                                <td><b>{fmt(c.amount)}</b>{c.paidTotal ? <span className="tiny muted" style={{ display: 'block' }}>{fmt(c.paidTotal)} settled</span> : null}</td>
                                                <td><span className={`status-pill ${c.state === 'paid' ? 'done' : 'pending'}`}>{c.state === 'paid' ? 'Settled' : 'Due'}</span></td>
                                                <td>
                                                    {c.state === 'due' ? (
                                                        <>
                                                            <button className="btn btn-or btn-sm" disabled={frozen} onClick={() => payCrew(p, c)}><Icon name="i-wallet" /> Pay {fmt(c.amount)}</button>
                                                            {payErr[c.id] ? <span className="tiny" style={{ color: '#B42318', display: 'block', marginTop: 4 }}>{payErr[c.id]}</span> : null}
                                                        </>
                                                    ) : <span className="tiny muted">Paid {fmtWhen(c.lastPaid)}</span>}
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                                {dueWages > 0 && <p className="tiny muted" style={{ marginTop: 6 }}>Wages due now: <b>{fmt(dueWages)}</b>. Wallet balance: <b>{fmt(wallets.provider.bal)}</b>.{!frozen && wallets.provider.bal < dueWages ? ' Short — top up below.' : ''}</p>}
                            </>
                        )}

                        <div className="detail-grid" style={{ marginTop: 16 }}>
                            <div className="panel" style={{ margin: 0 }}>
                                <h4 style={{ marginTop: 0 }}><Icon name="i-bank" /> Your payment comes from {p.owner}</h4>
                                <div className="ticket-stub">
                                    <div className="sum-row"><span>Contract sum at handover</span><b>{fmt(projectPay(p).amount)}</b></div>
                                    <div className="sum-row"><span>Platform commission (8%)</span><b>− {fmt(projectPay(p).commission)}</b></div>
                                    <div className="sum-row"><span>You receive in your wallet</span><b>{fmt(projectPay(p).net)}</b></div>
                                    <div className="sum-row"><span>Crew cost so far</span><b>{fmt(crewPaidTotal(p))} paid{dueWages ? ` · ${fmt(dueWages)} due` : ''}</b></div>
                                </div>
                                <p className="tiny muted" style={{ marginTop: 8 }}>In production {p.owner} signs off from their own account. This button replays that step in one browser:</p>
                                {p.st === 'delivered' && !frozen
                                    ? <SimulateOwnerPay p={p} act={act} />
                                    : <span className="tiny muted">Unlocks when all milestones are marked done.</span>}
                            </div>
                            <div className="panel" style={{ margin: 0 }}>
                                <h4 style={{ marginTop: 0 }}><Icon name="i-wallet" /> Contractor wallet</h4>
                                <div className="fact-grid">
                                    <div className="fact"><span>Available</span><b>{fmt(wallets.provider.bal)}</b></div>
                                    <div className="fact"><span>Paid to crew</span><b>{fmt(paid)}</b></div>
                                    <div className="fact"><span>Still due</span><b>{fmt(due)}</b></div>
                                </div>
                                <div className="row-wrap" style={{ marginTop: 10 }}>
                                    <button className="btn btn-white btn-sm" onClick={() => { topUpWallet('provider', 50000); notify('Demo top-up — KES 50,000 added to the contractor wallet.'); }}><Icon name="i-plus" /> Top up wallet (demo)</button>
                                </div>
                                <div className="stack" style={{ marginTop: 10 }}>
                                    {wallets.provider.txns.filter((t) => t.t.startsWith('Crew payment')).slice(0, 3).map((t, i) => (
                                        <div key={i} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                                            <span className="tiny" style={{ flex: 1 }}>{t.t}</span>
                                            <b className="tiny" style={{ color: 'var(--gr-d)' }}>− {fmt(t.a)}</b>
                                        </div>
                                    ))}
                                    {!wallets.provider.txns.some((t) => t.t.startsWith('Crew payment')) ? <span className="tiny muted">No crew payments yet on this wallet.</span> : null}
                                </div>
                            </div>
                        </div>

                        <h4 style={{ margin: '16px 0 8px' }}><Icon name="i-clock" /> Activity</h4>
                        <div className="sv-log">
                            {[...(p.log || [])].reverse().slice(0, 8).map((e, i) => (
                                <div key={i} className={`sv-log-row ${e.by}`}>
                                    <span className={`sv-log-dot ${e.by === 'owner' ? 'client' : e.by === 'contractor' ? 'provider' : e.by}`} />
                                    <span className="small" style={{ flex: 1 }}>{e.text}</span>
                                    <span className="tiny muted">{fmtWhen(e.ts)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}

            {roleFor ? <RoleModal p={projs.find((x) => x.ref === roleFor)} onClose={() => setRoleFor(null)} act={act} /> : null}
        </>
    );
}

/* Small context-bound buttons so the desk's map bodies stay clean. */

function EngageBtn({ p, r, a, act }) {
    const { engageApplicant, notify } = useApp();
    return (
        <button className="btn btn-or btn-sm" disabled={r.status !== 'open'} onClick={() => {
            const res = engageApplicant(p.ref, r.id, a.id);
            if (!res.ok) return notify(res.error);
            notify(`${a.name} engaged — wages tracked as crew cost on ${p.ref}.`);
            act(`${a.name} engaged on ${p.ref}`);
        }}><Icon name="i-check" /> Engage</button>
    );
}

function DeclineBtn({ p, r, a }) {
    const { declineApplicant, notify } = useApp();
    return (
        <button className="btn btn-white btn-sm" onClick={() => { const res = declineApplicant(p.ref, r.id, a.id); if (!res.ok) notify(res.error); }}>Decline</button>
    );
}

function SimulateOwnerPay({ p, act }) {
    const { payProjectFromWallet, topUpWallet, notify, wallets } = useApp();
    const pay = projectPay(p);
    const short = pay.amount - wallets.client.bal;
    if (short > 0) {
        return (
            <button className="btn btn-white btn-sm" style={{ marginTop: 8 }} onClick={() => { topUpWallet('client', Math.ceil(short / 100000) * 100000); notify(`Demo top-up — KES ${Math.ceil(short / 100000) * 100000} added to the owner wallet.`); }}>
                <Icon name="i-plus" /> Top up owner wallet (demo)
            </button>
        );
    }
    return (
        <button className="btn btn-or btn-sm" style={{ marginTop: 8 }} onClick={() => {
            const res = payProjectFromWallet(p.ref);
            if (!res.ok) return notify(res.error);
            notify(`Owner paid — KES ${Number(res.amount).toLocaleString('en-KE')} into your wallet (net ${fmt(res.net)} after commission). Project complete.`);
            act(`Owner sign-off payment on ${p.ref}`);
        }}><Icon name="i-wallet" /> Simulate owner sign-off &amp; payment</button>
    );
}

function RoleModal({ p, onClose, act }) {
    const { openRole, notify } = useApp();
    const [f, setF] = useState({ title: '', trade: '', seats: 1, payModel: 'Per day', payAmount: '', note: '' });
    const [err, setErr] = useState('');
    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Open a role under the project">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 500 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Role under {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>Open a role on “{p.title.replace(/ — .*$/, '')}”</h3>
                <p className="tiny muted" style={{ marginBottom: 10 }}>You are the main contractor — post the work you need help with. Professionals apply; you engage and pay them from your wallet.</p>
                <div className="form-grid">
                    <div className="field full"><label>Role title</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Steel fixer — suspended slab" /></div>
                    <div className="field"><label>Trade</label><input value={f.trade} onChange={(e) => setF({ ...f, trade: e.target.value })} placeholder="e.g. Steel works" /></div>
                    <div className="field"><label>Seats</label><input type="number" min={1} value={f.seats} onChange={(e) => setF({ ...f, seats: Number(e.target.value) || 1 })} /></div>
                    <div className="field">
                        <label>Pay model</label>
                        <select value={f.payModel} onChange={(e) => setF({ ...f, payModel: e.target.value })}>{CREW_PAY_MODELS.map((m) => <option key={m}>{m}</option>)}</select>
                    </div>
                    <div className="field"><label>Pay ({f.payModel === 'Per day' ? 'per day' : f.payModel === 'Per task' ? 'per task' : 'fixed'}) (KES)</label><input type="number" value={f.payAmount} onChange={(e) => setF({ ...f, payAmount: e.target.value })} placeholder="e.g. 1650" /></div>
                    <div className="field full"><label>What the role covers</label><textarea rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Scope of the role, duration, tools provided…" /></div>
                </div>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (f.title.trim().length < 6) return setErr('Give the role a clear title.');
                        if (!f.trade.trim()) return setErr('Name the trade so the right professionals apply.');
                        if (!f.payAmount || Number(f.payAmount) <= 0) return setErr('Set the pay — professionals bid against it.');
                        const res = openRole(p.ref, { ...f, title: f.title.trim(), trade: f.trade.trim(), seats: Math.max(1, Number(f.seats) || 1), payAmount: Number(f.payAmount) });
                        if (!res.ok) return setErr(res.error);
                        notify(`Role “${f.title.trim()}” is live under ${p.ref} — professionals can apply from the public page.`);
                        act(`Role opened on ${p.ref}: ${f.title.trim()}`);
                        onClose();
                    }}><Icon name="i-plus" /> Post role</button>
                </div>
            </div>
        </div>
    );
}

function MilestoneDots({ p }) {
    const total = (p.milestones || []).length;
    const done = (p.milestones || []).filter((x) => x.state === 'done').length;
    return (
        <div className="sv-dots">
            {(p.milestones || []).map((x) => (
                <span key={x.key} className={`sv-dot ${x.state}`} title={x.label} />
            ))}
            <span className="tiny muted" style={{ marginLeft: 6 }}>{done}/{total} done</span>
        </div>
    );
}

/* =========================== my applications ============================= */

function MyApplications() {
    const { projs } = useApp();
    const rows = useMemo(() => projs.flatMap((p) => (p.bids || []).filter((b) => b.mine).map((b) => ({ p, b }))), [projs]);

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-send" tone="orange" value={rows.length} label="Bids & applications sent" />
                <Metric icon="i-clock" tone="purple" value={rows.filter((r) => r.b.state === 'pending').length} label="Awaiting the owner" />
                <Metric icon="i-check" tone="green" value={rows.filter((r) => r.b.state === 'won').length} label="Awarded to this account" />
                <Metric icon="i-bank" tone="orange" value={fmtShort(rows.filter((r) => r.b.state === 'won').reduce((a, r) => a + (r.b.amount || 0), 0))} label="Value won" />
            </div>

            <div className="panel">
                <h4><Icon name="i-send" /> Where this account is bidding</h4>
                <p className="small muted" style={{ marginBottom: 12 }}>
                    A professional on Suparmall wears both hats: you post work here when you need hands, and you tender on other owners&apos;
                    briefs. Won projects land on the Contractor desk.
                </p>
                <div className="stack">
                    {rows.map(({ p, b }) => {
                        const meta = projStageMeta(p.st);
                        return (
                            <div key={b.ref} className="pj-bid" style={{ padding: '12px 14px' }}>
                                <div className="spread" style={{ alignItems: 'flex-start' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <b style={{ fontSize: 13.6 }}>{p.title}</b>
                                        <span className="tiny muted" style={{ display: 'block' }}>{p.ref} · {p.owner} · {p.cat} · <Link className="linkish" href={`/projects/${p.ref}`}>view brief</Link></span>
                                        {b.plan ? <span className="tiny muted" style={{ display: 'block', marginTop: 4 }}>{b.plan.slice(0, 140)}{b.plan.length > 140 ? '…' : ''}</span> : null}
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <b>{fmt(b.amount)}</b>
                                        <div className="tiny muted">{b.days ? `${b.days} day${b.days === 1 ? '' : 's'}` : ''} · bid {b.ref}</div>
                                    </div>
                                </div>
                                <div className="row-wrap" style={{ marginTop: 8, gap: 8 }}>
                  <span className={`status-pill ${b.state === 'won' ? 'live' : b.state === 'lost' ? 'req' : 'pending'}`}>
                    {b.state === 'won' ? 'Awarded to you' : b.state === 'lost' ? 'Not awarded' : 'Awaiting decision'}
                  </span>
                                    <span className={`status-pill ${meta.pill}`}>{meta.label}</span>
                                    <span className="tiny muted">{projNextStep(p)}</span>
                                    {b.state === 'won' ? <Link className="btn btn-or btn-sm" style={{ marginLeft: 'auto' }} href="/dashboard/vendor">Run it on the desk <Icon name="i-arrow" /></Link> : null}
                                </div>
                            </div>
                        );
                    })}
                    {!rows.length && <div className="empty-state small">No applications yet — find an open tender in Hire Professionals and bid.</div>}
                </div>
            </div>
        </>
    );
}

/* ------------------------------- helpers --------------------------------- */

function fmtWhen(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return ts;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · ' +
        d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}