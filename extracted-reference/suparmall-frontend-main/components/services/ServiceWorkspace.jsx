'use client';

/* ---------------------------------------------------------------------------
   SERVICE WORKSPACE — the supply-side workflows for the Services market,
   inside the Provider Hub (vendor terminal).

   Two tabs:
   · 'services' — the service portfolio: table of what this account sells
                  (rates, proof of competence, status) plus the five-step
                  publishing wizard: Category → Scope & skills → Rates & fees
                  → Portfolio & proof → Review & submit. Submitted drafts go
                  to Marketplace Review; a demo approval puts them live.
   · 'hires'    — the hire pipeline: a kanban of every hire request from the
                  Services listing pages, run through
                  new → quoted → in progress → delivered → closed with
                  milestone updates the provider posts and the client tracks.
--------------------------------------------------------------------------- */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { LISTINGS } from '@/lib/listings';
import { fmt, fmtShort, makeRef } from '@/lib/format';
import { nowIso } from '@/lib/chat';
import {
    SERVICE_CATEGORIES, SERVICE_CATEGORY_KEYS, FACT_FIELDS, RATE_MODELS, perOf,
    SERVICE_COMMISSION, payCalc, HIRE_STAGES, statusOf, nextStepOf, outcomeText,
    canPay, isResolved, DISPUTE_REASONS, SERVICE_COVER_POOL,
    buildServiceListing, acceptPatch, freshMilestones,
} from '@/lib/services';

const WIZ_STEPS = ['Category', 'Scope & skills', 'Rates & fees', 'Portfolio & proof', 'Review & submit'];

const emptyDraft = () => ({
    type: '', title: '', desc: '', facts: {}, skills: [],
    rateModel: '', rate: '', callout: '', negotiable: false,
    cover: SERVICE_COVER_POOL[0], gallery: [], links: [],
    who: 'My Services Profile',
});

export default function ServiceWorkspace({ tab, act }) {
    return tab === 'hires' ? <HiresBoard act={act} /> : <ServiceListings act={act} />;
}

/* =============================== listings ================================ */

