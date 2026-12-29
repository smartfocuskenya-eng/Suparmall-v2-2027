'use client';

/* ---------------------------------------------------------------------------
   PROPERTY WORKSPACE — the supply-side workflows for the Property market,
   inside the Provider Hub (vendor terminal).

   Two tabs:
   · 'property'  — portfolio table + the six-step listing wizard
                   (category → location & facts → pricing → media → documents
                   → review & submit). Submitted drafts enter Marketplace
                   Review; a demo approval publishes them.
   · 'viewings'  — the viewing-request pipeline: a kanban of every estate-flow
                   request (seeded rows + live guest submissions from listing
                   pages), moved through new → confirmed → viewed → offer →
                   closed with the money rule of the estate flow.
--------------------------------------------------------------------------- */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { LISTINGS } from '@/lib/listings';
import { fmt, fmtShort, makeRef } from '@/lib/format';
import {
  PROPERTY_TYPES, PROPERTY_TYPE_KEYS, docsFor, DOC_STATES,
  STAGES, stageOf, viewingWithOverride, SEED_VIEWINGS,
  AMENITIES, COVER_POOL, PROPERTY_DEMO_PROVIDER, buildPropertyListing,
  visitOf, fmtDay,
} from '@/lib/property';

const WIZ_STEPS = ['Category', 'Location & facts', 'Pricing', 'Media & description', 'Documents', 'Review & submit'];

const emptyDraft = () => ({
  type: '', county: '', area: '', title: '',
  price: '', serviceCharge: '', negotiable: false,
  desc: '', cover: COVER_POOL[0], amenities: [],
  facts: {}, docs: {}, who: PROPERTY_DEMO_PROVIDER,
});

const pillTone = (stage, closed) => {
  if (stage === 'closed') return closed === 'won' ? 'live' : 'red';
  return { new: 'req', confirmed: 'prog', viewed: 'pending', offer: 'review' }[stage] || 'req';
};

export default function PropertyWorkspace({ tab, orders, act, onTrack }) {
  return tab === 'viewings'
    ? <ViewingsBoard orders={orders} act={act} onTrack={onTrack} />
    : <PropertyListings act={act} />;
}

const typeKeyOf = (l) => l.type || Object.keys(PROPERTY_TYPES).find((k) => PROPERTY_TYPES[k].name === l.cat) || '';
const purposeOf = (typeKey) => PROPERTY_TYPES[typeKey]?.purpose || 'Enquiry';

/* =============================== listings ================================ */

