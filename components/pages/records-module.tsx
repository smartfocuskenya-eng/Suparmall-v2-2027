'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { formatDateTime } from '@/lib/constants';
import { useApi, useDebounced } from '@/components/hooks';
import { useToast } from '@/components/providers';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination, StatusBadge, type Tone } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface PlatformRecordRow {
  id: string;
  module: string;
  title: string;
  status: string;
  owner: string;
  priority: string;
  details: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PlatformRecordsResponse {
  data: PlatformRecordRow[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  modules: string[];
  counts: Record<string, number>;
  canManage: boolean;
  permissions: boolean;
}

export const RECORD_STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING', 'WAITING', 'BLOCKED', 'DONE', 'CANCELLED', 'CLOSED'];
export const RECORD_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

const STATUS_TONES: Record<string, Tone> = {
  OPEN: 'info',
  IN_PROGRESS: 'brand',
  PENDING: 'warn',
  WAITING: 'warn',
  BLOCKED: 'danger',
  DONE: 'ok',
  CANCELLED: 'muted',
  CLOSED: 'muted',
};

const PRIORITY_TONES: Record<string, Tone> = {
  LOW: 'muted',
  NORMAL: 'outline',
  HIGH: 'warn',
  URGENT: 'danger',
};

export const RECORD_MODULE_META: Record<string, { title: string; singular: string; description: string }> = {
  tasks: { title: 'Tasks', singular: 'task', description: 'Operational tasks with an owner, priority and status. New tasks start open or in progress and are marked done when finished.' },
  projects: { title: 'Projects', singular: 'project', description: 'Project records with an owner, priority and status. These are lightweight registers — they do not replace a project management tool.' },
  approvals: { title: 'Approvals', singular: 'approval', description: 'Platform approval requests. This register is available to platform staff only.' },
  exceptions: { title: 'Exceptions', singular: 'exception', description: 'Operational exceptions that need a human decision. This register is available to platform staff only.' },
  packages: { title: 'Packages', singular: 'package', description: 'Commercial package records used by the commercial team. Packages do not change listing prices or inventory.' },
  subscriptions: { title: 'Subscriptions', singular: 'subscription', description: 'Subscription offers and account records tracked by the commercial team. No recurring billing is performed by this build.' },
  auctions: { title: 'Auctions', singular: 'auction', description: 'Auction lots tracked as records. Online bidding and settlement are not implemented in this build.' },
  imports: { title: 'Imports', singular: 'import', description: 'Data import jobs tracked as records. Uploading and running import files is not implemented in this build.' },
  shipments: { title: 'Shipments', singular: 'shipment', description: 'Shipment records for physical-goods orders. Carrier labels and tracking integrations are not connected in this build.' },
  agents: { title: 'Agents', singular: 'agent', description: 'Field-agent and partner records tracked by the platform team.' },
};

function detailEntries(details: Record<string, unknown> | null | undefined): Array<[string, string]> {
  if (!details || typeof details !== 'object') return [];
  return Object.entries(details).map(([k, v]) => {
    let text: string;
    if (v === null || v === undefined) text = '—';
    else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') text = String(v);
    else if (Array.isArray(v)) text = v.map((i) => (typeof i === 'object' ? JSON.stringify(i) : String(i))).join(', ');
    else text = JSON.stringify(v);
    return [k, text.length > 140 ? `${text.slice(0, 140)}…` : text];
  });
}

interface EditState {
  id: string;
  title: string;
  owner: string;
  priority: string;
  status: string;
  detailsText: string;
}

/**
 * Generic register backed by /api/v1/platform/records for one module. Used by
 * the workspace, commercial and operations pages. Creation and editing are
 * only offered when the account has the `platform:records` permission; other
 * accounts see a read-only register.
 */
export function PlatformRecordsPanel({ module, heading = true }: { module: string; heading?: boolean }) {
  const meta = RECORD_MODULE_META[module] ?? { title: module, singular: module.replace(/s$/, ''), description: '' };
  const { toast } = useToast();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [create, setCreate] = useState({ title: '', owner: '', priority: 'NORMAL', status: 'OPEN', detailsText: '{}' });
  const [editing, setEditing] = useState<EditState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => { setPage(1); }, [status, debouncedQ, module]);
  useEffect(() => { setEditing(null); setShowCreate(false); setFormError(null); setCreate({ title: '', owner: '', priority: 'NORMAL', status: 'OPEN', detailsText: '{}' }); }, [module]);

  const query = new URLSearchParams({ module, page: String(page), pageSize: '12' });
  if (status) query.set('status', status);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<PlatformRecordsResponse>(`/api/v1/platform/records?${query.toString()}`);
  const data = state.data;
  const rows = data?.data ?? [];
  const canManage = Boolean(data?.canManage);
  const forbidden = state.errorObject?.status === 403;

  const parseDetails = (text: string): { value: Record<string, unknown> | null; error: string | null } => {
    try {
      const parsed = JSON.parse(text.trim() === '' ? '{}' : text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { value: null, error: 'Details must be a JSON object, for example {"note": "…"}.' };
      return { value: parsed as Record<string, unknown>, error: null };
    } catch {
      return { value: null, error: 'Details must be valid JSON.' };
    }
  };

  const submitCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (create.title.trim().length < 3) { setFormError('Enter a title of at least 3 characters.'); return; }
    const parsed = parseDetails(create.detailsText);
    if (parsed.error || !parsed.value) { setFormError(parsed.error); return; }
    if (module === 'tasks' && create.status === 'DONE') { setFormError('Create tasks as open or in progress; mark them done afterwards.'); return; }
    setBusy('create');
    try {
      await apiFetch('/api/v1/platform/records', {
        method: 'POST',
        body: { module, title: create.title.trim(), owner: create.owner.trim() || undefined, priority: create.priority, status: create.status, details: parsed.value },
      });
      toast(`${meta.singular[0].toUpperCase()}${meta.singular.slice(1)} record created.`, 'ok');
      setCreate({ title: '', owner: '', priority: 'NORMAL', status: 'OPEN', detailsText: '{}' });
      setShowCreate(false);
      state.reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const startEdit = (row: PlatformRecordRow) => {
    setFormError(null);
    setEditing({
      id: row.id,
      title: row.title,
      owner: row.owner ?? '',
      priority: row.priority ?? 'NORMAL',
      status: row.status ?? 'OPEN',
      detailsText: JSON.stringify(row.details ?? {}, null, 2),
    });
  };

  const submitEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);
    if (editing.title.trim().length < 3) { setFormError('Enter a title of at least 3 characters.'); return; }
    const parsed = parseDetails(editing.detailsText);
    if (parsed.error || !parsed.value) { setFormError(parsed.error); return; }
    setBusy(editing.id);
    try {
      await apiFetch(`/api/v1/platform/records/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        body: { title: editing.title.trim(), owner: editing.owner.trim(), priority: editing.priority, status: editing.status, details: parsed.value },
      });
      toast('Record updated.', 'ok');
      setEditing(null);
      state.reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const quickStatus = async (row: PlatformRecordRow, nextStatus: string) => {
    setFormError(null);
    setBusy(row.id);
    try {
      await apiFetch(`/api/v1/platform/records/${encodeURIComponent(row.id)}`, { method: 'PATCH', body: { status: nextStatus } });
      toast(`Marked ${nextStatus.replace(/_/g, ' ').toLowerCase()}.`, 'ok');
      state.reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="stack">
      {heading ? (
        <div className="card-soft">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>{meta.title}</h3>
              <p className="small muted mb-0">{meta.description}</p>
            </div>
            {canManage ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setShowCreate((v) => !v); setFormError(null); }}>
                {showCreate ? 'Close form' : `+ New ${meta.singular}`}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {!data && state.loading ? <Loading /> : null}
      {forbidden ? (
        <Alert tone="warn" title="Restricted register">
          {state.error} This register is limited to platform staff accounts.
        </Alert>
      ) : state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}

      {data && !canManage ? (
        <Alert tone="info" title="Read-only view">
          Your account can view this register but cannot create or edit records. Platform, provider-owner, finance and reviewer accounts can manage records; non-platform accounts may only update records assigned to them by name.
        </Alert>
      ) : null}

      {canManage && showCreate ? (
        <form onSubmit={submitCreate} className="card">
          <h3>New {meta.singular}</h3>
          <div className="form-grid">
            <label className="field span-2">
              <span>Title *</span>
              <input className="input" value={create.title} onChange={(e) => setCreate({ ...create, title: e.target.value })} maxLength={200} placeholder={`Short ${meta.singular} title`} />
            </label>
            <label className="field">
              <span>Owner (defaults to you)</span>
              <input className="input" value={create.owner} onChange={(e) => setCreate({ ...create, owner: e.target.value })} placeholder="Name of the person responsible" maxLength={120} />
            </label>
            <label className="field">
              <span>Priority</span>
              <select className="select" value={create.priority} onChange={(e) => setCreate({ ...create, priority: e.target.value })}>
                {RECORD_PRIORITIES.map((p) => <option key={p} value={p}>{p[0]}{p.slice(1).toLowerCase()}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select className="select" value={create.status} onChange={(e) => setCreate({ ...create, status: e.target.value })}>
                {RECORD_STATUSES.filter((s) => !(module === 'tasks' && s === 'DONE')).map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>)}
              </select>
              {module === 'tasks' ? <span className="note small">Tasks are created open or in progress and marked done afterwards.</span> : null}
            </label>
            <label className="field">
              <span>Details (JSON object, optional)</span>
              <textarea className="textarea mono" rows={2} value={create.detailsText} onChange={(e) => setCreate({ ...create, detailsText: e.target.value })} spellCheck={false} placeholder='{"note": "anything useful"}' />
            </label>
          </div>
          {formError ? <ErrorBox error={formError} /> : null}
          <div className="row mt-1">
            <button type="submit" className="btn btn-primary" disabled={busy === 'create'}>{busy === 'create' ? 'Creating…' : `Create ${meta.singular}`}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setShowCreate(false); setFormError(null); }}>Cancel</button>
          </div>
        </form>
      ) : null}

      {canManage && editing ? (
        <form onSubmit={submitEdit} className="card">
          <h3>Edit record</h3>
          <div className="form-grid">
            <label className="field span-2">
              <span>Title *</span>
              <input className="input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} maxLength={200} />
            </label>
            <label className="field">
              <span>Owner</span>
              <input className="input" value={editing.owner} onChange={(e) => setEditing({ ...editing, owner: e.target.value })} maxLength={120} />
            </label>
            <label className="field">
              <span>Priority</span>
              <select className="select" value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value })}>
                {RECORD_PRIORITIES.map((p) => <option key={p} value={p}>{p[0]}{p.slice(1).toLowerCase()}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select className="select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                {RECORD_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Details (JSON object)</span>
              <textarea className="textarea mono" rows={4} value={editing.detailsText} onChange={(e) => setEditing({ ...editing, detailsText: e.target.value })} spellCheck={false} />
            </label>
          </div>
          {formError ? <ErrorBox error={formError} /> : null}
          <div className="row mt-1">
            <button type="submit" className="btn btn-primary" disabled={busy === editing.id}>{busy === editing.id ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setFormError(null); }}>Cancel</button>
          </div>
        </form>
      ) : null}

      <div className="card">
        <div className="form-grid form-grid-3">
          <label className="field">
            <span>Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {RECORD_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Search</span>
            <input className="input" placeholder="Title or owner" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="field">
            <span>Register size</span>
            <div className="input" style={{ background: 'var(--surface-2)' }}>{data ? `${data.pagination.total} ${data.pagination.total === 1 ? 'record' : 'records'}${status || q ? ' matching' : ''}` : '…'}</div>
          </div>
        </div>
      </div>

      {formError && !editing && !showCreate ? <ErrorBox error={formError} /> : null}

      {data && rows.length === 0 ? (
        <Empty title={`No ${meta.title.toLowerCase()} records${status || q ? ' match these filters' : ' yet'}`}>
          <p>{status || q ? 'Try clearing the filters.' : canManage ? `Use the “New ${meta.singular}” button to create the first record.` : 'No records have been added to this register yet.'}</p>
        </Empty>
      ) : null}

      {rows.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Record</th><th>Status</th><th>Priority</th><th>Owner</th><th>Details</th><th>Updated</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const entries = detailEntries(row.details);
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.title}</strong>
                        <div className="small muted mono">{row.id}</div>
                      </td>
                      <td><Badge tone={STATUS_TONES[row.status] ?? 'muted'}>{row.status.replace(/_/g, ' ').toLowerCase()}</Badge></td>
                      <td><Badge tone={PRIORITY_TONES[row.priority] ?? 'outline'}>{String(row.priority ?? 'NORMAL').toLowerCase()}</Badge></td>
                      <td className="small">{row.owner || '—'}</td>
                      <td className="small" style={{ maxWidth: 300 }}>
                        {entries.length === 0 ? <span className="muted">—</span> : (
                          <dl className="kv" style={{ fontSize: '0.8rem', gridTemplateColumns: 'minmax(70px, auto) 1fr', gap: '2px 8px' }}>
                            {entries.map(([k, v]) => (
                              <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>
                            ))}
                          </dl>
                        )}
                      </td>
                      <td className="small nowrap">{formatDateTime(row.updated_at)}{row.updated_at !== row.created_at ? <div className="muted">created {formatDateTime(row.created_at)}</div> : null}</td>
                      <td className="right actions-cell">
                        {module === 'tasks' && row.status !== 'DONE' && row.status !== 'CANCELLED' && row.status !== 'CLOSED' ? (
                          <button type="button" className="btn btn-sm btn-primary" disabled={busy === row.id} onClick={() => { void quickStatus(row, 'DONE'); }}>
                            {busy === row.id ? 'Saving…' : 'Mark done'}
                          </button>
                        ) : null}
                        {canManage ? (
                          <button type="button" className="btn btn-sm btn-outline" onClick={() => startEdit(row)}>Edit</button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {data ? <Pagination page={page} totalPages={data.pagination.totalPages} total={data.pagination.total} onChange={setPage} /> : null}

      <p className="note mb-0">
        Platform records are stored in the <span className="mono">platform_records</span> register and every change is written to the audit trail. They are lightweight operational registers: completing a record here does not by itself move money, deliver goods, or change a booking.
      </p>
    </div>
  );
}
