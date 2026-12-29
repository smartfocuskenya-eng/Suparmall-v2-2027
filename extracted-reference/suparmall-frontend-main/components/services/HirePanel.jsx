'use client';

/* ---------------------------------------------------------------------------
   HIRE PANEL — the demand-side view of a service gig, shared by the Buyer
   dashboard (“Hires & gigs”) and the public tracking page (read-only).

   What the client can do here:
   · watch milestone progress the provider posts
   · accept the provider's quote (no money moves yet)
   · at sign-off: approve & pay — a wallet-to-wallet checkout, or
   · open a dispute — which freezes checkout until Super Admin resolves it
--------------------------------------------------------------------------- */
import { useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { fmt } from '@/lib/format';
import { nowIso } from '@/lib/chat';
import { payCalc, acceptPatch, isResolved, nextStepOf, outcomeText, canPay, DISPUTE_REASONS } from '@/lib/services';

const stagePill = (hire) => {
    if (hire.dispute && !isResolved(hire.dispute)) return 'red';
    switch (hire.stage) {
        case 'new': return 'req';
        case 'quoted': return 'pending';
        case 'active': return 'prog';
        case 'delivered': return 'pending';
        default: return hire.outcome === 'paid' || hire.outcome === 'released' ? 'live' : 'red';
    }
};

export default function HirePanel({ hireRef, readOnly = false, compact = false }) {
    const { hires, wallets, patchHire, payHireFromWallet, openDispute, topUpWallet, notify } = useApp();
    const hire = hires.find((h) => h.ref === hireRef);
    const [payOpen, setPayOpen] = useState(false);
    const [disputeOpen, setDisputeOpen] = useState(false);
    const [err, setErr] = useState('');

    if (!hire) {
        return (
            <div className="panel">
                <p className="small muted">This hire reference is not in this browser&apos;s records.</p>
            </div>
        );
    }

    const q = hire.quote;
    const calc = q ? payCalc(q.amount) : null;
    const w = wallets.client;
    const frozen = hire.dispute && !isResolved(hire.dispute);
    const doneCount = (hire.milestones || []).filter((x) => x.state === 'done').length;
    const total = (hire.milestones || []).length || 1;

    const accept = () => {
        patchHire(hire.ref, acceptPatch(hire, nowIso()));
        notify('Quote accepted — the provider starts on the milestones.');
    };

    const pay = () => {
        const res = payHireFromWallet(hire.ref);
        if (!res.ok) return setErr(res.error);
        setErr('');
        setPayOpen(false);
        notify(`Paid — KES ${Number(res.amount).toLocaleString('en-KE')} moved to ${hire.who}'s wallet. Gig complete.`);
    };

    const submitDispute = ({ reason, detail }) => {
        openDispute({ hireRef: hire.ref, reason, detail });
        setDisputeOpen(false);
        notify(`Dispute opened on ${hire.ref} — checkout is frozen until Super Admin resolves it.`);
    };

    return (
        <div className="panel sv-hire">
            <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                    <span className="eyebrow">Hire · {hire.ref}</span>
                    <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 2px' }}>{hire.title}</h3>
                    <p className="tiny muted" style={{ margin: 0 }}>
                        <Icon name="i-user" /> {hire.who} · {hire.party}
                        {hire.listingId ? <> · <Link className="linkish" href={`/listing/${hire.listingId}`}>view the listing</Link></> : null}
                    </p>
                </div>
                <span className={`status-pill ${stagePill(hire)}`}>{frozen ? 'Frozen — dispute' : hire.status || ''}</span>
            </div>

            {frozen && (
                <div className="sv-frozen big">
                    <Icon name="i-shield" />
                    <span>
            <b>Dispute {hire.dispute.ref} open — {hire.dispute.state}.</b> No cash flow proceeds until Super Admin resolves it.
                        {readOnly ? '' : ' You will be able to pay once the dispute is decided.'}
          </span>
                </div>
            )}

            {hire.stage === 'closed' && (
                <div className={`sv-outcome big ${hire.outcome === 'declined' || hire.outcome === 'cancelled' ? 'bad' : ''}`}>
                    <Icon name={hire.outcome === 'declined' || hire.outcome === 'cancelled' ? 'i-x' : 'i-check'} />
                    {outcomeText(hire)}
                </div>
            )}

            {!compact && hire.brief ? (
                <div className="sv-brief"><Icon name="i-doc" /><span><b>The brief:</b> {hire.brief}</span></div>
            ) : null}

            {/* milestone tracker */}
            {hire.milestones?.length ? (
                <>
                    <div className="spread" style={{ margin: '14px 0 8px' }}>
                        <h4 style={{ margin: 0 }}><Icon name="i-trend" /> Progress — milestones set at quote acceptance</h4>
                        <span className="tiny muted">{doneCount}/{total} done</span>
                    </div>
                    <div className="sv-progress"><span style={{ width: `${Math.round((doneCount / total) * 100)}%` }} /></div>
                    <div className="stack" style={{ marginTop: 10 }}>
                        {hire.milestones.map((x, i) => (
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
                </>
            ) : (
                <div className="notice" style={{ marginTop: 14 }}>
                    <Icon name="i-clock" />
                    <span>Milestones appear once the provider sends a quote and you accept it.</span>
                </div>
            )}

            {/* activity log */}
            {!compact && hire.log?.length ? (
                <>
                    <h4 style={{ margin: '16px 0 8px' }}><Icon name="i-clock" /> Activity — every update, both sides</h4>
                    <div className="sv-log">
                        {[...hire.log].reverse().map((e, i) => (
                            <div key={i} className={`sv-log-row ${e.by}`}>
                                <span className={`sv-log-dot ${e.by}`} />
                                <span className="small" style={{ flex: 1 }}>{e.text}</span>
                                <span className="tiny muted">{fmtWhen(e.ts)}</span>
                            </div>
                        ))}
                    </div>
                </>
            ) : null}

            {/* money card */}
            <div className="sv-money" style={{ marginTop: 16 }}>
                <h4 style={{ margin: '0 0 8px' }}><Icon name="i-wallet" /> Wallet checkout</h4>
                {q ? (
                    <div className="ticket-stub">
                        <div className="sum-row"><span>Agreed quote</span><b>{fmt(calc.amount)}</b></div>
                        <div className="sum-row"><span>Paid from</span><b>Your wallet — balance {fmt(w.bal)}</b></div>
                        <div className="sum-row"><span>Provider receives (after 8% commission)</span><b>{fmt(calc.net)}</b></div>
                        {q.timeline ? <div className="sum-row"><span>Timeline</span><b>{q.timeline}</b></div> : null}
                        {q.note ? <div className="sum-row"><span>Covers</span><b>{q.note}</b></div> : null}
                    </div>
                ) : (
                    <p className="small muted" style={{ margin: 0 }}>No quote yet — nothing is owed. The provider&apos;s quote will appear here and you accept it before any work starts.</p>
                )}
                <p className="tiny muted" style={{ marginTop: 8 }}>
                    Money rule: nothing moves at hire or acceptance — the full amount leaves your wallet only when you approve the finished work.
                    While a dispute is open, checkout is frozen for both sides.
                </p>

                {!readOnly && (
                    <>
                        {err ? <p className="small" style={{ color: '#B42318' }}><Icon name="i-info" /> {err}</p> : null}
                        <div className="row-wrap" style={{ marginTop: 10 }}>
                            {hire.stage === 'quoted' && !frozen && (
                                <button className="btn btn-or btn-sm" onClick={accept}><Icon name="i-check" /> Accept quote & start the gig</button>
                            )}
                            {canPay(hire) && (
                                <button className="btn btn-or btn-sm" onClick={() => { setErr(''); setPayOpen(true); }}><Icon name="i-wallet" /> Approve & pay {q ? fmt(calc.amount) : ''}</button>
                            )}
                            {canPay(hire) && w.bal < calc.amount && (
                                <button className="btn btn-white btn-sm" onClick={() => { topUpWallet('client', 50000); notify('Demo top-up — KES 50,000 added to the client wallet.'); }}>
                                    <Icon name="i-plus" /> Top up wallet (demo)
                                </button>
                            )}
                            {(hire.stage === 'active' || hire.stage === 'delivered' || hire.stage === 'quoted') && !frozen && (
                                <button className="btn btn-white btn-sm" onClick={() => { setErr(''); setDisputeOpen(true); }}><Icon name="i-shield" /> Open a dispute</button>
                            )}
                        </div>
                        {nextStepOf(hire) && hire.stage !== 'closed' ? <p className="tiny muted" style={{ marginTop: 8 }}>Next: {nextStepOf(hire)}</p> : null}
                    </>
                )}
                {readOnly && (
                    <p className="tiny muted" style={{ marginTop: 8 }}>
                        Tracking as a guest — <Link className="linkish" href="/dashboard/buyer">sign in to your Buyer account</Link> to accept quotes, approve & pay or dispute.
                    </p>
                )}
            </div>

            {payOpen ? <PayModal hire={hire} calc={calc} balance={w.bal} err={err} onErr={setErr} onPay={pay} onClose={() => setPayOpen(false)} /> : null}
            {disputeOpen ? <DisputeModal hire={hire} onClose={() => setDisputeOpen(false)} onSubmit={submitDispute} /> : null}
        </div>
    );
}

/* ------------------------------ pay modal -------------------------------- */

function PayModal({ hire, calc, balance, err, onErr, onPay, onClose }) {
    const { topUpWallet, notify } = useApp();
    const short = calc.amount - balance;
    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Approve and pay from wallet">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 460 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Final checkout · {hire.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>Approve &amp; pay — wallet to wallet</h3>
                <div className="ticket-stub">
                    <div className="sum-row"><span>Gig</span><b>{hire.title}</b></div>
                    <div className="sum-row"><span>From your wallet</span><b>− {fmt(calc.amount)}</b></div>
                    <div className="sum-row"><span>To {hire.who}&apos;s wallet</span><b>+ {fmt(calc.net)}</b></div>
                    <div className="sum-row"><span>Platform commission (8%)</span><b>{fmt(calc.commission)}</b></div>
                    <div className="sum-row"><span>Wallet balance after</span><b>{fmt(Math.max(0, balance - calc.amount))}</b></div>
                </div>
                {short > 0 && (
                    <div className="notice" style={{ marginTop: 12 }}>
                        <Icon name="i-info" />
                        <span>Wallet is short by {fmt(short)}. Top up the demo wallet to complete the checkout.</span>
                        <div style={{ marginTop: 8 }}>
                            <button className="btn btn-or btn-sm" onClick={() => { topUpWallet('client', Math.ceil(short / 10000) * 10000); notify('Demo top-up added.'); }}>
                                <Icon name="i-plus" /> Top up {fmt(Math.ceil(short / 10000) * 10000)}
                            </button>
                        </div>
                    </div>
                )}
                <p className="tiny muted" style={{ marginTop: 10 }}>
                    By approving you confirm the work matches the brief. If anything is wrong, cancel here and open a dispute instead —
                    a dispute freezes all cash flow until Super Admin resolves it.
                </p>
                {err ? <p className="small" style={{ color: '#B42318' }}><Icon name="i-info" /> {err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Not yet</button>
                    <button className="btn btn-or btn-sm" onClick={() => { onErr(''); onPay(); }} disabled={short > 0}>
                        <Icon name="i-shield" /> Pay {fmt(calc.amount)} from wallet
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------------------------- dispute modal ------------------------------ */

function DisputeModal({ hire, onClose, onSubmit }) {
    const [reason, setReason] = useState(DISPUTE_REASONS[0]);
    const [detail, setDetail] = useState('');
    const [err, setErr] = useState('');
    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Open a dispute">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 480 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Hire · {hire.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 6px' }}>Open a dispute</h3>
                <p className="small muted" style={{ marginTop: 0 }}>
                    Tell Super Admin what went wrong. Opening a dispute freezes this gig — no wallet payment can proceed until the
                    case is resolved and both sides are satisfied.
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
                        <textarea rows={4} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="What was agreed, what was delivered, what is wrong…" />
                    </div>
                </div>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (detail.trim().length < 12) return setErr('Give Super Admin enough detail to judge the case (at least 12 characters).');
                        onSubmit({ reason, detail: detail.trim() });
                    }}><Icon name="i-flag" /> Freeze & open dispute</button>
                </div>
            </div>
        </div>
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