function PropertyListings({ act }) {
  const { propListings, updatePropListing } = useApp();
  const [wizard, setWizard] = useState(false);

  const seeded = useMemo(() => LISTINGS.filter((l) => l.m === 'property'), []);
  const all = [...propListings, ...seeded];

  const live = all.filter((l) => l.st === 'live').length;
  const inReview = all.filter((l) => l.st === 'review').length;
  const docsPending = propListings.filter((l) => docsFor(typeKeyOf(l)).some((d) => l.docs?.[d.key] !== 'verified')).length;
  const portfolio = all.filter((l) => l.st === 'live' || l.st === 'review').reduce((a, l) => a + (Number(l.pr) || 0), 0);

  const rowAction = (l) => {
    if (!l.mine) return act('Seeded catalogue rows are read-only in this prototype — create a listing to try the full lifecycle.');
    if (l.st === 'review') {
      updatePropListing(l.id, { st: 'live' });
      act(`${l.id} approved by Marketplace Review — now live in Property (demo approval).`);
    } else if (l.st === 'live') {
      updatePropListing(l.id, { st: 'paused' });
      act(`${l.id} paused — hidden from Property until you resubmit it.`);
    } else {
      updatePropListing(l.id, { st: 'review' });
      act(`${l.id} resubmitted to Marketplace Review.`);
    }
  };

  return (
    <>
      <div className="metric-grid">
        <Metric icon="i-home" tone="green" value={live} label="Live in Property" />
        <Metric icon="i-doc" tone="orange" value={inReview} label="In review" />
        <Metric icon="i-shield" tone="purple" value={docsPending} label="Docs to verify" />
        <Metric icon="i-bank" tone="orange" value={fmtShort(portfolio)} label="Portfolio value" />
      </div>

      <div className="panel">
        <div className="spread" style={{ marginBottom: 12 }}>
          <h4 style={{ margin: 0 }}><Icon name="i-home" /> Property portfolio</h4>
          <button className="btn btn-or btn-sm" onClick={() => setWizard(true)}><Icon name="i-plus" /> New property listing</button>
        </div>
        <div className="table-scroll">
          <table className="tbl">
            <thead><tr><th>Listing</th><th>Purpose</th><th>Price</th><th>Documents</th><th>Status</th><th>Enquiries</th><th>Next action</th><th /></tr></thead>
            <tbody>
              {all.map((l) => {
                const typeKey = typeKeyOf(l);
                const docs = docsFor(typeKey);
                const verified = l.mine ? docs.filter((d) => l.docs?.[d.key] === 'verified').length : null;
                const enquiries = SEED_VIEWINGS.filter((v) => v.listingId === l.id).length;
                return (
                  <tr key={l.id}>
                    <td><Link href={`/listing/${l.id}`} className="linkish">{l.title}</Link><span className="tiny muted" style={{ display: 'block' }}>{l.id} · {l.cat}{l.mine ? ' · created in this browser' : ''}</span></td>
                    <td><span className="status-pill req">{l.purpose || purposeOf(typeKey)}</span></td>
                    <td>{fmt(l.pr)}{l.per ? <span className="tiny muted"> {l.per}</span> : null}</td>
                    <td>{l.mine
                      ? <span className={`status-pill ${verified === docs.length ? 'live' : verified === 0 ? 'red' : 'pending'}`}>{verified}/{docs.length} verified</span>
                      : <span className={`status-pill ${l.st === 'live' ? 'live' : 'pending'}`}>{l.st === 'live' ? 'Title verified' : 'Review pending'}</span>}
                    </td>
                    <td><span className={`status-pill ${l.st === 'live' ? 'live' : l.st === 'review' ? 'pending' : 'req'}`}>{l.st === 'live' ? 'Live' : l.st === 'review' ? 'In review' : 'Paused'}</span></td>
                    <td>{enquiries}</td>
                    <td className="small muted">{l.st === 'live' ? 'Fulfil viewing requests' : l.st === 'review' ? 'Marketplace Review checks title & mandate' : 'Resubmit when ready'}</td>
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
          <h4><Icon name="i-shield" /> How a property goes live</h4>
          <div className="stack small" style={{ color: '#3D4E58' }}>
            <span><b>1. Draft in the wizard</b> — category-aware fields: a plot asks for acres and zoning, a short-let asks for nightly rate and minimum stay.</span>
            <span><b>2. Documents verified</b> — title deed, mandate, KRA PIN; land and off-plan also need a title search and county approval.</span>
            <span><b>3. Marketplace Review</b> — nothing goes live before a reviewer has seen the documents. High-risk categories get a title-search check.</span>
            <span><b>4. Live with enquiries open</b> — published ≠ bookable: Property takes viewing requests, never a checkout.</span>
          </div>
        </div>
        <div className="panel">
          <h4><Icon name="i-bank" /> Money rule</h4>
          <p className="small" style={{ color: '#3D4E58' }}>
            No payment is taken to enquire or view. In production, a deposit would only move after a written offer and would be held until
            transfer and handover. Suparmall charges a 2% closure fee on agency sales — never a viewing fee.
          </p>
          <div className="fact-grid" style={{ marginTop: 12 }}>
            <div className="fact"><span>Enquiry stage</span><b>No money moves</b></div>
            <div className="fact"><span>After written offer</span><b>Deposit held to transfer</b></div>
            <div className="fact"><span>Closure</span><b>2% on agency sales</b></div>
          </div>
        </div>
      </div>

      <div className="notice" style={{ marginTop: 16 }}>
        <Icon name="i-bolt" />
        <span>Listings you create are stored in this browser and labelled “created in this browser”, consistent with the prototype’s demo data rules. Seed rows are read-only.</span>
      </div>

      {wizard ? <ListingWizard onClose={() => setWizard(false)} /> : null}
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

function ListingWizard({ onClose }) {
  const { addPropListing, notify } = useApp();
  const [step, setStep] = useState(0);
  const [d, setD] = useState(emptyDraft);
  const [err, setErr] = useState('');
  const set = (patch) => { setD((v) => ({ ...v, ...patch })); setErr(''); };

  const t = PROPERTY_TYPES[d.type];
  const docs = d.type ? docsFor(d.type) : [];
  const verifiedCount = docs.filter((x) => d.docs[x.key] === 'verified').length;

  const validate = () => {
    if (step === 0 && !d.type) return 'Choose the category that matches what you are listing.';
    if (step === 1) {
      if (d.title.trim().length < 8) return 'Write a listing title buyers will recognise (at least 8 characters).';
      if (!d.county.trim()) return 'Enter the county where the property is.';
      if (!d.area.trim()) return 'Enter the area, estate or neighbourhood.';
    }
    if (step === 2) {
      if (!d.price || Number(d.price) <= 0) return 'Enter the asking figure — Review rejects listings without a price.';
    }
    if (step === 3 && d.desc.trim().length < 20) return 'Describe the property in at least 20 characters — what would a buyer ask first?';
    if (step === 4) {
      const missing = docs.filter((x) => d.docs[x.key] !== 'verified').map((x) => x.label);
      if (missing.length) return `Verify every required document before submitting: ${missing.join(', ')}. Marketplace Review checks them.`;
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
    const listing = buildPropertyListing({ ...d, id: makeRef('PR') });
    addPropListing(listing);
    notify(`${listing.id} submitted to Marketplace Review — title & mandate checks start next (demo).`);
    onClose();
  };

  const setDoc = (key, state) => setD((v) => ({ ...v, docs: { ...v.docs, [key]: state } }));

  return (
    <div className="modal on" role="dialog" aria-modal="true" aria-label="New property listing wizard">
      <div className="m-bg" onClick={onClose} />
      <div className="m-card wiz-card">
        <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>

        <span className="eyebrow">Provider Hub · Property</span>
        <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 23, margin: '4px 0 2px' }}>Publish a property listing</h3>
        <p className="tiny muted" style={{ marginBottom: 12 }}>Each subtype has its own form — a plot is not a short-let. Nothing goes live before Marketplace Review.</p>

        <div className="wiz-steps">
          {WIZ_STEPS.map((label, i) => (
            <button key={label} className={`wiz-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => { if (i < step) { setStep(i); setErr(''); } }}>
              <span>{i < step ? '✓' : i + 1}</span>{label}
            </button>
          ))}
        </div>

        {step === 0 && (
          <div className="type-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {PROPERTY_TYPE_KEYS.map((k) => {
              const pt = PROPERTY_TYPES[k];
              return (
                <button key={k} className={`wiz-type ${d.type === k ? 'on' : ''}`} onClick={() => set({ type: k, docs: {}, facts: {} })}>
                  <span className="wiz-type-head"><Icon name={pt.icon} /> {pt.name}</span>
                  <span className="tiny muted">{pt.blurb}</span>
                  <span className="row-wrap" style={{ gap: 6, marginTop: 4 }}>
                    <span className="status-pill req">{pt.purpose}</span>
                    <span className={`status-pill ${pt.risk === 'High' ? 'red' : pt.risk === 'Medium' ? 'pending' : 'live'}`}>{pt.risk} risk</span>
                    {pt.per ? <span className="tiny muted">{pt.per}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step === 1 && t && (
          <>
            <div className="form-grid">
              <div className="field full"><label>Listing title</label><input value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. 3-Bedroom Apartment — Kilimani" /></div>
              <div className="field"><label>County</label><input value={d.county} onChange={(e) => set({ county: e.target.value })} placeholder="e.g. Nairobi" /></div>
              <div className="field"><label>Area / estate</label><input value={d.area} onChange={(e) => set({ area: e.target.value })} placeholder="e.g. Kilimani" /></div>
            </div>
            <div className="divider" />
            <b className="small">Facts for {t.name}</b>
            <div className="form-grid" style={{ marginTop: 8 }}>
              {t.facts.map((f) => (
                <div className="field" key={f.key}>
                  <label>{f.label}</label>
                  {f.type === 'select'
                    ? <select value={d.facts[f.key] || ''} onChange={(e) => set({ facts: { ...d.facts, [f.key]: e.target.value } })}><option value="">Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                    : <input type={f.type} value={d.facts[f.key] || ''} placeholder={f.placeholder} onChange={(e) => set({ facts: { ...d.facts, [f.key]: e.target.value } })} />}
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && t && (
          <>
            <div className="form-grid">
              <div className="field">
                <label>{t.priceLabel} (KES){t.per ? <span className="hint"> · charged {t.per}</span> : null}</label>
                <input type="number" value={d.price} onChange={(e) => set({ price: e.target.value })} placeholder="e.g. 8500000" />
                <span className="hint">{t.priceHint}</span>
              </div>
              {(d.type === 'res-rent' || d.type === 'commercial') && (
                <div className="field"><label>Service charge (KES/month)</label><input type="number" value={d.serviceCharge} onChange={(e) => set({ serviceCharge: e.target.value })} placeholder="e.g. 5000" /></div>
              )}
            </div>
            {(d.type === 'res-sale' || d.type === 'land' || d.type === 'offplan') && (
              <label className="terms-check" style={{ marginTop: 12 }}>
                <input type="checkbox" checked={d.negotiable} onChange={(e) => set({ negotiable: e.target.checked })} />
                <span>Price is negotiable — shown as “negotiable” on the listing.</span>
              </label>
            )}
            <div className="flow-note" style={{ marginTop: 14 }}>
              <Icon name="i-shield" />
              <span>The charging unit is shown on every listing — sale price, monthly rent or nightly rate — so buyers compare honestly. Enquiries never take a payment.</span>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <b className="small">Cover image</b>
            <div className="cover-grid">
              {COVER_POOL.map((url) => (
                <button key={url} className={`cover ${d.cover === url ? 'on' : ''}`} onClick={() => set({ cover: url })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Cover option" />
                </button>
              ))}
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Description</label>
              <textarea rows={4} value={d.desc} onChange={(e) => set({ desc: e.target.value })} placeholder="What is included, condition, what is nearby, who holds the mandate…" />
            </div>
            <b className="small" style={{ display: 'block', marginTop: 12 }}>Amenities & highlights</b>
            <div className="chip-picker">
              {AMENITIES.map((a) => (
                <button key={a} className={`chip-btn ${d.amenities.includes(a) ? 'on' : ''}`} onClick={() => set({ amenities: d.amenities.includes(a) ? d.amenities.filter((x) => x !== a) : [...d.amenities, a] })}>{a}</button>
              ))}
            </div>
          </>
        )}

        {step === 4 && t && (
          <>
            <div className="spread" style={{ marginBottom: 10 }}>
              <b className="small">Documents for {t.name} — Review checks these before anything goes live</b>
              <span className={`status-pill ${verifiedCount === docs.length ? 'live' : 'pending'}`}>{verifiedCount}/{docs.length} verified</span>
            </div>
            <div className="doc-progress"><span style={{ width: `${docs.length ? (verifiedCount / docs.length) * 100 : 0}%` }} /></div>
            <div className="doc-list">
              {docs.map((doc) => (
                <div className="doc-row" key={doc.key}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <b className="small">{doc.label}</b>
                    <span className="tiny muted" style={{ display: 'block' }}>{doc.why}</span>
                  </div>
                  <div className="doc-states">
                    {DOC_STATES.map((s) => (
                      <button key={s} className={`doc-state ${s} ${d.docs[doc.key] === s ? 'on' : ''}`} onClick={() => setDoc(doc.key, s)}>
                        {s === 'verified' ? 'Verified' : s === 'pending' ? 'Pending' : 'Missing'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-white btn-sm" style={{ marginTop: 10 }} onClick={() => { const all = {}; docs.forEach((x) => { all[x.key] = 'verified'; }); set({ docs: all }); }}>
              Mark all verified (demo upload)
            </button>
            <div className="notice" style={{ marginTop: 12 }}>
              <Icon name="i-shield" />
              <span>Land, sale and off-plan listings require an official title search — the highest-risk documents on the platform. A listing with missing documents cannot be submitted.</span>
            </div>
          </>
        )}

        {step === 5 && t && (
          <>
            <div className="summary-box">
              <div className="sum-row"><span>Category</span><b>{t.name} · {t.purpose}</b></div>
              <div className="sum-row"><span>Title</span><b>{d.title}</b></div>
              <div className="sum-row"><span>Location</span><b>{[d.area, d.county].filter(Boolean).join(', ')}</b></div>
              <div className="sum-row"><span>Price</span><b>{fmt(d.price)} {t.per}{d.negotiable ? ' · negotiable' : ''}</b></div>
              {d.serviceCharge ? <div className="sum-row"><span>Service charge</span><b>{fmt(d.serviceCharge)}/month</b></div> : null}
              {Object.entries(d.facts).filter(([, v]) => v).map(([k, v]) => {
                const f = t.facts.find((x) => x.key === k);
                return <div className="sum-row" key={k}><span>{f?.label || k}</span><b>{v}</b></div>;
              })}
              <div className="sum-row"><span>Amenities</span><b>{d.amenities.length ? d.amenities.join(', ') : '—'}</b></div>
              <div className="sum-row"><span>Documents</span><b>{verifiedCount}/{docs.length} verified</b></div>
              <div className="sum-row"><span>Listed by</span><b>{d.who} · Agent mandate on file</b></div>
            </div>
            <div className="flow-note" style={{ marginTop: 14 }}>
              <Icon name="i-eye" />
              <span>On submission this listing enters <b>Marketplace Review</b> with state “Published · in review”. When approved it goes live with <b>enquiries open</b> — viewing requests land in the Viewings &amp; offers pipeline, never a checkout.</span>
            </div>
          </>
        )}

        {err ? <div className="form-error" style={{ marginTop: 12 }}>{err}</div> : null}

        <div className="spread" style={{ marginTop: 16 }}>
          <button className="btn btn-white" onClick={back} disabled={step === 0}><Icon name="i-chev" /> Back</button>
          <div className="row-wrap">
            {step < WIZ_STEPS.length - 1
              ? <button className="btn btn-or" onClick={next}>Continue <Icon name="i-arrow" /></button>
              : <button className="btn btn-or" onClick={submit}><Icon name="i-check" /> Submit to Marketplace Review</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =============================== pipeline ================================ */

function ViewingsBoard({ orders, act, onTrack }) {
  const { viewStages, setViewStage, ready } = useApp();
  const [offerFor, setOfferFor] = useState(null);
  const [offerAmt, setOfferAmt] = useState('');

  const live = useMemo(() => (orders || []).filter((o) => o.flow === 'estate'), [orders]);
  const rows = useMemo(() => [...live, ...SEED_VIEWINGS].map((v) => viewingWithOverride(v, viewStages)), [live, viewStages]);

  /* Materialised slots of confirmed viewings, per row. Built after mount
     (ready) so the server render stays deterministic — relative seed dates
     resolve to the same day on both sides of hydration. */
  const visits = useMemo(() => {
    if (!ready) return {};
    const out = {};
    rows.forEach((v) => {
      if (stageOf(v, viewStages) !== 'confirmed') return;
      const visit = visitOf(v, viewStages);
      if (visit) out[v.ref] = visit;
    });
    return out;
  }, [rows, viewStages, ready]);

  /* Two confirmed viewings on the same provider's diary at the same date and
     window — the exact clash the visitor calendar warns about. */
  const clashes = useMemo(() => {
    const bySlot = {};
    rows.forEach((v) => {
      const x = visits[v.ref];
      if (!x) return;
      const k = v.who + '|' + x.date + '|' + x.time;
      (bySlot[k] = bySlot[k] || []).push(v.ref);
    });
    const out = {};
    Object.values(bySlot).forEach((refs) => {
      if (refs.length > 1) refs.forEach((r) => { out[r] = true; });
    });
    return out;
  }, [rows, visits]);

  const stageRows = (key) => rows.filter((v) => stageOf(v, viewStages) === key);
  const wonValue = rows
    .filter((v) => {
      const o = viewStages[v.ref];
      const closed = (o && typeof o === 'object' ? o.closed : null) || v.closed;
      return stageOf(v, viewStages) === 'closed' && closed === 'won';
    })
    .reduce((a, v) => a + (Number(v.offer) || 0), 0);

  const move = (v, stage, extra, message) => {
    setViewStage(v.ref, stage, extra);
    act(message);
    setOfferFor(null);
    setOfferAmt('');
  };

  const defaultOffer = (v) => {
    const l = LISTINGS.find((x) => x.id === v.listingId);
    return l && l.pr ? Math.round((l.pr * 0.9) / 1000) * 1000 : '';
  };

  return (
    <>
      <div className="metric-grid">
        <Metric icon="i-eye" value={stageRows('new').length} label="New requests" />
        <Metric icon="i-cal" value={stageRows('confirmed').length + stageRows('viewed').length} label="Active viewings" />
        <Metric icon="i-msg" value={stageRows('offer').length} label="Offers in negotiation" />
        <Metric icon="i-bank" value={fmtShort(wonValue)} label="Closed — won value" />
      </div>

      <div className="panel">
        <div className="spread" style={{ marginBottom: 4 }}>
          <h4 style={{ margin: 0 }}><Icon name="i-eye" /> Viewings &amp; offers — the estate flow, provider side</h4>
          <span className="tiny muted">{rows.length} viewing requests · live guest requests merge automatically</span>
        </div>
        <p className="small muted" style={{ marginBottom: 14 }}>
          No money moves at enquiry — confirm, show, negotiate in writing, then close. A deposit would only be taken after a written offer, and the 2% closure fee applies to agency sales.
        </p>
        <div className="kb-board">
          {STAGES.map((st) => {
            const items = stageRows(st.key);
            return (
              <div className="kb-col" key={st.key}>
                <div className="kb-col-head">
                  <b>{st.label}</b>
                  <span className="kb-count">{items.length}</span>
                </div>
                <span className="tiny muted kb-hint">{st.hint}</span>
                <div className="kb-cards">
                  {items.map((v) => {
                    const s = stageOf(v, viewStages);
                    const o = viewStages[v.ref];
                    const closed = (o && typeof o === 'object' ? o.closed : null) || v.closed;
                    return (
                      <div className="kb-card" key={v.ref}>
                        <button className="kb-title" onClick={() => onTrack(v)} title="Open the tracking drawer">
                          {v.title}
                        </button>
                        <span className="tiny muted">{v.party}{v.phone ? ` · ${v.phone}` : ''}</span>
                        <span className="tiny muted">{v.meta}</span>
                        {visits[v.ref] ? (
                          <span className={'kb-when' + (clashes[v.ref] ? ' clash' : '')}>
                            <Icon name="i-cal" /> {fmtDay(visits[v.ref].date)} · {visits[v.ref].time}
                            {clashes[v.ref] ? ' — same slot as another viewing' : ''}
                          </span>
                        ) : null}
                        {v.offer ? <span className="kb-offer">Offer {fmt(v.offer)}</span> : null}
                        <div className="row-wrap" style={{ gap: 6 }}>
                          <span className={`status-pill ${pillTone(s, closed)}`}>{v.status}</span>
                        </div>
                        <span className="tiny muted">{v.ref} · {v.when}</span>

                        {s === 'new' && (
                          <div className="kb-actions">
                            <button
                              className="btn btn-or btn-sm"
                              onClick={() => {
                                const visit = visitOf(v, viewStages);
                                move(
                                  v,
                                  'confirmed',
                                  { status: 'Viewing confirmed', next: 'Meet the buyer at the agreed time', ...(visit ? { visit } : {}) },
                                  visit
                                    ? `Viewing confirmed — ${v.party} on ${v.title}, ${fmtDay(visit.date)} at ${visit.time}.`
                                    : `Viewing confirmed — ${v.party} on ${v.title}.`,
                                );
                              }}
                            >
                              Confirm
                            </button>
                            <button className="btn btn-white btn-sm" onClick={() => act(`New time proposed to ${v.name || v.party} — awaiting their reply (demo messenger).`)}>Propose new time</button>
                            <button className="btn btn-white btn-sm" onClick={() => move(v, 'closed', { status: 'Closed lost — request declined', closed: 'lost', next: 'Send alternatives from the portfolio' }, `Request declined — ${v.title} stays on the market.`)}>Decline</button>
                          </div>
                        )}
                        {s === 'confirmed' && (
                          <div className="kb-actions">
                            <button className="btn btn-or btn-sm" onClick={() => move(v, 'viewed', { status: 'Viewing done — follow up', next: 'Send follow-up within 24 hrs' }, `Viewing marked done — follow up with ${v.name || v.party} while it is fresh.`)}>Mark viewed</button>
                            <button className="btn btn-white btn-sm" onClick={() => move(v, 'closed', { status: 'Closed lost — buyer no-show', closed: 'lost', next: 'Offer another slot' }, 'Marked as a no-show — offer another slot by message.')}>No-show</button>
                          </div>
                        )}
                        {s === 'viewed' && (
                          <div className="kb-actions">
                            {offerFor === v.ref ? (
                              <div className="kb-offer-form">
                                <input type="number" value={offerAmt} placeholder={String(defaultOffer(v) || 'Offer amount (KES)')} onChange={(e) => setOfferAmt(e.target.value)} />
                                <button className="btn btn-or btn-sm" onClick={() => {
                                  const n = Number(offerAmt);
                                  if (!n || n <= 0) return act('Enter the offer amount in KES before saving.');
                                  move(v, 'offer', { status: 'Offer received — negotiating', offer: n, next: 'Respond to the offer in writing' }, `Offer of ${fmt(n)} recorded on ${v.title} — negotiate in writing.`);
                                }}>Save offer</button>
                              </div>
                            ) : (
                              <button className="btn btn-or btn-sm" onClick={() => { setOfferFor(v.ref); setOfferAmt(String(defaultOffer(v) || '')); }}><Icon name="i-msg" /> Record offer</button>
                            )}
                            <button className="btn btn-white btn-sm" onClick={() => move(v, 'closed', { status: 'Closed lost — went quiet after viewing', closed: 'lost', next: 'Keep on the mailing list' }, `Marked lost — ${v.name || v.party} stays on the mailing list.`)}>Not interested</button>
                          </div>
                        )}
                        {s === 'offer' && (
                          <div className="kb-actions">
                            <button className="btn btn-or btn-sm" onClick={() => move(v, 'closed', { status: 'Closed won — agreement in progress', closed: 'won', next: 'Deposit only after a written offer' }, `Deal won on ${v.title} — the 2% closure fee would appear on the Commission ledger (demo).`)}>Accept — mark won</button>
                            <button className="btn btn-white btn-sm" onClick={() => move(v, 'closed', { status: 'Closed lost — negotiation ended', closed: 'lost', next: 'Record what the buyer wanted' }, 'Negotiation closed as lost — the reason is noted for the owner.')}>Mark lost</button>
                          </div>
                        )}
                        {s === 'closed' && (
                          <div className="kb-actions">
                            <span className={`status-pill ${closed === 'won' ? 'live' : 'red'}`}>{closed === 'won' ? 'Won — fee on closure (demo)' : 'Lost — follow up later'}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {!items.length ? <div className="kb-empty">Nothing here right now</div> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="detail-grid" style={{ marginTop: 16 }}>
        <div className="panel">
          <h4><Icon name="i-cal" /> Viewing etiquette that wins deals</h4>
          <div className="stack small" style={{ color: '#3D4E58' }}>
            <span><b>Confirm within hours</b> — the median Suparmall response target is under 1 hour for property enquiries.</span>
            <span><b>Accompany the viewing</b> — the seeded mandate rule: an Agent meets every buyer, keys never leave the office unmanaged.</span>
            <span><b>Follow up in 24 hrs</b> — every “viewing done” card expects a written follow-up while the visit is fresh.</span>
            <span><b>Put offers in writing</b> — accepted offers move to a written agreement; deposits are held until transfer (production rule).</span>
          </div>
        </div>
        <div className="panel">
          <h4><Icon name="i-users" /> Straight into the CRM</h4>
          <p className="small" style={{ color: '#3D4E58' }}>
            Every buyer or tenant on this board is a CRM contact — their segment, preferred channel and lifetime value update as viewings
            become agreements. Lost deals stay on the mailing list with a reason; that is how a pipeline becomes next month’s instructions.
          </p>
          <div className="row-wrap" style={{ marginTop: 12 }}>
            <Link className="btn btn-white btn-sm" href="/dashboard/vendor">Open Clients &amp; CRM <Icon name="i-arrow" /></Link>
          </div>
        </div>
      </div>
    </>
  );
}
