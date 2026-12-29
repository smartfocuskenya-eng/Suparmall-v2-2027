'use client';

/* ---------------------------------------------------------------------------
   PROJECT DETAIL — the public face of a project tender or job brief.

   Professionals land here from Hire Professionals. They see the work
   details, the budget, the closing date and — critically — the owner's
   PROOF OF AVAILABILITY & INTEGRITY (title deed, approved plan, budget
   proof, site photos). From here they:

   · tender on a project with a price, a programme and their past works, or
   · apply to a job with their day rate and experience, or
   · apply to an open ROLE under an awarded project (the winner's crew hiring).

   Money transparency: nothing moves at award; the owner wallet pays at
   sign-off; crew wages are the contractor's own cost. A dispute freezes it all.
--------------------------------------------------------------------------- */
import { useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { fmt, fmtShort } from '@/lib/format';
import { DISPUTE_REASONS } from '@/lib/services';
import {
    PROJECT_TRADES, projStageMeta, frozenProj, applyWordFor, seatsLeftOf,
    crewDue, projectPay,
} from '@/lib/projects';

export default function ProjectDetail({ projRef }) {
    const { projs, user, applyToProj, applyToRole, notify } = useApp();
    const [applyOpen, setApplyOpen] = useState(false);
    const [roleFor, setRoleFor] = useState(null);

    const p = projs.find((x) => x.ref === projRef);

    if (!p) {
        return (
            <div className="wrap page-pad" style={{ paddingTop: 30, paddingBottom: 50 }}>
                <div className="panel" style={{ maxWidth: 560 }}>
                    <h4><Icon name="i-search" /> This brief is not in this browser&apos;s records</h4>
                    <p className="small muted">Project and job postings live in the browser that created them (prototype storage).</p>
                    <Link className="btn btn-or btn-sm" href="/markets/professionals">Browse Hire Professionals</Link>
                </div>
            </div>
        );
    }

    const meta = projStageMeta(p.st);
    const frozen = frozenProj(p);
    const trade = PROJECT_TRADES[p.trade];
    const isOwner = p.mine;
    const myBid = (p.bids || []).some((b) => b.mine);
    const bidCount = (p.bids || []).length;
    const canBid = p.st === 'open' && !frozen;
    const roles = (p.roles || []).filter((r) => r.status === 'open' || (r.applicants || []).length);
    const awardedToMe = p.award && (p.bids || []).find((b) => b.ref === p.award.bidRef)?.mine;
    const budgetText = p.budget?.model === 'range' ? `${fmt(p.budget.min)} – ${fmt(p.budget.max)}` : fmt(p.budget?.amount);

    return (
        <div className="wrap" style={{ paddingTop: 26, paddingBottom: 44 }}>
            <Link className="back-link" href="/markets/professionals">
                <Icon name="i-arrow" style={{ transform: 'rotate(180deg)' }} />
                <span>Back to Hire Professionals</span>
            </Link>

            <div className="detail-grid">
                <div>
                    <div className="l-gallery">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.proof?.photos?.[0] || trade?.icon} alt={p.title} />
                        <span className="badge b-or">{p.kind === 'project' ? 'Project tender' : 'Job brief'} · {p.cat}</span>
                    </div>

                    <div className="card" style={{ marginTop: 20 }}>
                        <div className="spread" style={{ alignItems: 'flex-start' }}>
                            <div>
                                <span className="eyebrow">{p.ref} · {p.loc}</span>
                                <h1 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 'clamp(21px,2.6vw,30px)', margin: '4px 0 6px' }}>{p.title}</h1>
                                <p className="small muted" style={{ margin: 0 }}>
                                    <Icon name="i-user" /> Posted by <b>{p.owner}</b> · duration {p.duration} · closes <b>{p.closeOn || '—'}</b>
                                </p>
                            </div>
                            <span className={`status-pill ${frozen ? 'red' : meta.pill}`}>{frozen ? 'Frozen — dispute' : meta.label}</span>
                        </div>

                        {frozen && (
                            <div className="sv-frozen big" style={{ marginTop: 12 }}>
                                <Icon name="i-shield" />
                                <span><b>Dispute {p.dispute.ref} open — {p.dispute.state}.</b> No cash flow proceeds on this posting until Super Admin resolves it and both parties are satisfied.</span>
                            </div>
                        )}

                        <div className="divider" style={{ margin: '16px 0' }} />
                        <h4><Icon name="i-file" /> The work</h4>
                        <p style={{ fontSize: 14, color: '#3D4E58' }}>{p.brief}</p>
                        <div className="l-chips">
                            {(p.scope || []).map((s) => (
                                <span className="chip" key={s} style={{ cursor: 'default', padding: '6px 12px', fontSize: 12 }}>{s}</span>
                            ))}
                        </div>

                        <div className="divider" style={{ margin: '16px 0' }} />
                        <h4><Icon name="i-shield" /> Proof of availability &amp; integrity</h4>
                        <p className="tiny muted" style={{ marginTop: -4 }}>Marketplace Review checked these before the brief opened — this owner showed the site and budget are real.</p>
                        <div className="stack" style={{ marginTop: 8 }}>
                            {(p.proof?.docs || []).map((doc, i) => (
                                <div key={i} className="pj-doc-row">
                                    <Icon name="i-doc" />
                                    <span style={{ flex: 1 }}><b>{doc.title}</b>{doc.note ? <span className="tiny muted" style={{ display: 'block' }}>{doc.note}</span> : null}</span>
                                    <span className="status-pill live">Verified by Review</span>
                                </div>
                            ))}
                            {p.proof?.photos?.length > 1 && (
                                <div className="row-wrap">
                                    {p.proof.photos.slice(1, 4).map((u) => (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img key={u} src={u} alt="Site proof" style={{ width: 132, height: 92, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }} />
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="divider" style={{ margin: '16px 0' }} />
                        <h4><Icon name="i-bank" /> Money — how payment runs</h4>
                        <div className="fact-grid">
                            <div className="fact"><span>At award</span><b>No money moves</b></div>
                            <div className="fact"><span>You are paid</span><b>Owner wallet, at sign-off</b></div>
                            <div className="fact"><span>Platform commission</span><b>8% on the payout</b></div>
                            <div className="fact"><span>Dispute</span><b>All payments freeze</b></div>
                        </div>
                        <p className="tiny muted" style={{ marginTop: 8 }}>{p.paymentNote}</p>
                    </div>

                    {p.kind === 'project' && roles.length > 0 && !['completed', 'closed'].includes(p.st) && (
                        <div className="card" style={{ marginTop: 20 }}>
                            <h4><Icon name="i-users" /> Roles under this project — the winner is hiring</h4>
                            {p.award && (
                                <div className="pj-award-band">
                                    <Icon name="i-check" />
                                    <span>Awarded to <b>{p.award.winner}</b> at {fmt(p.award.amount)} — they cannot handle it alone, so they post the roles they need here.</span>
                                </div>
                            )}
                            <div className="stack" style={{ marginTop: 10 }}>
                                {roles.map((r) => {
                                    const left = seatsLeftOf(r);
                                    return (
                                        <div key={r.id} className="pj-role-card">
                                            <div className="spread" style={{ alignItems: 'flex-start' }}>
                                                <div>
                                                    <b style={{ fontSize: 13.4 }}>{r.title}</b>
                                                    <span className="tiny muted" style={{ display: 'block' }}>{r.trade} · {r.seats > 1 ? `${r.seats} seats` : '1 seat'} · {fmt(r.payAmount)} {String(r.payModel || '').toLowerCase()}{r.note ? ` — ${r.note}` : ''}</span>
                                                </div>
                                                <div className="row-wrap">
                                                    <span className={`status-pill ${r.status === 'open' ? 'live' : 'prog'}`}>{r.status === 'open' ? (left < r.seats ? `${left} seat${left === 1 ? '' : 's'} left` : 'Open') : 'Filled'}</span>
                                                    {r.status === 'open' && !frozen && ['awarded', 'in_progress'].includes(p.st) && (
                                                        <button className="btn btn-or btn-sm" onClick={() => setRoleFor(r)}><Icon name="i-send" /> Apply to role</button>
                                                    )}
                                                </div>
                                            </div>
                                            {(r.applicants || []).length > 0 && (
                                                <span className="tiny muted" style={{ display: 'block', marginTop: 6 }}>
                          {(r.applicants || []).length} application{(r.applicants || []).length === 1 ? '' : 's'} — {(r.applicants || []).filter((a) => a.state === 'engaged').length} engaged
                        </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            <p className="tiny muted" style={{ marginTop: 10 }}>The contractor pays engaged crew from their own wallet; the owner pays the contractor at handover.</p>
                        </div>
                    )}

                    {p.st === 'completed' && (
                        <div className="card" style={{ marginTop: 20 }}>
                            <h4><Icon name="i-check" /> Completed</h4>
                            <div className="sv-outcome big"><Icon name="i-check" /> Work delivered and paid — the owner wallet paid {p.award?.winner}&apos;s wallet at sign-off.</div>
                        </div>
                    )}
                </div>

                {/* right rail */}
                <div>
                    <div className="card">
                        <h4 style={{ marginTop: 0 }}><Icon name="i-bank" /> {p.kind === 'project' ? 'Tender budget' : 'Budget'}</h4>
                        <div className="ticket-stub">
                            <div className="sum-row"><span>{p.budget?.model === 'range' ? 'Owner range' : 'Fixed budget'}</span><b>{budgetText}</b></div>
                            <div className="sum-row"><span>{p.kind === 'project' ? 'Tenders so far' : 'Applications so far'}</span><b>{bidCount}</b></div>
                            <div className="sum-row"><span>Closes</span><b>{p.closeOn || '—'}</b></div>
                            {p.award ? <div className="sum-row"><span>Awarded at</span><b>{fmt(p.award.amount)}</b></div> : null}
                        </div>

                        {canBid && !isOwner && (
                            <>
                                <button className="btn btn-or" style={{ width: '100%', marginTop: 12, justifyContent: 'center' }} onClick={() => setApplyOpen(true)}>
                                    <Icon name="i-send" /> {p.kind === 'project' ? 'Send a tender bid' : 'Apply with your bid'}
                                </button>
                                {myBid && <p className="tiny muted" style={{ marginTop: 6 }}><Icon name="i-check" /> This account has a live {applyWordFor(p.kind)} on this brief.</p>}
                            </>
                        )}
                        {canBid && isOwner && (
                            <p className="tiny muted" style={{ marginTop: 10 }}>
                                This is your brief — manage bids from the <Link className="linkish" href="/dashboard/vendor">Provider Hub</Link>.
                            </p>
                        )}
                        {awardedToMe && (
                            <div className="notice green" style={{ marginTop: 12 }}>
                                <Icon name="i-check" />
                                <span>You won this — run it from the <Link className="linkish" href="/dashboard/vendor">Contractor desk</Link>.</span>
                            </div>
                        )}
                        {p.st === 'review' && <p className="tiny muted" style={{ marginTop: 10 }}>In review — bids open once Marketplace Review approves the brief.</p>}
                        {['awarded', 'in_progress', 'delivered', 'completed', 'closed'].includes(p.st) && !p.award?.winner?.includes('Oyoo') && p.award && (
                            <p className="tiny muted" style={{ marginTop: 10 }}>Awarded to {p.award.winner}. Bids are closed.</p>
                        )}
                        {p.st === 'closed' && <p className="tiny muted" style={{ marginTop: 10 }}>Closed — no award was made.</p>}

                        <p className="tiny muted" style={{ marginTop: 10 }}>
                            Bidders state a price, a programme and their past works. The owner awards to the most competent — competence beats cheapness.
                        </p>
                    </div>

                    <div className="card" style={{ marginTop: 16 }}>
                        <h4 style={{ marginTop: 0 }}><Icon name="i-build" /> What happens next</h4>
                        <div className="stack small" style={{ color: '#3D4E58' }}>
                            <span><b>1.</b> You {p.kind === 'project' ? 'tender' : 'apply'} with your bid — price, programme, past works.</span>
                            <span><b>2.</b> {p.owner} reviews every bid and awards to the most competent. No money moves.</span>
                            {p.kind === 'project'
                                ? <span><b>3.</b> If they win a big build, the winner opens roles under the project — you can apply to those too.</span>
                                : <span><b>3.</b> The winner does the work with milestone updates the owner tracks.</span>}
                            <span><b>4.</b> At sign-off the owner wallet pays the winner&apos;s wallet. Any dispute freezes it all.</span>
                        </div>
                    </div>

                    {p.kind === 'project' && p.crew?.length > 0 && (
                        <div className="card" style={{ marginTop: 16 }}>
                            <h4 style={{ marginTop: 0 }}><Icon name="i-users" /> Crew engaged</h4>
                            <div className="stack small">
                                {p.crew.map((c) => (
                                    <div key={c.id} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                                        <span><b>{c.name}</b><span className="tiny muted" style={{ display: 'block' }}>{c.roleTitle}</span></span>
                                        <span className={`status-pill ${c.state === 'paid' ? 'done' : 'pending'}`}>{c.state === 'paid' ? `Paid ${fmtShort(c.paidTotal)}` : `Due ${fmtShort(c.amount)}`}</span>
                                    </div>
                                ))}
                            </div>
                            <p className="tiny muted" style={{ marginTop: 8 }}>Wages due on this project: {fmt(crewDue(p))} — the contractor&apos;s own cost, paid from their wallet.</p>
                        </div>
                    )}
                </div>
            </div>

            {applyOpen ? (
                <BidModal
                    p={p}
                    mineDefault={!!user?.role === 'vendor'}
                    onClose={() => setApplyOpen(false)}
                    onSubmit={(app) => {
                        const res = applyToProj(p.ref, app);
                        if (!res.ok) { notify(res.error); return false; }
                        notify(`${applyWordFor(p.kind) === 'tender' ? 'Tender sent' : 'Application sent'} — ${p.owner} sees it in their tender box.`);
                        setApplyOpen(false);
                        return true;
                    }}
                />
            ) : null}
            {roleFor ? <RoleApplyModal p={p} role={roleFor} onClose={() => setRoleFor(null)} onSubmit={(app) => {
                const res = applyToRole(p.ref, roleFor.id, app);
                if (!res.ok) { notify(res.error); return false; }
                notify(`Application sent — the contractor reviews role applications from their desk.`);
                setRoleFor(null);
                return true;
            }} /> : null}
        </div>
    );
}

/* ------------------------------- bid modal ------------------------------- */

function BidModal({ p, onClose, onSubmit, mineDefault }) {
    const isProj = p.kind === 'project';
    const [f, setF] = useState({
        name: '', amount: '', days: '', plan: '', link: '', verified: false,
    });
    const [err, setErr] = useState('');

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label={isProj ? 'Send a tender bid' : 'Apply with a bid'}>
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 540, maxHeight: '86vh', overflowY: 'auto' }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">{isProj ? 'Tender' : 'Application'} · {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>{isProj ? 'Bid for this project' : 'Apply for this job'}</h3>
                <p className="tiny muted" style={{ marginBottom: 10 }}>
                    {p.budget?.model === 'range' ? `Owner range: ${fmt(p.budget.min)}–${fmt(p.budget.max)}` : `Owner budget: ${fmt(p.budget?.amount)}`}.
                    Bid your real price — the owner awards on competence, not just cost.
                </p>
                <div className="form-grid">
                    <div className="field full">
                        <label>{isProj ? 'Company / team name' : 'Your name'}</label>
                        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={isProj ? 'e.g. B. Oyoo Construction' : 'e.g. Kevin Otieno'} />
                    </div>
                    <div className="field">
                        <label>{isProj ? 'Tender price (KES)' : 'Your bid (KES)'}</label>
                        <input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder={isProj ? 'e.g. 4850000' : 'e.g. 62500'} />
                    </div>
                    <div className="field">
                        <label>Programme (days){isProj ? '' : ' / availability'}</label>
                        <input type="number" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} placeholder={isProj ? 'e.g. 210' : 'e.g. 1'} />
                    </div>
                    <div className="field full">
                        <label>{isProj ? 'Method statement — how you will deliver' : 'Your experience'}</label>
                        <textarea rows={3} value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })} placeholder={isProj ? 'Crew, materials, programme, county inspections…' : 'Past roles, references, availability…'} />
                    </div>
                    <div className="field full">
                        <label>Link to past work (optional but scores higher)</label>
                        <input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https:// — a live site, repo, photo album or case study" />
                    </div>
                </div>
                <label className="terms-check" style={{ marginTop: 12 }}>
                    <input type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} />
                    <span>My Suparmall professional profile is KYC-verified (demo declaration — it lifts your competence score).</span>
                </label>
                <div className="flow-note" style={{ marginTop: 12 }}>
                    <Icon name="i-shield" />
                    <span>Bidding is free. If you win, the owner pays you from their wallet only when the delivered work is signed off — never at award.</span>
                </div>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (f.name.trim().length < 3) return setErr('Give your name or company.');
                        if (!f.amount || Number(f.amount) <= 0) return setErr('Enter your bid — the owner needs a figure to judge.');
                        if (f.plan.trim().length < 20) return setErr(isProj ? 'Write a short method statement (at least 20 characters) — competence is judged here.' : 'Add a line about your experience (at least 20 characters).');
                        onSubmit({
                            name: f.name.trim(), amount: Number(f.amount), days: Number(f.days) || 0,
                            plan: f.plan.trim(), link: f.link.trim(), verified: f.verified,
                            rating: 4.6, mine: mineDefault,
                        });
                    }}><Icon name="i-send" /> Submit {isProj ? 'tender' : 'application'}</button>
                </div>
            </div>
        </div>
    );
}

