'use client';

/* Stay Team Member — role-specific "My Work" workspace.
   One employee account per person; the dashboard is generated from their
   assigned role and permissions. They never use host credentials and cannot
   reach financial or business controls without permission. */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import DemoDisclosure from '../DemoDisclosure';
import { OPS_MODULES, seedTasks, listTasks, advanceTask, moduleRole } from '@/lib/bookings-ops';

const ACCESS_STYLE = { full: 'done', assigned: 'live', limited: 'req', view: '', own: 'live', report: 'req', no: '' };
const ACCESS_LABEL = { full: 'Full', assigned: 'Assigned', limited: 'Limited', view: 'View', own: 'Own', report: 'Report', no: 'No access' };

export default function MyWork({ slug, initialRole }) {
  const mod = OPS_MODULES[slug];
  const [roleId, setRoleId] = useState(initialRole || mod?.roles?.[0]?.id || '');
  const [tasks, setTasks] = useState([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [tick, setTick] = useState(0);
  void tick;

  useEffect(() => {
    if (!mod) return;
    try {
      const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('role') : '';
      if (q && mod.roles.some((r) => r.id === q)) setRoleId(q);
      else if (initialRole && mod.roles.some((r) => r.id === initialRole)) setRoleId(initialRole);
    } catch {}
    seedTasks(slug);
    setTasks(listTasks(slug));
  }, [slug, mod, initialRole]);

  if (!mod) return null;
  const role = moduleRole(slug, roleId) || mod.roles[0];
  const mine = tasks.filter((t) => t.role === role.id);
  const refresh = () => { setTasks(listTasks(slug)); setTick((t) => t + 1); };
  const act = (id, action) => {
    setBusy(true);
    try {
      advanceTask(slug, id, { action, evidence: action === 'complete' ? 'Evidence attached (demo)' : '' });
      setNote(`Task updated: ${action}`);
    } finally { setBusy(false); }
    refresh();
  };

  const boardItems = (role.board || []).map((b) => Array.isArray(b) ? b : [b, '—']);

  return (
    <div className="wrap page-pad">
      <div className="spread" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <span className="eyebrow">Assigned staff access · individual account</span>
          <h1 style={{ fontFamily: "'Baloo 2', cursive", margin: '4px 0 2px' }}>My Work</h1>
          <p className="small muted">{mod.name} · {mod.engine} — this workspace is generated from the assigned role and permissions.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="status-pill live">On duty (demo)</span>
          <Link className="btn btn-white btn-sm" href={`/bookings/${slug}`}>Public page</Link>
          <Link className="btn btn-white btn-sm" href={`/bookings/${slug}/host`}>Host workspace</Link>
        </div>
      </div>

      {/* role switcher */}
      <div className="card" style={{ padding: 12, marginBottom: 14 }}>
        <div className="tiny muted" style={{ marginBottom: 6 }}><b>Who is signed in?</b> Switch role to preview each team member's workspace (demo).</div>
        <div className="fx-checks">
          {mod.roles.map((r) => (
            <button key={r.id} className={`chip${r.id === role.id ? ' on' : ''}`} onClick={() => setRoleId(r.id)}>
              <Icon name={r.icon} /> {r.name}
            </button>
          ))}
        </div>
      </div>

      <div className="detail-grid" style={{ gridTemplateColumns: '240px 1fr', alignItems: 'start' }}>
        <div>
          <div className="card" style={{ position: 'sticky', top: 12 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
              <div style={{ width: 44, height: 44, borderRadius: 99, background: 'var(--or-soft, #FFF3E6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={role.icon} />
              </div>
              <div>
                <b style={{ fontSize: 13.5 }}>{role.name}</b>
                <div className="tiny muted">{mod.name} · assigned business</div>
              </div>
            </div>
            <p className="tiny muted">{role.blurb}</p>
            <div style={{ borderTop: '1px solid var(--line)', marginTop: 8, paddingTop: 8 }}>
              <div className="tiny muted" style={{ fontWeight: 700, marginBottom: 4 }}>What this role can do</div>
              <div className="stack" style={{ gap: 4 }}>
                {(role.work || []).map((w) => <div className="check-line tiny" key={w}><Icon name="i-check" /><span>{w}</span></div>)}
              </div>
            </div>
            <div className="notice amber" style={{ marginTop: 10 }}>
              <Icon name="i-shield" />
              <span className="tiny">Financial controls, payouts and other businesses' data are outside this role's permission scope.</span>
            </div>
          </div>
        </div>

        <div>
          {/* role board */}
          <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20 }}>Today's board</h2>
          <div className="stat-grid" style={{ marginTop: 10 }}>
            {boardItems.map(([label, value]) => (
              <div className="card stat-card" key={label}>
                <div className="tiny muted">{label}</div>
                <div style={{ fontFamily: "'Baloo 2', cursive", fontSize: 24, color: 'var(--or)' }}>{value}</div>
              </div>
            ))}
          </div>

          {/* assigned tasks */}
          <h2 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 20, marginTop: 20 }}>My assigned work</h2>
          <p className="tiny muted" style={{ marginBottom: 10 }}>Generated by the automatic task engine for the <b>{role.name}</b> role. Complete work with evidence; verification is done by an authorised role.</p>
          {note ? <div className="tiny" style={{ color: 'var(--gr-d)', marginBottom: 8 }}><Icon name="i-check" /> {note}</div> : null}
          {mine.length ? (
            <div className="stack">
              {mine.map((t) => {
                const idx = ['Open', 'Assigned', 'Accepted', 'In progress', 'Completed', 'Verified'].indexOf(t.status);
                return (
                  <div className="card" key={t.id} style={{ padding: 14 }}>
                    <div className="spread" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <b style={{ fontSize: 13.5 }}>{t.title}</b>
                        <div className="tiny muted" style={{ marginTop: 2 }}>{t.trigger.replace(/_/g, ' ')}{t.ref ? ` · ${t.ref}` : ''} · priority {t.priority}</div>
                      </div>
                      <span className={`status-pill ${idx >= 5 ? 'done' : idx >= 3 ? 'live' : 'req'}`}>{t.status}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                      {t.status === 'Open' ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act(t.id, 'accept')}>Accept</button> : null}
                      {['Assigned', 'Accepted'].includes(t.status) ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act(t.id, 'progress')}><Icon name="i-bolt" /> Start</button> : null}
                      {t.status === 'In progress' ? <button disabled={busy} className="btn btn-white btn-sm" onClick={() => act(t.id, 'complete')}><Icon name="i-check" /> Complete + evidence</button> : null}
                      {t.status === 'Completed' ? <span className="tiny muted">Submitted for verification</span> : null}
                      {t.status === 'Verified' ? <span className="tiny" style={{ color: 'var(--gr-d)' }}><Icon name="i-check" /> Verified by supervisor</span> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card" style={{ padding: 16 }}>
              <p className="small muted">No open assignments for this role right now. In production, new work appears here automatically when bookings, arrivals or faults trigger it.</p>
            </div>
          )}

          {/* permissions for this role */}
          <div className="card" style={{ marginTop: 16, overflowX: 'auto' }}>
            <h4><Icon name="i-shield" /> {role.name} — permissions snapshot</h4>
            <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}>
              <tbody>
                {mod.matrix.filter(([, access]) => role.id in access).map(([fn, access]) => {
                  const a = access[role.id] || 'no';
                  return (
                    <tr key={fn} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: 8 }}>{fn}</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>
                        <span className={`status-pill ${ACCESS_STYLE[a] || ''}`} style={a === 'no' ? { opacity: .6 } : null}>{ACCESS_LABEL[a]}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <DemoDisclosure />
        </div>
      </div>
    </div>
  );
}
