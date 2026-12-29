'use client';

/* Verified Host — business operations workspace (one per booking type).
   Shares platform infrastructure (identity, payments, messaging, tasks, audit)
   but every booking type drives its own domain engine, navigation and data.

   Views: Overview · Listings (wizard) · Reservations · Calendar · Tasks
          (automatic task engine) · Team & Roles (permissions matrix) ·
          Finance · Statuses · Reports. All demo data is browser-local. */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import DemoDisclosure from '../DemoDisclosure';
import ListingWizard from './ListingWizard';
import {
  OPS_MODULES, seedTasks, listTasks, runTrigger, advanceTask, listOpsListings, moduleRole,
} from '@/lib/bookings-ops';

const ACCESS_STYLE = {
  full: 'status-pill done', assigned: 'status-pill live', limited: 'status-pill req', view: 'status-pill', own: 'status-pill live', report: 'status-pill req', no: 'tiny muted',
};
const ACCESS_LABEL = { full: 'Full', assigned: 'Assigned', limited: 'Limited', view: 'View', own: 'Own', report: 'Report', no: 'No access' };

function TaskRow({ task, canVerify }) {
  const [busy, setBusy] = useState(false);
  const act = (action, extra = {}) => { setBusy(true); try { advanceTask(task.slug, task.id, { action, ...extra }); } finally { setBusy(false); } };
  const idx = ['Open', 'Assigned', 'Accepted', 'In progress', 'Completed', 'Verified'].indexOf(task.status);
  return (
    <div className="panel" style={{ padding: 12 }}>
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <div>
          <b style={{ fontSize: 13.5 }}>{task.title}</b>
          <div className="tiny muted" style={{ marginTop: 2 }}>{moduleRole(task.slug, task.role)?.name || task.role} · priority {task.priority}{task.ref ? ` · ${task.ref}` : ''}</div>
        </div>
        <span className={`status-pill ${idx >= 5 ? 'done' : idx >= 3 ? 'live' : 'req'}`}>{task.status}</span>
      </div>
      {task.detail ? <p className="tiny muted" style={{ marginTop: 4 }}>{task.detail}</p> : null}
      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
        {task.status === 'Open' ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act('accept')}>Assign to me</button> : null}
        {task.status === 'Assigned' ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act('accept')}>Accept</button> : null}
        {['Assigned', 'Accepted'].includes(task.status) ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act('progress')}><Icon name="i-bolt" /> Start</button> : null}
        {task.status === 'In progress' ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act('complete', { evidence: 'Completed with evidence (demo)' })}><Icon name="i-check" /> Mark completed</button> : null}
        {task.status === 'Completed' ? (canVerify
          ? <button disabled={busy} className="btn btn-or btn-sm" onClick={() => act('verify')}><Icon name="i-shield" /> Verify</button>
          : <span className="tiny muted">Awaiting verification by an authorised role</span>) : null}
        {task.status === 'Verified' ? <span className="tiny" style={{ color: 'var(--gr)' }}><Icon name="i-check" /> Verified — closed</span> : null}
      </div>
    </div>
  );
}

