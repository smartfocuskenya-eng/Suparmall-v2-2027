'use client';

/* Verified Host — guided listing wizard.
   Stage/section structure comes from lib/bookings-ops.js per booking type.
   Drafts persist locally; submission creates a demo listing record and runs
   the automatic task engine (publishing trigger). */

import { useEffect, useMemo, useState } from 'react';
import Icon from '../Icon';
import DemoDisclosure from '../DemoDisclosure';
import { OPS_MODULES, moduleCatalog, saveDraft, loadDraft, deleteDraft, saveOpsListing, listOpsListings, wizardProgress, runTrigger } from '@/lib/bookings-ops';

function Field({ field, value, onChange, catalog }) {
  const [label, type, required, options, placeholder] = field;
  const common = { value: value ?? '', onChange: (e) => onChange(label, e.target.value), placeholder: placeholder || '' };
  if (type === 'textarea') return <textarea rows={2} {...common} />;
  if (type === 'select') return <select {...common}><option value="">Select…</option>{(options || []).map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  if (type === 'catalog') {
    const selected = String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
    const toggle = (item) => {
      const next = selected.includes(item) ? selected.filter((s) => s !== item) : [...selected, item];
      onChange(label, next.join(', '));
    };
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(catalog || []).map(([cat, items]) => (
          <div key={cat}>
            <div className="tiny muted" style={{ fontWeight: 700, marginBottom: 4 }}>{cat}</div>
            <div className="fx-checks">
              {items.map((item) => (
                <button type="button" key={item} className={`chip${selected.includes(item) ? ' on' : ''}`} onClick={() => toggle(item)}>{item}</button>
              ))}
            </div>
          </div>
        ))}
        {selected.length ? <div className="tiny muted">Selected: {selected.length} item(s)</div> : null}
      </div>
    );
  }
  return <input type={type === 'number' ? 'number' : type === 'date' ? 'date' : type === 'time' ? 'time' : 'text'} {...common} />;
}