function ServiceListings({ act }) {
    const { serviceListings, updateServiceListing, hires } = useApp();
    const [wizard, setWizard] = useState(false);

    const seeded = useMemo(() => LISTINGS.filter((l) => l.m === 'serv' || l.m === 'services'), []);
    const all = [...serviceListings, ...seeded];

    const live = all.filter((l) => l.st === 'live').length;
    const inReview = all.filter((l) => l.st === 'review').length;
    const withProof = all.filter((l) => (l.links?.length || 0) + (l.gallery?.length || 0) > 0 || !l.mine).length;

    const rowAction = (l) => {
        if (!l.mine) return act('Seeded catalogue rows are read-only in this prototype — publish a service to try the full lifecycle.');
        if (l.st === 'review') {
            updateServiceListing(l.id, { st: 'live' });
            act(`${l.id} approved by Marketplace Review — now live in Services (demo approval).`);
        } else if (l.st === 'live') {
            updateServiceListing(l.id, { st: 'paused' });
            act(`${l.id} paused — hidden from Services until you resubmit it.`);
        } else {
            updateServiceListing(l.id, { st: 'review' });
            act(`${l.id} resubmitted to Marketplace Review.`);
        }
    };

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-tool" tone="green" value={live} label="Live in Services" />
                <Metric icon="i-doc" tone="orange" value={inReview} label="In review" />
                <Metric icon="i-case" tone="purple" value={hires.length} label="Hires received" />
                <Metric icon="i-cam" tone="orange" value={withProof} label="With proof of work" />
            </div>

            <div className="panel">
                <div className="spread" style={{ marginBottom: 12 }}>
                    <h4 style={{ margin: 0 }}><Icon name="i-tool" /> Service portfolio</h4>
                    <button className="btn btn-or btn-sm" onClick={() => setWizard(true)}><Icon name="i-plus" /> Publish a service</button>
                </div>
                <div className="table-scroll">
                    <table className="tbl">
                        <thead><tr><th>Service</th><th>Category</th><th>Rates &amp; fees</th><th>Proof of competence</th><th>Status</th><th>Hires</th><th>Next action</th><th /></tr></thead>
                        <tbody>
                        {all.map((l) => {
                            const links = l.links?.length || 0;
                            const photos = 1 + (l.gallery?.length || 0);
                            const proof = l.mine ? links + photos : null;
                            return (
                                <tr key={l.id}>
                                    <td><Link href={`/listing/${l.id}`} className="linkish">{l.title}</Link><span className="tiny muted" style={{ display: 'block' }}>{l.id}{l.mine ? ' · created in this browser' : ''}</span></td>
                                    <td><span className="status-pill req">{l.cat}</span></td>
                                    <td><b>{fmt(l.pr)}</b><span className="tiny muted"> {l.per}</span>{l.callout ? <span className="tiny muted" style={{ display: 'block' }}>+ {fmt(l.callout)} call-out</span> : null}</td>
                                    <td>{l.mine
                                        ? <span className={`status-pill ${proof >= 2 ? 'live' : proof > 0 ? 'pending' : 'red'}`}>{links} links · {photos} photos</span>
                                        : <span className={`status-pill ${l.st === 'live' ? 'live' : 'pending'}`}>{l.st === 'live' ? 'Reviewed & live' : 'Review pending'}</span>}
                                    </td>
                                    <td><span className={`status-pill ${l.st === 'live' ? 'live' : l.st === 'review' ? 'pending' : 'req'}`}>{l.st === 'live' ? 'Live' : l.st === 'review' ? 'In review' : 'Paused'}</span></td>
                                    <td>{hires.filter((h) => h.listingId === l.id).length}</td>
                                    <td className="small muted">{l.st === 'live' ? 'Respond to hire requests' : l.st === 'review' ? 'Marketplace Review checks the profile' : 'Resubmit when ready'}</td>
                                    <td><button className="btn btn-white btn-sm" onClick={() => rowAction(l)}>{l.mine ? (l.st === 'review' ? 'Simulate approval' : l.st === 'live' ? 'Pause' : 'Resubmit') : 'Details'}</button></td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="detail-grid" style={{ marginTop: 16 }}>
                <div className="panel">
                    <h4><Icon name="i-star" /> How a service wins hires</h4>
                    <div className="stack small" style={{ color: '#3D4E58' }}>
                        <span><b>1. State the rates honestly</b> — the charging unit (per hour, per visit, fixed quote) is shown on every listing, plus any call-out fee.</span>
                        <span><b>2. Prove competence</b> — photos of past work and links to live sites, repos or case studies. Clients click through before they hire.</span>
                        <span><b>3. Review, then live</b> — nothing goes live before Marketplace Review has seen the profile and the proof.</span>
                        <span><b>4. Run the gig</b> — quote, agree milestones, post updates, deliver. The client signs off; money moves wallet to wallet.</span>
                    </div>
                </div>
                <div className="panel">
                    <h4><Icon name="i-bank" /> Money rule</h4>
                    <p className="small" style={{ color: '#3D4E58' }}>
                        No money moves when a hire is requested. You quote, the client accepts, you deliver — and only at sign-off does the
                        client&apos;s wallet pay your wallet in full. Suparmall deducts an {Math.round(SERVICE_COMMISSION * 100)}% services commission
                        from the payout. If the client disputes the work, checkout freezes until a Super Admin decision.
                    </p>
                    <div className="fact-grid" style={{ marginTop: 12 }}>
                        <div className="fact"><span>Hire request</span><b>No money moves</b></div>
                        <div className="fact"><span>At sign-off</span><b>Wallet → wallet, in full</b></div>
                        <div className="fact"><span>Commission</span><b>{Math.round(SERVICE_COMMISSION * 100)}% on completed gigs</b></div>
                    </div>
                </div>
            </div>

            <div className="notice" style={{ marginTop: 16 }}>
                <Icon name="i-bolt" />
                <span>Services you publish are stored in this browser and labelled “created in this browser”. Seed rows are read-only.</span>
            </div>

            {wizard ? <ServiceWizard onClose={() => setWizard(false)} act={act} /> : null}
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

/* ================================ wizard ================================= */

function ServiceWizard({ onClose, act }) {
    const { addServiceListing, notify } = useApp();
    const [step, setStep] = useState(0);
    const [d, setD] = useState(emptyDraft);
    const [err, setErr] = useState('');
    const [customSkill, setCustomSkill] = useState('');
    const set = (patch) => { setD((v) => ({ ...v, ...patch })); setErr(''); };

    const c = SERVICE_CATEGORIES[d.type];
    const proofCount = d.links.filter((x) => x.title && x.url).length + d.gallery.length;

    const validate = () => {
        if (step === 0 && !d.type) return 'Choose the category that matches the service you sell.';
        if (step === 1) {
            if (d.title.trim().length < 8) return 'Write a service title clients will recognise (at least 8 characters).';
            if (!d.facts.coverage?.trim()) return 'Enter the area you cover — clients filter by location.';
            if (d.desc.trim().length < 20) return 'Describe the service in at least 20 characters — scope, what is included, what is not.';
            if (!d.skills.length) return 'Pick at least one skill so search can find you.';
        }
        if (step === 2) {
            if (!d.rateModel) return 'Choose how you charge — per hour, per day, per visit, per session or a fixed quote.';
            if (!d.rate || Number(d.rate) <= 0) return 'Enter your rate. Marketplace Review rejects listings without a figure clients can compare.';
        }
        if (step === 3) {
            if (proofCount === 0) return 'Add at least one proof of competence — a photo of past work or a link (site, repo, case study).';
            const bad = d.links.find((x) => (x.title || x.url) && !(x.title && x.url));
            if (bad) return 'Each past-work link needs both a title and a URL — fill the row or clear it.';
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
        const listing = buildServiceListing({ ...d, id: makeRef('SV') });
        addServiceListing(listing);
        notify(`${listing.id} submitted to Marketplace Review — profile & proof checks start next (demo).`);
        act(`${listing.id} “${listing.title}” submitted for review.`);
        onClose();
    };

    const toggleSkill = (s) => setD((v) => ({ ...v, skills: v.skills.includes(s) ? v.skills.filter((x) => x !== s) : [...v.skills, s] }));
    const addCustomSkill = () => {
        const s = customSkill.trim();
        if (!s) return;
        if (!d.skills.includes(s)) set({ skills: [...d.skills, s] });
        setCustomSkill('');
    };
    const setLink = (i, patch) => setD((v) => ({ ...v, links: v.links.map((x, xi) => (xi === i ? { ...x, ...patch } : x)) }));
    const addLink = () => set(({ links: [...d.links, { title: '', url: '', note: '' }] }));
    const removeLink = (i) => set(({ links: d.links.filter((_, xi) => xi !== i) }));
    const toggleGallery = (url) => setD((v) => ({ ...v, gallery: v.gallery.includes(url) ? v.gallery.filter((x) => x !== url) : [...v.gallery, url] }));

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Publish a service wizard">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card wiz-card">
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>

                <span className="eyebrow">Provider Hub · Services</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 23, margin: '4px 0 2px' }}>Showcase a service you sell</h3>
                <p className="tiny muted" style={{ marginBottom: 12 }}>State the rates, prove competence with photos and past-work links — nothing goes live before Marketplace Review.</p>

                <div className="wiz-steps">
                    {WIZ_STEPS.map((label, i) => (
                        <button key={label} className={`wiz-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => { if (i < step) { setStep(i); setErr(''); } }}>
                            <span>{i < step ? '✓' : i + 1}</span>{label}
                        </button>
                    ))}
                </div>

                {step === 0 && (
                    <div className="type-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                        {SERVICE_CATEGORY_KEYS.map((k) => {
                            const sc = SERVICE_CATEGORIES[k];
                            return (
                                <button key={k} className={`wiz-type ${d.type === k ? 'on' : ''}`} onClick={() => set({ type: k, skills: [], rateModel: sc.defaultRate })}>
                                    <span className="wiz-type-head"><Icon name={sc.icon} /> {sc.name}</span>
                                    <span className="tiny muted">{sc.blurb}</span>
                                    <span className="row-wrap" style={{ gap: 6, marginTop: 4 }}>
                    <span className="status-pill req">{sc.defaultRate}</span>
                    <span className={`status-pill ${sc.risk === 'High' ? 'red' : sc.risk === 'Medium' ? 'pending' : 'live'}`}>{sc.risk} risk</span>
                  </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {step === 1 && c && (
                    <>
                        <div className="form-grid">
                            <div className="field full"><label>Service title</label><input value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Website design & build for small businesses" /></div>
                            {FACT_FIELDS.map((f) => (
                                <div className="field" key={f.key}>
                                    <label>{f.label}</label>
                                    {f.type === 'select'
                                        ? <select value={d.facts[f.key] || ''} onChange={(e) => set({ facts: { ...d.facts, [f.key]: e.target.value } })}><option value="">Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                                        : <input value={d.facts[f.key] || ''} placeholder={f.placeholder} onChange={(e) => set({ facts: { ...d.facts, [f.key]: e.target.value } })} />}
                                </div>
                            ))}
                            <div className="field full">
                                <label>Describe the service</label>
                                <textarea rows={4} value={d.desc} onChange={(e) => set({ desc: e.target.value })} placeholder="What is included, how the work runs, what the client provides, what is excluded…" />
                            </div>
                        </div>
                        <div className="divider" />
                        <b className="small">Skills &amp; specialities</b>
                        <div className="l-chips" style={{ marginTop: 8 }}>
                            {c.skills.map((s) => (
                                <button key={s} className={`chip ${d.skills.includes(s) ? 'on' : ''}`} onClick={() => toggleSkill(s)} style={d.skills.includes(s) ? { background: 'var(--or-soft)', borderColor: 'var(--or-d)', color: 'var(--or-d)' } : null}>{s}</button>
                            ))}
                        </div>
                        <div className="row-wrap" style={{ marginTop: 10 }}>
                            <input style={{ maxWidth: 260 }} value={customSkill} onChange={(e) => setCustomSkill(e.target.value)} placeholder="Add your own skill" />
                            <button className="btn btn-white btn-sm" onClick={addCustomSkill} type="button"><Icon name="i-plus" /> Add</button>
                            {d.skills.length ? <span className="tiny muted">{d.skills.length} selected</span> : null}
                        </div>
                    </>
                )}

                {step === 2 && c && (
                    <>
                        <div className="form-grid">
                            <div className="field">
                                <label>How you charge</label>
                                <select value={d.rateModel} onChange={(e) => set({ rateModel: e.target.value })}>
                                    <option value="">Choose…</option>
                                    {RATE_MODELS.map((m) => <option key={m}>{m}</option>)}
                                </select>
                                <span className="hint">{c.rateHint}</span>
                            </div>
                            <div className="field">
                                <label>Rate (KES){d.rateModel ? <span className="hint"> · shown as “{perOf(d.rateModel)}”</span> : null}</label>
                                <input type="number" value={d.rate} onChange={(e) => set({ rate: e.target.value })} placeholder="e.g. 3500" />
                                <span className="hint">The unit is printed on the listing so clients compare honestly.</span>
                            </div>
                            <div className="field">
                                <label>Call-out / minimum fee (optional)</label>
                                <input type="number" value={d.callout} onChange={(e) => set({ callout: e.target.value })} placeholder="e.g. 1000" />
                                <span className="hint">Shown separately — Review rejects hidden fees.</span>
                            </div>
                        </div>
                        {d.rateModel === 'Per project (fixed quote)' && (
                            <label className="terms-check" style={{ marginTop: 12 }}>
                                <input type="checkbox" checked={d.negotiable} onChange={(e) => set({ negotiable: e.target.checked })} />
                                <span>Quote is a starting point — shown as “negotiable” on the listing.</span>
                            </label>
                        )}
                        <div className="flow-note" style={{ marginTop: 14 }}>
                            <Icon name="i-shield" />
                            <span>Clients never pay at hire time. You quote → they accept → you deliver → at sign-off their wallet pays your wallet, minus the {Math.round(SERVICE_COMMISSION * 100)}% platform commission.</span>
                        </div>
                    </>
                )}

                {step === 3 && c && (
                    <>
                        <b className="small">Cover image</b>
                        <div className="cover-grid">
                            {SERVICE_COVER_POOL.map((url) => (
                                <button key={url} className={`cover ${d.cover === url ? 'on' : ''}`} onClick={() => set({ cover: url })}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt="Cover option" />
                                </button>
                            ))}
                        </div>
                        <div className="divider" style={{ margin: '14px 0' }} />
                        <b className="small">Work photos</b>
                        <span className="tiny muted" style={{ marginLeft: 8 }}>pick the shots that prove the quality of past jobs</span>
                        <div className="cover-grid" style={{ marginTop: 8 }}>
                            {SERVICE_COVER_POOL.map((url) => (
                                <button key={url} className={`cover ${d.gallery.includes(url) ? 'on' : ''}`} onClick={() => toggleGallery(url)}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt="Work photo option" />
                                    {d.gallery.includes(url) ? <span className="sv-photo-tick">✓</span> : null}
                                </button>
                            ))}
                        </div>
                        <div className="divider" style={{ margin: '14px 0' }} />
                        <div className="spread">
                            <b className="small">Links to past works</b>
                            <button className="btn btn-white btn-sm" onClick={addLink} type="button"><Icon name="i-plus" /> Add a link</button>
                        </div>
                        <p className="tiny muted" style={{ margin: '4px 0 10px' }}>{c.proof}</p>
                        {d.links.length === 0 && <div className="empty-state small">No links yet — for IT and digital work, a repo, live site or case study is the strongest proof you can add.</div>}
                        <div className="stack" style={{ marginTop: 8 }}>
                            {d.links.map((x, i) => (
                                <div key={i} className="sv-link-row">
                                    <div className="form-grid" style={{ flex: 1 }}>
                                        <div className="field"><label>Title</label><input value={x.title} onChange={(e) => setLink(i, { title: e.target.value })} placeholder="e.g. E-commerce site — Nakuru Boutique" /></div>
                                        <div className="field"><label>URL</label><input value={x.url} onChange={(e) => setLink(i, { url: e.target.value })} placeholder="https://" /></div>
                                        <div className="field full"><label>What it proves (optional)</label><input value={x.note} onChange={(e) => setLink(i, { note: e.target.value })} placeholder="e.g. Full build, checkout live, 40+ orders in month one" /></div>
                                    </div>
                                    <button className="x-btn sv-link-x" onClick={() => removeLink(i)} aria-label="Remove link"><Icon name="i-x" /></button>
                                </div>
                            ))}
                        </div>
                        <div className={`notice ${proofCount > 0 ? 'green' : ''}`} style={{ marginTop: 14 }}>
                            <Icon name={proofCount > 0 ? 'i-check' : 'i-info'} />
                            <span>{proofCount} proof item{proofCount === 1 ? '' : 's'} added — at least one photo or link is required before submit.</span>
                        </div>
                    </>
                )}

                {step === 4 && c && (
                    <>
                        <div className="ticket-stub">
                            <div className="sum-row"><span>Category</span><b>{c.name}</b></div>
                            <div className="sum-row"><span>Service</span><b>{d.title || '—'}</b></div>
                            <div className="sum-row"><span>Charging</span><b>{d.rateModel || '—'}{d.rate ? ` · ${fmt(d.rate)}` : ''}</b></div>
                            {Number(d.callout) > 0 ? <div className="sum-row"><span>Call-out fee</span><b>{fmt(d.callout)}</b></div> : null}
                            <div className="sum-row"><span>Coverage</span><b>{d.facts.coverage || '—'}</b></div>
                            <div className="sum-row"><span>Skills</span><b>{d.skills.length} selected</b></div>
                            <div className="sum-row"><span>Proof</span><b>{d.gallery.length} photos · {d.links.filter((x) => x.title && x.url).length} links</b></div>
                        </div>
                        <div className="divider" />
                        <b className="small">Gig milestones this category uses</b>
                        <p className="tiny muted" style={{ margin: '4px 0 10px' }}>Every hire on this service is tracked through these steps — you post updates, the client watches progress and signs off at the end.</p>
                        <div className="stack">
                            {c.milestones.map((m, i) => (
                                <div key={m} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                                    <span className="small"><b>{String(i + 1).padStart(2, '0')}</b> · {m}</span>
                                    <span className="status-pill req">Tracked</span>
                                </div>
                            ))}
                        </div>
                        <div className="flow-note" style={{ marginTop: 14 }}>
                            <Icon name="i-shield" />
                            <span>On submit this goes to Marketplace Review. Approved services open for hire requests; every hire ends in a wallet-to-wallet checkout you can track from the Hires board.</span>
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

/* ============================== hires board ============================== */

function HiresBoard({ act }) {
    const { hires, patchHire, appendHireLog, notify } = useApp();
    const [quoteFor, setQuoteFor] = useState(null);   // hire ref awaiting a quote
    const [noteFor, setNoteFor] = useState(null);     // hire ref receiving a milestone note
    const [note, setNote] = useState('');

    const openDisputes = hires.filter((h) => h.dispute && !isResolved(h.dispute)).length;
    const paid = hires.filter((h) => h.stage === 'closed' && (h.outcome === 'paid' || h.outcome === 'released')).reduce((a, h) => a + (h.quote?.amount || 0), 0);
    const signoff = hires.filter((h) => h.stage === 'delivered').length;

    const sendQuote = (hire, { amount, timeline, note: qn }) => {
        patchHire(hire.ref, {
            quote: { amount: Number(amount), timeline, note: qn, at: nowIso() },
            stage: 'quoted',
            status: 'Quote sent — awaiting acceptance',
            when: 'Just now',
            log: [...(hire.log || []), { ts: nowIso(), by: 'provider', text: `Quote sent — KES ${Number(amount).toLocaleString('en-KE')} · ${timeline}` }],
        });
        notify(`Quote sent to ${hire.client} — awaiting acceptance.`);
        act(`Quote sent on ${hire.ref}`);
    };

    const decline = (hire) => {
        patchHire(hire.ref, {
            stage: 'closed', outcome: 'declined', status: 'Declined by the provider', when: 'Just now',
            log: [...(hire.log || []), { ts: nowIso(), by: 'provider', text: 'Hire declined — the brief does not match the service on offer.' }],
        });
        notify(`${hire.ref} declined.`);
    };

    const acceptClient = (hire) => {
        patchHire(hire.ref, acceptPatch(hire, nowIso()));
        notify(`${hire.client} accepted the quote — work starts now (demo).`);
        act(`Quote accepted on ${hire.ref}`);
    };

    const doneMilestone = (hire) => {
        const ms = hire.milestones.map((x) => x.state === 'active' ? { ...x, state: 'done', note: note.trim() || 'Done.', at: nowIso() } : x);
        const nextIdx = ms.findIndex((x) => x.state === 'todo');
        const next = nextIdx >= 0 ? ms.map((x, i) => (i === nextIdx ? { ...x, state: 'active' } : x)) : ms;
        const allDone = next.every((x) => x.state === 'done');
        const entry = note.trim() || `Milestone completed — ${hire.milestones.find((x) => x.state === 'active')?.label || 'update'}.`;
        patchHire(hire.ref, {
            milestones: next,
            stage: allDone ? 'delivered' : 'active',
            status: allDone ? 'Delivered — awaiting sign-off' : 'Work in progress',
            when: 'Just now',
            log: [...(hire.log || []), { ts: nowIso(), by: 'provider', text: entry }],
        });
        setNote(''); setNoteFor(null);
        notify(allDone ? `${hire.ref} delivered — the client can now approve & pay.` : 'Milestone update posted.');
        act(allDone ? `${hire.ref} marked delivered` : `Milestone update on ${hire.ref}`);
    };

    const nudge = (hire) => {
        appendHireLog(hire.ref, { by: 'provider', text: 'Reminder sent — the client has been asked to sign off or raise anything wrong.' });
        notify('Sign-off reminder sent to the client.');
    };

    const quotedHire = hires.find((h) => h.ref === quoteFor);

    return (
        <>
            <div className="metric-grid">
                <Metric icon="i-bolt" tone="green" value={hires.filter((h) => h.stage === 'active').length} label="Gigs in progress" />
                <Metric icon="i-check" tone="orange" value={signoff} label="Awaiting sign-off" />
                <Metric icon="i-bank" tone="purple" value={fmtShort(paid)} label="Paid through wallet" />
                <Metric icon="i-shield" tone="orange" value={openDisputes} label="Open disputes" />
            </div>

            {openDisputes > 0 && (
                <div className="notice" style={{ marginBottom: 14 }}>
                    <Icon name="i-shield" />
                    <span>A dispute freezes checkout: the client&apos;s wallet cannot pay and you cannot receive the payout until Super Admin resolves it. The dispute row shows its state on the affected card.</span>
                </div>
            )}

            <div className="kb-board">
                {HIRE_STAGES.map((st) => {
                    const cards = hires.filter((h) => h.stage === st.key);
                    return (
                        <div className="kb-col" key={st.key}>
                            <div className="kb-col-head">
                                <h5>{st.label}</h5>
                                <span className="kb-count">{cards.length}</span>
                            </div>
                            <span className="kb-hint">{st.hint}</span>
                            <div className="kb-cards">
                                {cards.map((h) => {
                                    const frozen = h.dispute && !isResolved(h.dispute);
                                    return (
                                        <div className="kb-card" key={h.ref}>
                                            <div className="kb-title">{h.title}</div>
                                            <div className="tiny muted" style={{ marginBottom: 6 }}>{h.ref} · {h.who}</div>
                                            <div className="spread" style={{ marginBottom: 6 }}>
                                                <span className="small"><Icon name="i-user" /> {h.party}</span>
                                                {h.quote ? <b>{fmt(h.quote.amount)}</b> : h.budget ? <span className="tiny muted">{h.budget}</span> : null}
                                            </div>
                                            {frozen && <div className="sv-frozen"><Icon name="i-shield" /> Dispute {h.dispute.ref} open — {h.dispute.state}. Payments frozen.</div>}
                                            {h.stage === 'new' && (
                                                <>
                                                    <p className="tiny muted" style={{ margin: '4px 0 8px' }}>{h.brief}</p>
                                                    {h.preferredStart ? <div className="tiny muted" style={{ marginBottom: 8 }}>Preferred start: {h.preferredStart}</div> : null}
                                                    <div className="kb-actions">
                                                        <button className="btn btn-or btn-sm" onClick={() => setQuoteFor(h.ref)}><Icon name="i-doc" /> Send quote</button>
                                                        <button className="btn btn-white btn-sm" onClick={() => decline(h)}>Decline</button>
                                                    </div>
                                                </>
                                            )}
                                            {h.stage === 'quoted' && (
                                                <>
                                                    <div className="sv-quote-line"><b>{fmt(h.quote.amount)}</b> · {h.quote.timeline}</div>
                                                    <p className="tiny muted" style={{ margin: '4px 0 8px' }}>{h.quote.note}</p>
                                                    <div className="kb-actions">
                                                        <button className="btn btn-white btn-sm" onClick={() => acceptClient(h)}><Icon name="i-clock" /> Simulate client acceptance</button>
                                                    </div>
                                                    <span className="kb-hint" style={{ marginTop: 6 }}>In production the client accepts from their Buyer account — this button replays that step in one browser.</span>
                                                </>
                                            )}
                                            {h.stage === 'active' && (
                                                <>
                                                    <MilestoneDots hire={h} />
                                                    {(() => {
                                                        const active = h.milestones.find((x) => x.state === 'active');
                                                        return active ? (
                                                            <>
                                                                <div className="sv-ms-active"><b>{active.label}</b><span className="tiny muted">current milestone</span></div>
                                                                {noteFor === h.ref ? (
                                                                    <div className="sv-note-box">
                                                                        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you complete? The client sees this verbatim." />
                                                                        <div className="row-wrap" style={{ marginTop: 6 }}>
                                                                            <button className="btn btn-or btn-sm" onClick={() => doneMilestone(h)}>Post &amp; mark done</button>
                                                                            <button className="btn btn-white btn-sm" onClick={() => { setNoteFor(null); setNote(''); }}>Cancel</button>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div className="kb-actions">
                                                                        <button className="btn btn-or btn-sm" onClick={() => { setNoteFor(h.ref); setNote(''); }}><Icon name="i-check" /> Mark milestone done</button>
                                                                    </div>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <div className="kb-actions"><button className="btn btn-or btn-sm" onClick={() => doneMilestone(h)}>Mark delivered</button></div>
                                                        );
                                                    })()}
                                                </>
                                            )}
                                            {h.stage === 'delivered' && !frozen && (
                                                <>
                                                    <div className="sv-quote-line"><Icon name="i-clock" /> Awaiting client sign-off — they approve &amp; pay from their wallet, or dispute.</div>
                                                    <div className="kb-actions">
                                                        <button className="btn btn-white btn-sm" onClick={() => nudge(h)}><Icon name="i-msg" /> Send reminder</button>
                                                    </div>
                                                </>
                                            )}
                                            {h.stage === 'closed' && (
                                                <div className={`sv-outcome ${h.outcome === 'declined' || h.outcome === 'cancelled' ? 'bad' : ''}`}>
                                                    <Icon name={h.outcome === 'declined' || h.outcome === 'cancelled' ? 'i-x' : 'i-check'} />
                                                    {outcomeText(h)}
                                                </div>
                                            )}
                                            <div className="kb-when">{h.when}</div>
                                        </div>
                                    );
                                })}
                                {!cards.length && <div className="kb-empty">Nothing here yet</div>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {quotedHire ? <QuoteModal hire={quotedHire} onClose={() => setQuoteFor(null)} onSend={sendQuote} /> : null}
        </>
    );
}

function MilestoneDots({ hire }) {
    const total = hire.milestones.length;
    const done = hire.milestones.filter((x) => x.state === 'done').length;
    return (
        <div className="sv-dots">
            {hire.milestones.map((x) => (
                <span key={x.key} className={`sv-dot ${x.state}`} title={x.label} />
            ))}
            <span className="tiny muted" style={{ marginLeft: 6 }}>{done}/{total} done</span>
        </div>
    );
}

function QuoteModal({ hire, onClose, onSend }) {
    const [amount, setAmount] = useState(hire.budget ? String((hire.quote?.amount) || '') : '');
    const [timeline, setTimeline] = useState('');
    const [note, setNote] = useState('');
    const [err, setErr] = useState('');

    const calc = payCalc(Number(amount) || 0);

    return (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Send hire quote">
            <div className="m-bg" onClick={onClose} />
            <div className="m-card" style={{ maxWidth: 480 }}>
                <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
                <span className="eyebrow">Hire · {hire.ref}</span>
                <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 21, margin: '4px 0 8px' }}>Quote this gig</h3>
                <p className="tiny muted" style={{ marginBottom: 10 }}>{hire.client}: “{hire.brief}”</p>
                <div className="form-grid">
                    <div className="field"><label>Quote amount (KES)</label><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 8500" /></div>
                    <div className="field"><label>Timeline</label><input value={timeline} onChange={(e) => setTimeline(e.target.value)} placeholder="e.g. One visit this week · 2 days" /></div>
                    <div className="field full"><label>What the quote covers</label><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Materials, visits, what is excluded…" /></div>
                </div>
                {Number(amount) > 0 && (
                    <div className="ticket-stub" style={{ marginTop: 12 }}>
                        <div className="sum-row"><span>Client pays at sign-off</span><b>{fmt(calc.amount)}</b></div>
                        <div className="sum-row"><span>Platform commission (8%)</span><b>− {fmt(calc.commission)}</b></div>
                        <div className="sum-row"><span>You receive in your wallet</span><b>{fmt(calc.net)}</b></div>
                    </div>
                )}
                <p className="tiny muted" style={{ marginTop: 8 }}>The client accepts from their Buyer account. No money moves until they sign off the finished work — then their wallet pays yours, minus the 8% services commission.</p>
                {err ? <p className="small" style={{ color: '#B42318' }}>{err}</p> : null}
                <div className="spread" style={{ marginTop: 14 }}>
                    <button className="btn btn-white btn-sm" onClick={onClose}>Cancel</button>
                    <button className="btn btn-or btn-sm" onClick={() => {
                        if (!amount || Number(amount) <= 0) return setErr('Enter the quote amount.');
                        if (!timeline.trim()) return setErr('Give the client a timeline.');
                        onSend(hire, { amount, timeline, note });
                        onClose();
                    }}><Icon name="i-send" /> Send quote</button>
                </div>
            </div>
        </div>
    );
}