export default function HostWorkspace({ slug }) {
  const mod = OPS_MODULES[slug];
  const [view, setView] = useState('overview');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [tick, setTick] = useState(0);
  void tick;

  useEffect(() => { if (mod) { seedTasks(slug); setTasks(listTasks(slug)); setView('overview'); } }, [slug, mod]);

  if (!mod) return null;

  const refresh = () => { setTasks(listTasks(slug)); setTick((t) => t + 1); };
  const fire = (trigger) => { runTrigger(slug, trigger, { ref: '' }); refresh(); };
  const nav = [
    ['overview', 'Overview', 'i-trend'], ['listings', `My ${mod.name} listings`, 'i-doc'],
    ['reservations', 'Reservations', 'i-cal'], ['calendar', 'Calendar & availability', 'i-cal'],
    ['tasks', 'Tasks & operations', 'i-bolt'], ['team', 'Team & roles', 'i-users'],
    ['finance', 'Payments & finance', 'i-wallet'], ['statuses', 'Status reference', 'i-eye'],
    ['reports', 'Reports', 'i-trend'],
  ];

  return (
    <div className="wrap page-pad">
      <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <span className="eyebrow">Suparmall Host Workspace</span>
          <h1 style={{ fontFamily: "'Baloo 2', cursive", margin: '4px 0 2px' }}>{mod.name} Management</h1>
          <p className="small muted">{mod.engine} · four experiences, one connected system</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="status-pill live">Business verified (demo)</span>
          <Link className="btn btn-white btn-sm" href={`/bookings/${slug}`}>Public page</Link>
          <Link className="btn btn-white btn-sm" href={`/bookings/${slug}/team`}><Icon name="i-users" /> Team view</Link>
        </div>
      </div>

      <div className="detail-grid" style={{ gridTemplateColumns: '220px 1fr', alignItems: 'start' }}>
        {/* sidebar */}
        <div className="card" style={{ position: 'sticky', top: 12 }}>
          <div className="stack" style={{ gap: 4 }}>
            {nav.map(([key, label, icon]) => (
              <button key={key} onClick={() => setView(key)} className={`spread${view === key ? ' active-nav' : ''}`}
                style={{ padding: '9px 10px', borderRadius: 10, border: 'none', background: view === key ? 'var(--or-soft, rgba(255,122,0,.12))' : 'transparent', fontWeight: view === key ? 700 : 500, cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                <span><Icon name={icon} /> {label}</span>
                {key === 'tasks' ? <span className="status-pill req">{tasks.filter((t) => !['Verified'].includes(t.status)).length}</span> : null}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 10, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
            <Link className="btn btn-or btn-sm" style={{ width: '100%' }} href="/dashboard/vendor">Account & packages</Link>
          </div>
        </div>

        {/* main */}
        <div>
          {view === 'overview' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Good day — today at a glance</h2>
              <p className="tiny muted">Illustrative workspace figures. In production these come live from the reservation, inventory and task engines.</p>
              <div className="stat-grid" style={{ marginTop: 12 }}>
                {mod.stats.map(([label, value, sub]) => (
                  <div className="card stat-card" key={label}>
                    <div className="tiny muted">{label}</div>
                    <div style={{ fontFamily: "'Baloo 2', cursive", fontSize: 26, color: 'var(--or)' }}>{value}</div>
                    <div className="tiny muted">{sub}</div>
                  </div>
                ))}
              </div>
              <div className="detail-grid" style={{ marginTop: 16 }}>
                <div className="card">
                  <h4><Icon name="i-bolt" /> Live operations chain</h4>
                  <p className="tiny muted">A confirmed booking creates work for several roles. The host sees the whole chain; each member sees only theirs.</p>
                  <div className="stack" style={{ marginTop: 8 }}>
                    {tasks.slice(0, 4).map((t) => (
                      <div className="spread tiny" key={t.id} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 6 }}>
                        <span><b>{t.title}</b> · {moduleRole(slug, t.role)?.name}</span>
                        <span className="status-pill req">{t.status}</span>
                      </div>
                    ))}
                  </div>
                  <button className="btn btn-white btn-sm" style={{ marginTop: 10 }} onClick={() => setView('tasks')}>Open task engine</button>
                </div>
                <div className="card">
                  <h4><Icon name="i-shield" /> Host shortcuts</h4>
                  <div className="stack" style={{ marginTop: 8 }}>
                    <button className="btn btn-or btn-sm" onClick={() => setWizardOpen(true)}><Icon name="i-plus" /> Create a new listing</button>
                    <button className="btn btn-white btn-sm" onClick={() => setView('team')}><Icon name="i-users" /> Manage team & roles</button>
                    <button className="btn btn-white btn-sm" onClick={() => setView('finance')}><Icon name="i-wallet" /> Payments & collections</button>
                  </div>
                  <div className="notice amber" style={{ marginTop: 12 }}>
                    <Icon name="i-shield" />
                    <span className="tiny"><b>Trust controls:</b> every staff member uses their own account; sensitive actions are audited; payout settings are never visible to ordinary staff roles.</span>
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {view === 'listings' ? (
            <>
              <div className="spread">
                <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>My {mod.name.toLowerCase()} listings</h2>
                <button className="btn btn-or btn-sm" onClick={() => setWizardOpen(true)}><Icon name="i-plus" /> New listing</button>
              </div>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>
                Create and manage listings with the guided wizard: {mod.wizard.unit}. Published, Available and Bookable remain separate states.
              </p>
              <div className="card">
                <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                  <thead><tr className="tiny muted" style={{ textAlign: 'left' }}><th style={{ padding: 8 }}>Listing</th><th>Engine object</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {(listOpsListings(slug).length ? listOpsListings(slug) : mod.reservations.slice(0, 2).map((r) => ({ id: r.ref, title: r.unit.split('·')[0].trim(), status: 'Published', demo: true }))).map((l) => (
                      <tr key={l.id} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: 10 }}><b>{l.title}</b> <span className="tiny muted">{l.id}</span></td>
                        <td className="tiny muted">{mod.engine.split('→')[1]?.trim() || '—'}</td>
                        <td><span className={`status-pill ${l.status === 'Published' ? 'done' : 'req'}`}>{l.status}</span></td>
                        <td className="tiny"><button className="btn btn-white btn-sm" onClick={() => setWizardOpen(true)}>Edit (wizard)</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="notice amber" style={{ marginTop: 12 }}>
                <Icon name="i-shield" />
                <span className="tiny"><b>Listing edits never break confirmed bookings.</b> Existing reservations keep their price snapshot; availability changes only affect future dates.</span>
              </div>
            </>
          ) : null}

          {view === 'reservations' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Reservations</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>{mod.cust}s’ {mod.name.toLowerCase()} records — allocation, payment status and operations stay separate.</p>
              <div className="stack">
                {mod.reservations.map((r) => (
                  <div className="card" key={r.ref} style={{ padding: 14 }}>
                    <div className="spread" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <b>{r.ref} · {r.guest}</b>
                        <div className="tiny muted" style={{ marginTop: 2 }}>{r.unit} · {r.when}</div>
                      </div>
                      <span className="status-pill live">{r.status}</span>
                    </div>
                    <div className="spread tiny muted" style={{ marginTop: 8 }}>
                      <span>Total {r.amount} · {r.paid}</span>
                      <span style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-white btn-sm" onClick={() => { fire('reservation_confirmed'); }}>Allocate</button>
                        <button className="btn btn-white btn-sm" onClick={() => { fire('guest_checked_out'); }}>Close out</button>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {view === 'calendar' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Calendar & availability</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>
                Operational status of each {mod.name === 'Vehicle Hire' ? 'vehicle' : mod.name === 'Events' ? 'station' : mod.name === 'Appointments' ? 'provider/resource' : 'unit/space'} — this is physical state, not nightly/bookable inventory. A unit can be clean yet already reserved.
              </p>
              <div className="card" style={{ padding: 14 }}>
                <div className="stack">
                  {mod.board.map(([name, status]) => (
                    <div className="spread" key={name} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}><Icon name={mod.icon} /> {name}</span>
                      <span className={`status-pill ${/available|ready/i.test(status) ? 'done' : /maintenance|blocked|pending/i.test(status) ? 'req' : 'live'}`}>{status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="state-legend" style={{ marginTop: 14 }}>
                <div><span className="eyebrow">Key rule</span><h3 style={{ fontSize: 17 }}>Two clocks, one unit</h3></div>
                <div className="state-grid">
                  <div className="state-box"><span className="state-pill on">Bookable</span><p>Inventory per date/slot/seat — what customers can reserve.</p></div>
                  <div className="state-box"><span className="state-pill on">Operational</span><p>Physical state right now — cleaning, inspection, maintenance.</p></div>
                </div>
              </div>
            </>
          ) : null}

          {view === 'tasks' ? (
            <>
              <div className="spread">
                <div>
                  <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Tasks & operations (automatic task engine)</h2>
                  <p className="tiny muted" style={{ marginTop: 2 }}>System events create role-assigned work. Completion evidence is verified by an authorised role — not by the person who did the work.</p>
                </div>
                <button className="btn btn-white btn-sm" onClick={() => { fire(mod.taskTemplates[0].trigger); }}><Icon name="i-bolt" /> Simulate event</button>
              </div>
              <div className="fx-checks" style={{ margin: '10px 0' }}>
                {mod.taskTemplates.map((t) => (
                  <button key={t.trigger} className="chip" onClick={() => fire(t.trigger)}>{t.trigger.replace(/_/g, ' ')} → {moduleRole(slug, t.role)?.name.split('—')[0].trim()}</button>
                ))}
              </div>
              <div className="stack">
                {tasks.map((t) => <TaskRow key={t.id} task={{ ...t, slug }} canVerify={true} />)}
              </div>
            </>
          ) : null}

          {view === 'team' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Team & roles</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>
                {mod.roles.length} recommended roles. One person may hold several roles, but permissions stay independent — a receptionist with reservation rights still cannot reach payouts.
              </p>
              <div className="stat-grid">
                {mod.roles.map((r) => (
                  <div className="card stat-card" key={r.id}>
                    <div className="spread"><Icon name={r.icon} /><span className="tiny muted">{r.board?.length || 0} board items</span></div>
                    <b style={{ fontSize: 13.5, display: 'block', margin: '6px 0 2px' }}>{r.name}</b>
                    <div className="tiny muted">{r.blurb}</div>
                    <Link className="btn btn-white btn-sm" style={{ marginTop: 8 }} href={`/bookings/${slug}/team?role=${r.id}`}>Preview their My Work</Link>
                  </div>
                ))}
              </div>
              <div className="card" style={{ marginTop: 14, overflowX: 'auto' }}>
                <h4><Icon name="i-shield" /> Permissions matrix (defaults; host may delegate, platform keeps sensitive keys restricted)</h4>
                <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', minWidth: 640 }}>
                  <thead><tr>
                    <th className="tiny" style={{ textAlign: 'left', padding: 6 }}>Function</th>
                    {mod.roles.map((r) => <th key={r.id} className="tiny muted" style={{ padding: 6 }}>{r.name.split(' — ')[0].split(' / ')[0]}</th>)}
                  </tr></thead>
                  <tbody>
                    {mod.matrix.map(([fn, access]) => (
                      <tr key={fn} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: 6 }}>{fn}</td>
                        {mod.roles.map((r) => {
                          const a = access[r.id] || 'no';
                          return <td key={r.id} style={{ padding: 6 }}><span className={ACCESS_STYLE[a] || 'tiny muted'} style={{ fontSize: 10 }}>{ACCESS_LABEL[a]}</span></td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          {view === 'finance' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Payments & finance</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>Ledger-derived figures (demo). Refundable deposits are liabilities, not revenue; gross sales never equal withdrawable funds.</p>
              <div className="card" style={{ padding: 14 }}>
                <div className="stack">
                  {mod.finance.map(([label, value, sub]) => (
                    <div className="spread" key={label} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                      <span><b style={{ fontSize: 13 }}>{value}</b><br /><span className="tiny muted">{label} — {sub}</span></span>
                      <Icon name="i-wallet" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="notice amber" style={{ marginTop: 12 }}>
                <Icon name="i-shield" />
                <span className="tiny"><b>Demo:</b> no real payment, escrow or payout happens in this prototype. Payment checks and callback reconciliation are simulated.</span>
              </div>
            </>
          ) : null}

          {view === 'statuses' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Status reference — {mod.name}</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>Independent status dimensions; never one combined field (e.g. a booking can be confirmed and partially paid at once).</p>
              <div className="detail-grid">
                {mod.statuses.map(([group, items]) => (
                  <div className="card" key={group}>
                    <h4>{group}</h4>
                    <div className="stack" style={{ marginTop: 6 }}>
                      {items.map((s) => <span key={s} className="status-pill req" style={{ display: 'inline-flex', margin: 2 }}>{s}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {view === 'reports' ? (
            <>
              <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Reports & analytics</h2>
              <p className="tiny muted" style={{ margin: '4px 0 12px' }}>Illustrative output of the reporting engine.</p>
              <div className="detail-grid">
                <div className="card"><h4><Icon name="i-trend" /> Utilisation</h4><p className="tiny muted">Occupancy / slot / fleet / seat utilisation per week, per unit, with no-show and cancellation rates.</p></div>
                <div className="card"><h4><Icon name="i-bank" /> Revenue</h4><p className="tiny muted">Revenue by channel, booking source, extras and discounts — reconciled to the ledger.</p></div>
                <div className="card"><h4><Icon name="i-users" /> Team performance</h4><p className="tiny muted">Task completion, verification pass rates, response and preparation times by role.</p></div>
                <div className="card"><h4><Icon name="i-star" /> Customer</h4><p className="tiny muted">Reviews (eligible completed transactions only), complaints, repeat customers.</p></div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {wizardOpen ? (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="Listing wizard">
          <div className="m-bg" onClick={() => setWizardOpen(false)} />
          <div className="m-card" style={{ maxWidth: 820, maxHeight: '88vh', overflowY: 'auto' }}>
            <ListingWizard slug={slug} onClose={() => { setWizardOpen(false); refresh(); }} />
          </div>
        </div>
      ) : null}

      <DemoDisclosure />
    </div>
  );
}
