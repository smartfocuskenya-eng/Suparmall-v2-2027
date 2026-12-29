'use client';

/* UNIFIED ACCOUNT HOME (prototype)
   One identity — personal customer capability plus business workspaces and
   staff memberships attached to the same login. The context switcher changes
   what the whole app shows WITHOUT signing out. */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '../Icon';
import DemoDisclosure from '../DemoDisclosure';
import { useApp } from '../AppProviders';
import BusinessOnboarding from './BusinessOnboarding';
import {
  resolveContext, setActiveContext, signOutIdentity, contextWorkspaces,
  acceptStaffMembership, removeMembership, STAFF_ROLES, MKT_MODULES, dashboardRoute,
} from '@/lib/identity';

function ContextChip({ active, onClick, title, sub, icon }) {
  return (
    <button onClick={onClick} className={`ctx-chip${active ? ' on' : ''}`}>
      <span className="ctx-ic"><Icon name={icon} /></span>
      <span><b>{title}</b><i>{sub}</i></span>
      {active ? <span className="status-pill live">Active</span> : null}
    </button>
  );
}

export default function AccountHome() {
  const { user, orders, notify } = useApp();
  const router = useRouter();
  const [resolved, setResolved] = useState(null);
  const [ready, setReady] = useState(false);
  const [onboarding, setOnboarding] = useState(false);
  const [joinStaff, setJoinStaff] = useState(false);

  useEffect(() => {
    if (!user) { router.replace('/signin'); return; }
    setResolved(resolveContext());
    setReady(true);
  }, [user, router]);

  if (!ready || !resolved) return null;
  const id = resolved.identity;
  const workspaces = contextWorkspaces(resolved);
  const route = dashboardRoute(resolved);

  const switchCtx = (ctx) => {
    setActiveContext(ctx);
    const r = resolveContext();
    setResolved(r);
    notify(r.kind === 'personal' ? 'Switched to your personal account.' : r.kind === 'business' ? `Switched to ${r.business?.name} workspace.` : `Switched to staff work at ${r.membership?.businessName}.`);
  };

  const ctxTitle =
    resolved.kind === 'personal' ? 'Personal account' :
    resolved.kind === 'business' ? resolved.business?.name || 'Business' :
    `${resolved.membership?.businessName} · staff`;

  return (
    <div className="wrap page-pad">
      <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Account</span></div>

      {/* identity header */}
      <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span className="eyebrow">One Suparmall identity · every capability attached here</span>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{id.name}</h1>
          <p className="page-sub">
            <Icon name="i-shield" /> Verified identity <b>{id.id}</b>
            {id.email ? <> · {id.email}</> : null} {id.phone ? <> · {id.phone}</> : null}
          </p>
        </div>
        <div className="row-wrap">
          <span className="status-pill done">Customer capability: active</span>
          <button className="btn btn-white btn-sm" onClick={() => { signOutIdentity(); notify('Signed out.'); router.push('/'); }}>Sign out</button>
        </div>
      </div>

      {/* context switcher */}
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="spread">
          <h4><Icon name="i-users" /> Switch context — no sign-out needed</h4>
          <span className="tiny muted">Currently viewing: <b>{ctxTitle}</b></span>
        </div>
        <div className="stack" style={{ gap: 8, marginTop: 10 }}>
          <ContextChip
            active={resolved.kind === 'personal'} icon="i-user"
            title="Personal account" sub="Buy, book, review, wishlist, payments"
            onClick={() => switchCtx('personal')}
          />
          {(id.businesses || []).map((b) => (
            <ContextChip
              key={b.id} active={resolved.ctx === `biz:${b.id}`} icon="i-build"
              title={b.name} sub={`Business workspace · ${(b.modules || []).length} marketplace activit${(b.modules || []).length === 1 ? 'y' : 'ies'}`}
              onClick={() => switchCtx(`biz:${b.id}`)}
            />
          ))}
          {(id.memberships || []).map((m) => (
            <ContextChip
              key={m.id} active={resolved.ctx === `staff:${m.id}`} icon="i-case"
              title={`${m.businessName} — ${m.roleName}`} sub="Staff membership · assigned modules & permissions"
              onClick={() => switchCtx(`staff:${m.id}`)}
            />
          ))}
        </div>
        <div className="row-wrap" style={{ marginTop: 12 }}>
          <button className="btn btn-or btn-sm" onClick={() => setOnboarding(true)}><Icon name="i-plus" /> Start a business</button>
          <button className="btn btn-white btn-sm" onClick={() => setJoinStaff(true)}><Icon name="i-case" /> Join a business as staff (demo)</button>
        </div>
      </div>

      <div className="detail-grid" style={{ marginTop: 18, alignItems: 'start' }}>
        {/* ---------------- active context panel ---------------- */}
        <div className="panel">
          <h4>
            <Icon name={resolved.kind === 'personal' ? 'i-user' : resolved.kind === 'business' ? 'i-build' : 'i-case'} />
            {resolved.kind === 'personal' ? 'Personal customer' : resolved.kind === 'business' ? 'Business workspace' : 'My Work (staff)'}
            — what you can reach right now
          </h4>
          <p className="tiny muted" style={{ marginBottom: 10 }}>
            {resolved.kind === 'personal' && 'Your personal buying and booking activity. Business tools stay one switch away.'}
            {resolved.kind === 'business' && 'Operations for this business only. Other businesses and your personal activity are not mixed in.'}
            {resolved.kind === 'staff' && 'Assigned work for this membership. Financial controls and ownership settings stay outside this role.'}
          </p>
          <div className="stack" style={{ gap: 8 }}>
            {workspaces.map((w, i) => (
              <Link className="spread ws-link" key={i} href={w.href} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 10 }}>
                <span><Icon name={w.icon} /> <b style={{ fontSize: 13.5 }}>{w.label}</b></span>
                <span className={`status-pill ${w.side === 'bookings' ? 'prog' : w.side === 'personal' ? 'live' : 'req'}`}>
                  {w.side === 'bookings' ? 'Bookings side' : w.side === 'personal' ? 'Customer side' : 'Vendor side'}
                </span>
              </Link>
            ))}
            {!workspaces.length && <p className="tiny muted">No workspaces yet — start a business or accept a staff invitation below.</p>}
          </div>
          <Link className="btn btn-or btn-sm" style={{ marginTop: 12, display: 'inline-flex' }} href={route}>
            <Icon name="i-bolt" /> Open the {resolved.kind === 'personal' ? 'buyer' : resolved.kind === 'business' ? 'provider' : 'staff'} dashboard
          </Link>
        </div>

        {/* ---------------- personal activity + management ---------------- */}
        <div className="stack">
          {resolved.kind === 'personal' ? (
            <div className="panel">
              <h4><Icon name="i-cal" /> My bookings & orders</h4>
              <p className="tiny muted" style={{ marginBottom: 10 }}>{(orders || []).length ? 'Live records from this browser (demo).' : 'Nothing yet — your bookings and orders appear here as you make them.'}</p>
              <div className="stack" style={{ gap: 6 }}>
                {(orders || []).slice(0, 4).map((o) => (
                  <Link className="spread tiny" key={o.ref} href={`/track?ref=${o.ref}`} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 6 }}>
                    <span><b>{o.ref}</b> · {o.title}</span>
                    <span className="status-pill req">{o.status}</span>
                  </Link>
                ))}
              </div>
              <div className="row-wrap" style={{ marginTop: 12 }}>
                <Link className="btn btn-white btn-sm" href="/dashboard/buyer">Full buyer account</Link>
                <Link className="btn btn-white btn-sm" href="/bookings">Book something</Link>
              </div>
            </div>
          ) : (
            <div className="panel">
              <h4><Icon name="i-user" /> Personal account still available</h4>
              <p className="tiny muted" style={{ marginBottom: 10 }}>You are viewing a {resolved.kind} context. Your customer activity is never lost — one switch back.</p>
              <button className="btn btn-white btn-sm" onClick={() => switchCtx('personal')}>Switch to personal account</button>
            </div>
          )}

          <div className="panel">
            <h4><Icon name="i-shield" /> Identity & security</h4>
            <div className="stack" style={{ gap: 6, marginTop: 8 }}>
              <div className="check-line tiny"><Icon name="i-check" /><span>OTP sign-in (passwordless) — demo code 1234</span></div>
              <div className="check-line tiny"><Icon name="i-check" /><span>Personal, business and membership states are separate — suspending one never deletes the others</span></div>
              <div className="check-line tiny"><Icon name="i-check" /><span>Every staff action would be recorded in the business audit trail</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* staff memberships management */}
      {(id.memberships || []).length ? (
        <div className="panel" style={{ marginTop: 18 }}>
          <h4><Icon name="i-case" /> My staff memberships</h4>
          <div className="stack" style={{ marginTop: 10 }}>
            {(id.memberships || []).map((m) => (
              <div className="spread" key={m.id} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <span>
                  <b style={{ fontSize: 13.5 }}>{m.businessName}</b> <span className="tiny muted">· {m.roleName} · {m.status}</span>
                  <div className="tiny muted">{(m.modules || []).map((x) => MKT_MODULES.find((d) => d.id === x.id)?.name).filter(Boolean).join(' · ')}</div>
                </span>
                <span className="row-wrap" style={{ gap: 6 }}>
                  <button className="btn btn-white btn-sm" onClick={() => switchCtx(`staff:${m.id}`)}>Work here</button>
                  <button className="btn btn-white btn-sm" onClick={() => { removeMembership(m.id); setResolved(resolveContext()); notify('Membership removed — your personal account is unaffected.'); }}>Leave</button>
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {onboarding ? (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Start a business">
          <div className="m-bg" onClick={() => setOnboarding(false)} />
          <div className="m-card" style={{ maxWidth: 760, maxHeight: '88vh', overflowY: 'auto' }}>
            <BusinessOnboarding onClose={() => { setOnboarding(false); setResolved(resolveContext()); }} />
          </div>
        </div>
      ) : null}

      {joinStaff ? (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Join a business as staff">
          <div className="m-bg" onClick={() => setJoinStaff(false)} />
          <div className="m-card" style={{ maxWidth: 640, maxHeight: '88vh', overflowY: 'auto' }}>
            <JoinStaffDemo onClose={() => setJoinStaff(false)} onDone={() => { setJoinStaff(false); setResolved(resolveContext()); }} />
          </div>
        </div>
      ) : null}

      <DemoDisclosure />
    </div>
  );
}

function JoinStaffDemo({ onClose, onDone }) {
  const [form, setForm] = useState({ business: '', roleId: 'staff', moduleId: 'bookings-stays' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div style={{ padding: 6 }}>
      <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
        <div>
          <span className="eyebrow">Universal team system · demo invitation</span>
          <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 22, margin: '4px 0 2px' }}>Join a business as staff</h3>
          <span className="tiny muted">In production the business invites you by email/phone; you accept from this same account.</span>
        </div>
        <button className="x-btn" onClick={onClose} aria-label="Close"><Icon name="i-x" /></button>
      </div>
      <div className="form-grid">
        <div className="field full"><label>Business name</label><input value={form.business} onChange={set('business')} placeholder="e.g. Rift Valley Tours Ltd" /></div>
        <div className="field"><label>Role</label>
          <select value={form.roleId} onChange={set('roleId')}>
            {STAFF_ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="field"><label>Assigned module</label>
          <select value={form.moduleId} onChange={set('moduleId')}>
            {MKT_MODULES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>The role sets your general responsibility; module access, specific permissions and resource scope are assigned per membership.</p>
      <button className="btn btn-or" style={{ width: '100%', marginTop: 12 }} onClick={() => {
        acceptStaffMembership({ businessName: form.business || 'Demo Business Ltd', roleId: form.roleId, modules: [form.moduleId] });
        onDone();
      }}>Accept invitation (demo)</button>
    </div>
  );
}