/* ---------------------------- role apply modal ---------------------------- */

function RoleApplyModal({ p, role, onClose, onSubmit }) {
    const [f, setF] = useState({ name: '', bid: role.payAmount || '', cv: '', verified: false });
    const [err, setErr] = useState('');
    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Apply to a role">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 480 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Role under {p.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>Apply — {role.title}</h3>
                <p className="tiny muted" style={{ marginBottom: 10 }}>Posted by {p.award?.winner} (the main contractor). They pay engaged crew from their wallet; you agree the rate with your bid.</p>
                <div className="form-grid">
                    <div className="field full"><label>Your name</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Victor Kimani" /></div>
                    <div className="field full"><label>Your bid (KES) — {String(role.payModel || '').toLowerCase()}</label><input type="number" value={f.bid} onChange={(e) => setF({ ...f, bid: e.target.value })} /></div>
                    <div className="field full"><label>Your experience</label><textarea rows={3} value={f.cv} onChange={(e) => setF({ ...f, cv: e.target.value })} placeholder="Years on the trade, past sites, tools & PPE…" /></div>
                </div>
                <label className="terms-check" style={{ marginTop: 12 }}>
                    <input type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} />
                    <span>My professional profile is KYC-verified (demo declaration).</span>
                </label>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (f.name.trim().length < 3) return setErr('Give your name.');
                        if (!f.bid || Number(f.bid) <= 0) return setErr('Set your bid.');
                        if (f.cv.trim().length < 15) return setErr('A line or two of experience helps you get engaged (at least 15 characters).');
                        onSubmit({ name: f.name.trim(), bid: Number(f.bid), cv: f.cv.trim(), verified: f.verified, rating: 4.6 });
                    }}><Icon name="i-send" /> Send application</button>
                </div>
            </div>
        </div>
    );
}