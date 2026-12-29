'use client';

/* BUSINESS ONBOARDING (prototype)
   A customer starts a business from their personal account — never a new
   account, always a new workspace. Steps: identity → details → marketplace
   activities → verification (demo-simulated) → workspace ready. */

import { useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import { startBusiness, MKT_MODULES } from '@/lib/identity';

export default function BusinessOnboarding({ onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', registration: '', modules: [] });
  const [created, setCreated] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleModule = (id) => setForm((f) => ({
    ...f,
    modules: f.modules.includes(id) ? f.modules.filter((m) => m !== id) : [...f.modules, id],
  }));

  const next = () => {
    setError('');
    if (step === 1) {
      if (!form.name.trim()) return setError('Enter the business or trading name.');
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!form.modules.length) return setError('Choose at least one marketplace activity for this business.');
      setStep(3);
      return;
    }
    const biz = startBusiness({ name: form.name, registration: form.registration, modules: form.modules });
    setCreated(biz);
    onCreated?.(biz);
  };

  if (created) {
    return (
      <div style={{ padding: 6 }}>
        <div className="confirm-hero">
          <div className="big-check"><Icon name="i-check" style={{ width: 40, height: 40, color: 'var(--gr)' }} /></div>
          <h2>{created.name} is ready (demo)</h2>
          <p className="small muted">
            Business verification is simulated in this prototype. In production the registration details would be
            checked before the workspace activates. Your customer profile is untouched — same account, new workspace.
          </p>
        </div>
        <div className="panel" style={{ padding: 14, marginTop: 10 }}>
          <h4><Icon name="i-bolt" /> Activated marketplace activities</h4>
          <div className="stack" style={{ marginTop: 8 }}>
            {(created.modules || []).map((m) => {
              const def = MKT_MODULES.find((d) => d.id === m.id);
              return (
                <div className="spread tiny" key={m.id} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 6 }}>
                  <span><Icon name={def.icon} /> <b>{def.name}</b> — {def.blurb}</span>
                  <Link className="btn btn-white btn-sm" href={def.workspace.href}>{def.workspace.label}</Link>
                </div>
              );
            })}
          </div>
        </div>
        <button className="btn btn-or" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Back to account home</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 4 }}>
      <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <span className="eyebrow">Same account · new workspace</span>
          <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 22, margin: '4px 0 2px' }}>Start a business</h3>
          <span className="tiny muted">Your personal customer profile keeps working exactly as before.</span>
        </div>
        <button className="x-btn" onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
      </div>

      <div className="fx-checks" style={{ margin: '10px 0 14px' }}>
        {['Business details', 'Marketplace activities', 'Verification'].map((s, i) => (
          <button key={s} className={`chip${i + 1 === step ? ' on' : i + 1 < step ? ' done-chip' : ''}`} onClick={() => i + 1 < step && setStep(i + 1)}>{i + 1 < step ? '✓ ' : ''}{s}</button>
        ))}
      </div>

      {step === 1 && (
        <div className="form-grid">
          <div className="field full"><label>Business / trading name *</label><input value={form.name} onChange={set('name')} placeholder="e.g. Kaunda Enterprises Ltd" /></div>
          <div className="field full"><label>Business registration number (optional in demo)</label><input value={form.registration} onChange={set('registration')} placeholder="e.g. KE-2019-44820" /></div>
          <div className="notice full" style={{ gridColumn: '1 / -1' }}>
            <Icon name="i-shield" />
            <span className="tiny">One business can operate several marketplaces — a shop plus a property agency, or accommodation only. You activate what it is eligible for.</span>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <p className="small muted" style={{ marginBottom: 10 }}>Choose what this business will offer. Each activity opens its own workspace inside this same account.</p>
          <div className="detail-grid">
            {MKT_MODULES.map((m) => (
              <button type="button" key={m.id} className={`card${form.modules.includes(m.id) ? ' module-on' : ''}`} onClick={() => toggleModule(m.id)} style={{ textAlign: 'left', cursor: 'pointer', padding: 12 }}>
                <div className="spread"><Icon name={m.icon} />{form.modules.includes(m.id) ? <span className="status-pill done">Selected</span> : null}</div>
                <b style={{ display: 'block', margin: '6px 0 2px', fontSize: 13.5 }}>{m.name}</b>
                <span className="tiny muted">{m.blurb}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <p className="small muted" style={{ marginBottom: 12 }}>Verification (demo): in production, business documents and owner identity would be checked here before the workspace activates.</p>
          <div className="stack">
            <div className="check-line tiny"><Icon name="i-check" /><span>Owner identity — already verified on this account</span></div>
            <div className="check-line tiny"><Icon name="i-check" /><span>Business name & registration — submitted (demo)</span></div>
            <div className="check-line tiny"><Icon name="i-check" /><span>Marketplace eligibility — auto-approved in prototype</span></div>
          </div>
          <div className="notice amber" style={{ marginTop: 12 }}>
            <Icon name="i-shield" />
            <span className="tiny"><b>Demo:</b> approval is simulated instantly so you can walk the full flow. Published, Available and Bookable states still apply to listings afterwards.</span>
          </div>
        </div>
      )}

      {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}

      <div className="row-wrap" style={{ marginTop: 14 }}>
        {step > 1 && <button className="btn btn-white" onClick={() => { setStep(step - 1); setError(''); }}>Back</button>}
        <button className="btn btn-or" style={{ flex: 1 }} onClick={next}>
          {step === 3 ? 'Submit & open my workspace' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