export default function ListingWizard({ slug, onClose }) {
  const wizardCfg = useMemo(() => OPS_MODULES[slug]?.wizard || null, [slug]);
  const catalog = useMemo(() => moduleCatalog(slug), [slug]);

  const [step, setStep] = useState(0);
  const [data, setData] = useState({});
  const [draftNote, setDraftNote] = useState('');
  const [savedId, setSavedId] = useState(null);
  const [done, setDone] = useState(false);
  const [mine, setMine] = useState([]);

  useEffect(() => {
    const d = loadDraft(slug);
    if (d) { setData(d.data || {}); setStep(Math.min(d.step || 0, wizardCfg.stages.length - 1)); setDraftNote(`Draft restored from ${new Date(d.updatedAt).toLocaleString()}`); }
    setMine(listOpsListings(slug));
  }, [slug, wizardCfg]);

  if (!wizardCfg) return null;

  const stage = wizardCfg.stages[step];
  const progress = wizardProgress(wizardCfg, data);
  const set = (k, v) => setData((s) => ({ ...s, [k]: v }));

  const persistDraft = (nextStep) => {
    const d = saveDraft(slug, { step: nextStep ?? step, data, id: savedId });
    if (d) { setSavedId(d.key); setDraftNote(`Draft saved ${new Date().toLocaleTimeString()}`); }
  };

  const goto = (n) => { const clamped = Math.max(0, Math.min(n, wizardCfg.stages.length - 1)); setStep(clamped); persistDraft(clamped); };

  const submit = () => {
    const title = data['Property name'] || data['Venue name'] || data['Event title'] || data['Product name'] || data['Service name'] || data['Business name'] || data['Make & model'] || `${slug} listing`;
    const id = `${slug.toUpperCase().slice(0, 3)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    saveOpsListing(slug, { id, title, step, data, pct: progress.pct });
    deleteDraft(savedId || `${slug}-draft`);
    runTrigger(slug, 'listing_submitted', { ref: id });
    setDone(true); setMine(listOpsListings(slug));
  };

  if (done) {
    return (
      <div style={{ padding: 6 }}>
        <div className="confirm-hero">
          <div className="big-check"><Icon name="i-check" style={{ width: 40, height: 40, color: 'var(--gr)' }} /></div>
          <h2>Submitted for review</h2>
          <p className="small muted">The listing was saved to this browser as a demo record and moved to <b>Submitted for review</b>. A platform reviewer must approve it before it becomes Published — and Published still differs from Available and Bookable.</p>
        </div>
        <div className="panel" style={{ marginTop: 10, padding: 14 }}>
          <h4 style={{ fontSize: 14 }}><Icon name="i-bolt" /> Automatic work created (task engine)</h4>
          <p className="tiny muted" style={{ margin: '4px 0 8px' }}>In production, submission creates review/operations tasks for the right roles. Here the demo engine queued them.</p>
          <div className="stack" style={{ gap: 6 }}>
            <div className="check-line tiny"><Icon name="i-check" /><span>Listing review task → platform reviewer</span></div>
            <div className="check-line tiny"><Icon name="i-check" /><span>Operations setup task → {slug === 'stays' ? 'Stay Operations Manager' : slug === 'events' ? 'Event Manager' : 'Operations role'}</span></div>
          </div>
        </div>
        <DemoDisclosure compact />
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <button className="btn btn-white" style={{ flex: 1 }} onClick={onClose}>Back to workspace</button>
          <button className="btn btn-or" style={{ flex: 1 }} onClick={() => { setDone(false); setData({}); setStep(0); setSavedId(null); setDraftNote(''); }}>Create another</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 4 }}>
      <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
        <div>
          <span className="eyebrow">Verified Host · listing wizard</span>
          <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 22, margin: '4px 0 2px' }}>{wizardCfg.name}</h3>
          <span className="tiny muted">{wizardCfg.unit} · Stage {step + 1} of {wizardCfg.stages.length}: {stage.name}</span>
        </div>
        <button className="x-btn" onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
      </div>

      {/* stage progress */}
      <div style={{ display: 'flex', gap: 4, margin: '6px 0 12px', flexWrap: 'wrap' }}>
        {wizardCfg.stages.map((s, i) => (
          <button key={s.name} onClick={() => goto(i)} className={`chip${i === step ? ' on' : ''}`} style={{ fontSize: 11 }}>
            {i < step ? '✓ ' : ''}{s.name}
          </button>
        ))}
      </div>
      <div className="tiny muted" style={{ marginBottom: 4 }}>Sections completed: {progress.done}/{progress.total} ({progress.pct}%)</div>
      <div style={{ height: 6, background: 'var(--line)', borderRadius: 99, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ width: `${progress.pct}%`, height: '100%', background: 'var(--or)', transition: 'width .3s' }} />
      </div>

      {stage.sections.map((section) => (
        <div key={section.name} style={{ marginBottom: 14 }}>
          <div className="spread" style={{ marginBottom: 6 }}>
            <h4 style={{ fontSize: 13.5, margin: 0 }}>{section.name}</h4>
            <span className="tiny muted">{stage.name}</span>
          </div>
          <div className="form-grid">
            {(section.fields || []).map((f) => (
              <div className={`field${f[1] === 'textarea' || f[1] === 'catalog' || f[0].length > 30 ? ' full' : ''}`} key={f[0]}>
                <label>{f[0]}{f[2] ? ' *' : ''}</label>
                <Field field={f} value={data[f[0]]} onChange={set} catalog={catalog?.categories} />
              </div>
            ))}
          </div>
        </div>
      ))}

      {draftNote ? <div className="tiny muted" style={{ marginTop: 4 }}><Icon name="i-check" /> {draftNote} — drafts are per browser (demo).</div> : null}

      <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
        <button className="btn btn-white" onClick={() => goto(step - 1)} disabled={step === 0}>Back</button>
        <button className="btn btn-white" onClick={() => persistDraft()}><Icon name="i-file" /> Save draft</button>
        {step < wizardCfg.stages.length - 1 ? (
          <button className="btn btn-or" style={{ flex: 1 }} onClick={() => goto(step + 1)}>Next: {wizardCfg.stages[step + 1].name}</button>
        ) : (
          <button className="btn btn-or" style={{ flex: 1.4 }} onClick={submit}><Icon name="i-check" /> Preview & submit for review</button>
        )}
      </div>

      {mine.length ? (
        <div className="panel" style={{ marginTop: 16, padding: 12 }}>
          <h4 style={{ fontSize: 13, marginBottom: 6 }}><Icon name="i-doc" /> Your submitted listings (demo, this browser)</h4>
          <div className="stack" style={{ gap: 6 }}>
            {mine.map((m) => (
              <div className="spread tiny" key={m.id} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 4 }}>
                <span><b>{m.id}</b> · {m.title}</span>
                <span className="status-pill req">{m.status}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <DemoDisclosure compact />
    </div>
  );
}
