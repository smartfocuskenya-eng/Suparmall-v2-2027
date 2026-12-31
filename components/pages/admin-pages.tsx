'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import {
  BOOKING_STATUS_LABELS,
  BOOKING_VERTICALS,
  LISTING_STATUS_LABELS,
  formatDateTime,
  formatMoney,
} from '@/lib/constants';
import type { Listing } from '@/lib/types';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { useApi, useDebounced } from '@/components/hooks';
import { useToast } from '@/components/providers';
import { WorkspaceShell } from '@/components/workspace-shell';
import { ADMIN_CONSOLE_ROLES, ADMIN_NAV } from '@/components/nav';
import { PlatformRecordsPanel } from '@/components/pages/records-module';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination, Stat, StatusBadge } from '@/components/ui';
import type { BookingListResponse } from '@/components/pages/provider-pages';
import { bookingWhen, verticalLabel } from '@/lib/ui-format';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <WorkspaceShell
      title={title}
      subtitle={subtitle}
      nav={ADMIN_NAV}
      roles={ADMIN_CONSOLE_ROLES}
      workspaceName="Admin console"
      actions={actions}
    >
      {children}
    </WorkspaceShell>
  );
}

interface AdminOverviewData {
  users: number;
  providers: number;
  listings: {
    total: number;
    live: number;
    pendingReview: number;
    draft: number;
    approvedNotLive: number;
    archived: number;
  };
  bookings: { total: number; confirmed: number; pending: number; cancelled: number; completed: number };
  payments: {
    paid: number;
    pending: number;
    failed: number;
    amountReceived: number;
    amountOutstanding: number;
    currency: string;
  };
  refunds: { requested: number; completed: number };
  coupons: number;
  events: { total: number; public: number; excluded: number };
  integrations: { connected: number; notConfigured: number };
  generatedAt: string;
  currency: string;
  simulatorEnabled: boolean;
}

export function AdminOverviewPage() {
  const state = useApi<AdminOverviewData>('/api/v1/admin/overview');
  const data = state.data;

  return (
    <AdminShell
      title="Admin console"
      subtitle="Platform-wide view of users, listings, bookings, verified payments and integrations. Every figure is read live from the database."
      actions={
        <>
          <Link href="/admin/listings/review" className="btn btn-primary btn-sm">Review queue</Link>
          <Link href="/admin/reconciliation" className="btn btn-outline btn-sm">Reconciliation</Link>
        </>
      }
    >
      {state.loading && !data ? <Loading label="Loading platform overview…" /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          {data.simulatorEnabled ? (
            <Alert tone="info" title="Payment simulator is enabled">
              PAYMENTS_TEST_MODE is on for this environment. Test payments are recorded honestly as simulator transactions and are not real money.
            </Alert>
          ) : null}
          <div className="stat-grid">
            <Stat label="Users" value={data.users} sub="Registered accounts" />
            <Stat label="Businesses" value={data.providers} sub="Provider businesses" />
            <Stat label="Listings" value={data.listings.total} sub={`${data.listings.live} live · ${data.listings.pendingReview} pending review`} />
            <Stat label="Bookings" value={data.bookings.total} sub={`${data.bookings.confirmed} confirmed · ${data.bookings.pending} pending`} />
            <Stat label="Verified received" value={formatMoney(data.payments.amountReceived, data.currency)} sub={`${data.payments.paid} paid payments`} />
            <Stat label="Outstanding balance" value={formatMoney(data.payments.amountOutstanding, data.currency)} sub="Confirmed/active bookings only" />
            <Stat label="Refunds" value={data.refunds.requested} sub={`${data.refunds.completed} completed`} />
            <Stat label="Integrations" value={`${data.integrations.connected} connected`} sub={`${data.integrations.notConfigured} not configured`} />
          </div>

          <div className="grid grid-2 mt-2">
            <div className="card">
              <h3>Review & catalogue</h3>
              <p className="small muted">Approve listings, inspect catalogue status and public visibility reconciliation.</p>
              <div className="row">
                <Link href="/admin/listings/review" className="btn btn-primary btn-sm">Review queue</Link>
                <Link href="/admin/listings" className="btn btn-outline btn-sm">All listings</Link>
                <Link href="/admin/listings-reconciliation" className="btn btn-outline btn-sm">Visibility audit</Link>
                <Link href="/admin/events" className="btn btn-outline btn-sm">Events audit</Link>
              </div>
            </div>
            <div className="card">
              <h3>Finance & operations</h3>
              <p className="small muted">Payments, ledger reconciliation, payouts, commissions and refunds from live records.</p>
              <div className="row">
                <Link href="/admin/payments" className="btn btn-primary btn-sm">Payments</Link>
                <Link href="/admin/reconciliation" className="btn btn-outline btn-sm">Reconciliation</Link>
                <Link href="/admin/payouts" className="btn btn-outline btn-sm">Payouts</Link>
                <Link href="/admin/commissions" className="btn btn-outline btn-sm">Commissions</Link>
                <Link href="/admin/refunds" className="btn btn-outline btn-sm">Refunds</Link>
              </div>
            </div>
          </div>

          <p className="note mt-2">Snapshot generated {formatDateTime(data.generatedAt)}.</p>
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------- Listings --------------------------------- */

export function AdminListingsPage() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status, debouncedQ]);

  const query = new URLSearchParams({ scope: 'admin', page: String(page), pageSize: '15' });
  if (status) query.set('statuses', status);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<{ data: Listing[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(
    `/api/v1/listings?${query.toString()}`,
  );

  return (
    <AdminShell title="All listings" subtitle="Every listing in the catalogue, regardless of status.">
      <div className="card">
        <div className="form-grid form-grid-3">
          <label className="field">
            <span>Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(LISTING_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Search</span>
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, destination or ID" />
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.data.length === 0 ? (
            <Empty title="No listings match these filters"><p>Try clearing the status or search filter.</p></Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Listing</th><th>Market</th><th>Type</th><th>Status</th><th className="num">From</th><th>Updated</th><th></th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <strong>{l.title}</strong>
                          <div className="small muted mono">{l.id}</div>
                          <div className="small muted">{l.destination || l.town || l.country || '—'}</div>
                        </td>
                        <td className="small">{l.market}</td>
                        <td className="small">{l.vertical ? verticalLabel(l.vertical) : '—'}</td>
                        <td><StatusBadge status={l.status} kind="listing" /></td>
                        <td className="num">{l.price_from !== null ? formatMoney(l.price_from, l.currency) : '—'}</td>
                        <td className="small nowrap">{formatDateTime(l.updated_at)}</td>
                        <td className="right actions-cell">
                          {l.status === 'PENDING_REVIEW' || l.status === 'CHANGES_REQUESTED' ? (
                            <Link href="/admin/listings/review" className="btn btn-sm btn-primary">Review</Link>
                          ) : null}
                          <Link href={`/listing/${l.id}`} className="btn btn-sm btn-outline">View</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
        </>
      ) : null}
    </AdminShell>
  );
}

interface ReviewItem {
  id: string;
  title: string;
  status: string;
  market: string;
  vertical: string | null;
  destination: string | null;
  price_from: number | null;
  currency?: string;
  updated_at: string;
  issues: string[];
}

export function AdminReviewQueuePage() {
  const { toast } = useToast();
  const [queue, setQueue] = useState<'pending' | 'all'>('pending');
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const state = useApi<{ items: ReviewItem[]; counts: Record<string, number> }>(
    `/api/v1/admin/listings/review?queue=${queue}`,
  );

  const act = async (item: ReviewItem, action: string) => {
    setActionError(null);
    if ((action === 'reject' || action === 'request_changes' || action === 'suspend') && note.trim().length < 3) {
      setActionError('Add a short note explaining the decision before rejecting, requesting changes or suspending.');
      return;
    }
    setBusyId(item.id);
    try {
      await apiFetch('/api/v1/admin/listings/review', {
        method: 'POST',
        body: { listingId: item.id, action, note: note.trim() || undefined },
      });
      toast(`Listing ${item.title} updated: ${action.replace(/_/g, ' ')}.`, 'ok');
      setNote('');
      state.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Listing review queue"
      subtitle="Approve, request changes, reject, publish, suspend, archive or restore listings. Reviewers must resolve all listing issues before approval."
    >
      <div className="card">
        <div className="row-between">
          <div className="row">
            <button type="button" className={`btn btn-sm ${queue === 'pending' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setQueue('pending')}>
              Review decisions
            </button>
            <button type="button" className={`btn btn-sm ${queue === 'all' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setQueue('all')}>
              All listings
            </button>
          </div>
          {state.data ? (
            <div className="pill-list">
              {Object.entries(state.data.counts).map(([k, v]) => (
                <span key={k} className="tag">{LISTING_STATUS_LABELS[k as keyof typeof LISTING_STATUS_LABELS] ?? k}: {v}</span>
              ))}
            </div>
          ) : null}
        </div>
        <label className="field mt-2">
          <span>Decision note (shared for the next action; required for reject / request changes / suspend)</span>
          <textarea className="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explain what the provider needs to fix or why the decision was made." />
        </label>
      </div>

      {actionError ? <ErrorBox error={actionError} /> : null}
      {state.loading && !state.data ? <Loading label="Loading review queue…" /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}

      {state.data && state.data.items.length === 0 ? (
        <Empty title="Nothing in this queue"><p>{queue === 'pending' ? 'No listings are waiting for a decision.' : 'No listings exist yet.'}</p></Empty>
      ) : null}

      {state.data?.items.map((item) => (
        <div key={item.id} className="card" style={{ marginBottom: 12 }}>
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 12 }}>
            <div>
              <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                <strong>{item.title}</strong>
                <StatusBadge status={item.status} kind="listing" />
              </div>
              <div className="small muted">
                {item.market}{item.vertical ? ` · ${verticalLabel(item.vertical)}` : ''} · {item.destination || 'No destination'} · {item.id}
              </div>
              {item.price_from !== null ? <div className="small">From {formatMoney(item.price_from, item.currency ?? 'KES')}</div> : null}
              <div className="small muted">Updated {formatDateTime(item.updated_at)}</div>
            </div>
            <div className="row actions-cell">
              <Link href={`/listing/${item.id}`} className="btn btn-sm btn-outline">View listing</Link>
              {item.status === 'PENDING_REVIEW' ? (
                <>
                  <button type="button" className="btn btn-sm btn-primary" disabled={busyId === item.id} onClick={() => { void act(item, 'approve'); }}>Approve & publish</button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'request_changes'); }}>Request changes</button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'reject'); }}>Reject</button>
                </>
              ) : null}
              {item.status === 'APPROVED' ? (
                <>
                  <button type="button" className="btn btn-sm btn-primary" disabled={busyId === item.id} onClick={() => { void act(item, 'publish'); }}>Publish</button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'archive'); }}>Archive</button>
                </>
              ) : null}
              {item.status === 'LIVE' ? (
                <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'suspend'); }}>Suspend</button>
              ) : null}
              {item.status === 'CHANGES_REQUESTED' || item.status === 'REJECTED' ? (
                <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'archive'); }}>Archive</button>
              ) : null}
              {item.status === 'ARCHIVED' || item.status === 'SUSPENDED' ? (
                <button type="button" className="btn btn-sm btn-outline" disabled={busyId === item.id} onClick={() => { void act(item, 'restore'); }}>Restore to review</button>
              ) : null}
            </div>
          </div>
          {item.issues?.length > 0 ? (
            <Alert tone="warn" title="Open issues blocking approval">
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {item.issues.map((issue) => <li key={issue}>{issue}</li>)}
              </ul>
            </Alert>
          ) : null}
        </div>
      ))}
    </AdminShell>
  );
}

/* ------------------------------- Bookings --------------------------------- */

export function AdminBookingsPage() {
  const [status, setStatus] = useState('');
  const [vertical, setVertical] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status, vertical, debouncedQ]);

  const query = new URLSearchParams({ scope: 'all', page: String(page), pageSize: '15' });
  if (status) query.set('status', status);
  if (vertical) query.set('vertical', vertical);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<BookingListResponse>(`/api/v1/bookings?${query.toString()}`);

  return (
    <AdminShell title="All bookings" subtitle="Every booking across the platform, with verified payment state from the ledger.">
      <div className="card">
        <div className="form-grid form-grid-3">
          <label className="field">
            <span>Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Booking type</span>
            <select className="select" value={vertical} onChange={(e) => setVertical(e.target.value)}>
              <option value="">All types</option>
              {BOOKING_VERTICALS.map((v) => <option key={v.vertical} value={v.vertical}>{v.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Search</span>
            <input className="input" placeholder="Reference, customer, listing" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          <div className="stat-grid">
            <Stat label="Matching bookings" value={state.data.summary.total} />
            <Stat label="Total value" value={formatMoney(state.data.summary.totalValue)} />
            <Stat label="Verified paid" value={formatMoney(state.data.summary.totalPaid)} />
            <Stat label="Outstanding" value={formatMoney(state.data.summary.outstanding)} />
          </div>
          {state.data.data.length === 0 ? (
            <Empty title="No bookings match these filters"><p>Try clearing the filters.</p></Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Reference</th><th>Customer</th><th>Listing</th><th>When</th><th className="num">Total</th><th className="num">Paid</th><th>Status</th><th>Payment</th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((b) => (
                      <tr key={b.id}>
                        <td className="mono small">{b.reference}<div className="small muted">{formatDateTime(b.created_at)}</div></td>
                        <td><strong>{b.customer_name}</strong><div className="small muted">{b.customer_email}</div></td>
                        <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)} · {b.business_name}</div></td>
                        <td className="small">{bookingWhen(b)}</td>
                        <td className="num">{b.total > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                        <td className="num">{formatMoney(b.amount_paid, b.currency)}</td>
                        <td><StatusBadge status={b.status} kind="booking" /></td>
                        <td><StatusBadge status={b.payment_status} kind="payment" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
        </>
      ) : null}
    </AdminShell>
  );
}

/* -------------------------------- Users ----------------------------------- */

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  created_at: string;
  bookings_count?: number;
}

export function AdminUsersPage({ title = 'Users & roles', customerOnly = false }: { title?: string; customerOnly?: boolean }) {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [role, setRole] = useState(customerOnly ? 'CUSTOMER' : '');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [debouncedQ, role, status]);

  const query = new URLSearchParams({ page: String(page), pageSize: '15' });
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  if (role) query.set('role', role);
  if (status) query.set('status', status);
  const state = useApi<{
    data: AdminUserRow[];
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
    summary: { byRole: Record<string, number>; total: number };
  }>(`/api/v1/admin/users?${query.toString()}`);

  const roles = ['CUSTOMER', 'PROVIDER_OWNER', 'PROVIDER_STAFF', 'AGENT', 'REVIEWER', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];

  return (
    <AdminShell title={title} subtitle="Accounts registered on the platform, with role and booking counts.">
      <div className="card">
        <div className="form-grid form-grid-3">
          {!customerOnly ? (
            <label className="field">
              <span>Role</span>
              <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">All roles</option>
                {roles.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </label>
          ) : null}
          <label className="field">
            <span>Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </label>
          <label className="field">
            <span>Search</span>
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" />
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.data.length === 0 ? (
            <Empty title="No accounts match these filters"><p>Try clearing the search or role filter.</p></Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>User</th><th>Contact</th><th>Role</th><th>Status</th><th className="num">Bookings</th><th>Joined</th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((u) => (
                      <tr key={u.id}>
                        <td><strong>{u.name}</strong><div className="small muted mono">{u.id}</div></td>
                        <td className="small">{u.email}<div className="muted">{u.phone || '—'}</div></td>
                        <td><Badge tone="outline">{u.role.replace(/_/g, ' ')}</Badge></td>
                        <td><Badge tone={u.status === 'ACTIVE' ? 'ok' : 'warn'}>{u.status}</Badge></td>
                        <td className="num">{u.bookings_count ?? 0}</td>
                        <td className="small nowrap">{formatDateTime(u.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------- Payments --------------------------------- */

export function AdminPaymentsPage({ mode = 'payments' }: { mode?: 'payments' | 'reconciliation' }) {
  const endpoint = mode === 'reconciliation' ? '/api/v1/admin/reconciliation' : '/api/v1/admin/payments';
  const state = useApi<any>(endpoint);
  const data = state.data;
  const [tab, setTab] = useState<'payments' | 'ledger' | 'exceptions' | 'refunds'>('payments');

  return (
    <AdminShell
      title={mode === 'reconciliation' ? 'Payments reconciliation' : 'Payments'}
      subtitle="Real payment records, ledger entries, commissions, refunds and reconciliation exceptions. No simulated payment is shown as real money."
    >
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Payments" value={data.totals.paymentsTotal ?? 0} sub={`${data.totals.pendingCount ?? 0} pending`} />
            <Stat label="Verified received" value={formatMoney(data.totals.received ?? 0)} sub={`${data.totals.paidCount ?? 0} paid`} />
            <Stat label="Failed" value={data.totals.failedCount ?? 0} />
            <Stat label="Refunded" value={formatMoney(data.totals.refundedAmount ?? 0)} sub={`${data.totals.refundsPending ?? 0} pending`} />
            <Stat label="Exceptions" value={data.totals.exceptions ?? 0} sub="Needs human reconciliation" />
          </div>

          <div className="row mt-2" style={{ marginBottom: 12 }}>
            {(['payments', 'ledger', 'exceptions', 'refunds'] as const).map((t) => (
              <button key={t} type="button" className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t)}>
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {tab === 'payments' ? (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Payment</th><th>Booking</th><th>Customer</th><th>Provider</th><th className="num">Amount</th><th>Status</th><th>Reconciliation</th></tr></thead>
                  <tbody>
                    {(data.data ?? []).map((p: any) => (
                      <tr key={p.id}>
                        <td className="mono small">{p.reference}<div className="small muted">{formatDateTime(p.created_at)}</div></td>
                        <td className="mono small">{p.booking_reference}<div className="small muted">{p.listing_title}</div></td>
                        <td className="small">{p.customer_name}</td>
                        <td className="small">{p.provider}{p.test_mode ? <div><Badge tone="info">simulator</Badge></div> : null}</td>
                        <td className="num">{formatMoney(Number(p.amount), p.currency)}</td>
                        <td><StatusBadge status={p.status} kind="payment" /></td>
                        <td className="small">{p.reconciliation_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(data.data ?? []).length === 0 ? <Empty title="No payments recorded yet" /> : null}
            </div>
          ) : null}

          {tab === 'ledger' ? (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Account</th><th>Direction</th><th>Currency</th><th className="num">Entries</th><th className="num">Total</th></tr></thead>
                  <tbody>
                    {(data.ledger ?? []).map((l: any, i: number) => (
                      <tr key={`${l.account}-${l.direction}-${i}`}>
                        <td className="mono small">{l.account}</td>
                        <td>{l.direction}</td>
                        <td>{l.currency}</td>
                        <td className="num">{l.entries}</td>
                        <td className="num">{formatMoney(Number(l.total), l.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(data.ledger ?? []).length === 0 ? <Empty title="No ledger entries yet" /> : null}
            </div>
          ) : null}

          {tab === 'exceptions' ? (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Type</th><th>Reference</th><th>Booking</th><th>Detail</th><th>When</th></tr></thead>
                  <tbody>
                    {(data.exceptions ?? []).map((e: any, i: number) => (
                      <tr key={`${e.type}-${e.reference}-${i}`}>
                        <td><Badge tone="warn">{e.type}</Badge></td>
                        <td className="mono small">{e.reference}</td>
                        <td className="mono small">{e.bookingReference || '—'}</td>
                        <td className="small">{e.detail}</td>
                        <td className="small nowrap">{formatDateTime(e.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(data.exceptions ?? []).length === 0 ? <Empty title="No reconciliation exceptions"><p>All recorded payments currently reconcile cleanly.</p></Empty> : null}
            </div>
          ) : null}

          {tab === 'refunds' ? (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Refund</th><th>Booking</th><th>Payment</th><th className="num">Amount</th><th>Status</th><th>Reason</th></tr></thead>
                  <tbody>
                    {(data.refunds ?? []).map((r: any) => (
                      <tr key={r.id}>
                        <td className="mono small">{r.reference || r.id}<div className="small muted">{formatDateTime(r.created_at)}</div></td>
                        <td className="mono small">{r.booking_reference}</td>
                        <td className="small">{r.payment_reference} · {r.payment_provider}</td>
                        <td className="num">{formatMoney(Number(r.amount), r.currency)}</td>
                        <td><StatusBadge status={r.status} kind="refund" /></td>
                        <td className="small">{r.reason || '—'}{r.failure_reason ? <div className="small muted">{r.failure_reason}</div> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(data.refunds ?? []).length === 0 ? <Empty title="No refunds recorded yet" /> : null}
            </div>
          ) : null}
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminRefundsPage() {
  const state = useApi<{ data: any[]; scope: string }>('/api/v1/refunds?scope=all');
  return (
    <AdminShell title="Refunds" subtitle="Refund requests across all bookings. Refunds are issued against verified payments only.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        state.data.data.length === 0 ? <Empty title="No refunds recorded yet" /> : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Refund</th><th>Booking</th><th>Customer</th><th className="num">Amount</th><th>Status</th><th>Reason</th><th>Requested</th></tr></thead>
                <tbody>
                  {state.data.data.map((r) => (
                    <tr key={r.id}>
                      <td className="mono small">{r.reference || r.id}</td>
                      <td className="mono small">{r.booking_reference}<div className="small muted">{r.listing_title}</div></td>
                      <td className="small">{r.customer_name}</td>
                      <td className="num">{formatMoney(Number(r.amount), r.currency)}</td>
                      <td><StatusBadge status={r.status} kind="refund" /></td>
                      <td className="small">{r.reason || '—'}</td>
                      <td className="small nowrap">{formatDateTime(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------- Payouts ---------------------------------- */

export function AdminPayoutsPage() {
  const state = useApi<any>('/api/v1/admin/payouts');
  const data = state.data;
  return (
    <AdminShell title="Payouts" subtitle="Payout batches and provider payable balances from the ledger.">
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <Alert tone="info" title="Manual settlement">{data.summary?.note}</Alert>
          <div className="stat-grid">
            <Stat label="Payout batches" value={data.summary?.total ?? 0} />
            <Stat label="Pending" value={data.summary?.pending ?? 0} />
            <Stat label="Paid" value={data.summary?.paid ?? 0} />
            <Stat label="Total paid" value={formatMoney(data.summary?.totalPaid ?? 0)} />
            <Stat label="Unsettled payable" value={formatMoney(data.summary?.totalPayable ?? 0)} />
          </div>
          <h3 className="mt-2">Payout batches</h3>
          {data.data?.length === 0 ? <Empty title="No payout batches yet" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Payout</th><th>Business</th><th className="num">Amount</th><th>Status</th><th>Period</th><th>Created</th></tr></thead>
                  <tbody>
                    {data.data.map((p: any) => (
                      <tr key={p.id}>
                        <td className="mono small">{p.reference || p.id}</td>
                        <td>{p.business_name || p.business_id}</td>
                        <td className="num">{formatMoney(Number(p.amount), p.currency || 'KES')}</td>
                        <td><StatusBadge status={p.status} kind="payout" /></td>
                        <td className="small">{p.period_start || '—'} → {p.period_end || '—'}</td>
                        <td className="small nowrap">{formatDateTime(p.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <h3 className="mt-2">Business payable balances</h3>
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Business</th><th>KYC</th><th className="num">Unsettled payable</th></tr></thead>
                <tbody>
                  {(data.businesses ?? []).map((b: any) => (
                    <tr key={b.id}>
                      <td><strong>{b.name}</strong><div className="small muted mono">{b.id}</div></td>
                      <td><Badge tone={b.kyc_status === 'VERIFIED' ? 'ok' : 'warn'}>{b.kyc_status}</Badge></td>
                      <td className="num">{formatMoney(Number(b.payable ?? 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------ Commissions ------------------------------- */

export function AdminCommissionsPage() {
  const state = useApi<{ data: any[]; summary: Record<string, number> }>('/api/v1/admin/commissions');
  const data = state.data;
  return (
    <AdminShell title="Commissions" subtitle="Platform and agent commissions recorded on bookings.">
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Commission records" value={data.summary.total ?? 0} />
            <Stat label="Pending" value={formatMoney(data.summary.pending ?? 0)} />
            <Stat label="Earned" value={formatMoney(data.summary.earned ?? 0)} />
            <Stat label="Reversed" value={formatMoney(data.summary.reversed ?? 0)} />
            <Stat label="Platform total" value={formatMoney(data.summary.platformTotal ?? 0)} />
            <Stat label="Agent total" value={formatMoney(data.summary.agentTotal ?? 0)} />
          </div>
          {data.data.length === 0 ? <Empty title="No commissions recorded yet" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Booking</th><th>Owner</th><th>Type</th><th className="num">Rate</th><th className="num">Amount</th><th>Status</th><th>Created</th></tr></thead>
                  <tbody>
                    {data.data.map((c: any) => (
                      <tr key={c.id}>
                        <td className="mono small">{c.booking_reference}<div className="small muted">{c.listing_title}</div></td>
                        <td>{c.owner_name}</td>
                        <td><Badge tone="outline">{c.owner_type}</Badge></td>
                        <td className="num">{c.rate}%</td>
                        <td className="num">{formatMoney(Number(c.amount), c.currency || 'KES')}</td>
                        <td><StatusBadge status={c.status} kind="generic" /></td>
                        <td className="small nowrap">{formatDateTime(c.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------- Promotions ------------------------------- */

export function AdminPromotionsPage() {
  const state = useApi<{ data: any[]; note?: string }>('/api/v1/admin/promotions');
  return (
    <AdminShell title="Promotions" subtitle="Merchandising placeholders. Coupons are the only mechanism that changes prices.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.note ? <Alert tone="info" title="How promotions work">{state.data.note}</Alert> : null}
          {state.data.data.length === 0 ? <Empty title="No promotions yet" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Name</th><th>Status</th><th>Starts</th><th>Ends</th><th>Created</th></tr></thead>
                  <tbody>
                    {state.data.data.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong><div className="small muted">{p.description}</div></td>
                        <td><Badge tone={p.status === 'ACTIVE' ? 'ok' : 'muted'}>{p.status}</Badge></td>
                        <td className="small">{p.starts_at ? formatDateTime(p.starts_at) : '—'}</td>
                        <td className="small">{p.ends_at ? formatDateTime(p.ends_at) : '—'}</td>
                        <td className="small nowrap">{formatDateTime(p.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminCouponsPage() {
  const state = useApi<{ data: any[]; summary: Record<string, number> }>('/api/v1/coupons');
  return (
    <AdminShell title="Coupons" subtitle="Discount coupons and redemption totals.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          <div className="stat-grid">
            <Stat label="Coupons" value={state.data.summary.total ?? 0} />
            <Stat label="Active" value={state.data.summary.active ?? 0} />
            <Stat label="Paused" value={state.data.summary.paused ?? 0} />
            <Stat label="Expired" value={state.data.summary.expired ?? 0} />
          </div>
          {state.data.data.length === 0 ? <Empty title="No coupons yet" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Code</th><th>Type</th><th className="num">Value</th><th>Status</th><th className="num">Redemptions</th><th className="num">Discount given</th><th>Ends</th></tr></thead>
                  <tbody>
                    {state.data.data.map((c) => (
                      <tr key={c.id}>
                        <td><strong className="mono">{c.code}</strong><div className="small muted">{c.description}</div></td>
                        <td className="small">{c.discount_type}</td>
                        <td className="num">{c.discount_type === 'PERCENT' ? `${c.discount_value}%` : formatMoney(Number(c.discount_value))}</td>
                        <td><Badge tone={c.status === 'ACTIVE' ? 'ok' : 'muted'}>{c.status}</Badge></td>
                        <td className="num">{c.redemption_count ?? 0}</td>
                        <td className="num">{formatMoney(Number(c.total_discount ?? 0))}</td>
                        <td className="small">{c.ends_at ? formatDateTime(c.ends_at) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------ Integrations ------------------------------ */

export function AdminIntegrationsPage() {
  const state = useApi<{ data: any[]; summary: Record<string, number> }>('/api/v1/admin/integrations');
  return (
    <AdminShell title="Integrations" subtitle="Integration registry with live credential checks. Only CONNECTED means the service is configured for real delivery.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          <div className="stat-grid">
            <Stat label="Integrations" value={state.data.summary.total ?? 0} />
            <Stat label="Connected" value={state.data.summary.connected ?? 0} />
            <Stat label="Not configured" value={state.data.summary.notConfigured ?? 0} />
            <Stat label="Awaiting setup" value={state.data.summary.awaitingSetup ?? 0} />
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Integration</th><th>Category</th><th>Status</th><th>Live check</th></tr></thead>
                <tbody>
                  {state.data.data.map((i) => (
                    <tr key={i.id ?? i.key}>
                      <td><strong>{i.name}</strong><div className="small muted mono">{i.key}</div></td>
                      <td className="small">{i.category}</td>
                      <td><StatusBadge status={i.effective_status ?? i.status} kind="integration" /></td>
                      <td className="small">{i.live_note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminNotificationsPage() {
  const state = useApi<{ data: any[]; pagination: { page: number; pageSize: number; total: number; totalPages: number }; summary: any }>('/api/v1/admin/notifications?page=1&pageSize=50');
  return (
    <AdminShell title="Notifications" subtitle="Recorded notification intents. GENERATED/QUEUED means no provider accepted the message.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.summary?.note ? <Alert tone="info" title="Delivery status">{state.data.summary.note}</Alert> : null}
          {state.data.data.length === 0 ? <Empty title="No notifications recorded yet" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Channel</th><th>Recipient</th><th>Template</th><th>Status</th><th>Booking</th><th>Created</th></tr></thead>
                  <tbody>
                    {state.data.data.map((n) => (
                      <tr key={n.id}>
                        <td><Badge tone="outline">{n.channel}</Badge></td>
                        <td className="small">{n.recipient}</td>
                        <td className="small">{n.template}</td>
                        <td><StatusBadge status={n.status} kind="notification" /></td>
                        <td className="mono small">{n.booking_reference || '—'}</td>
                        <td className="small nowrap">{formatDateTime(n.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminAuditPage() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [debouncedQ]);
  const query = new URLSearchParams({ page: String(page), pageSize: '25' });
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<{ data: any[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(
    `/api/v1/admin/audit?${query.toString()}`,
  );
  return (
    <AdminShell title="Audit trail" subtitle="Append-only record of sensitive platform actions.">
      <div className="card">
        <label className="field">
          <span>Search</span>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Summary, entity ID or action" />
        </label>
      </div>
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.data.length === 0 ? <Empty title="No audit events match" /> : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Summary</th></tr></thead>
                  <tbody>
                    {state.data.data.map((a) => (
                      <tr key={a.id}>
                        <td className="small nowrap">{formatDateTime(a.created_at)}</td>
                        <td className="small">{a.actor_name || a.actor_id || 'system'}<div className="muted">{a.actor_role}</div></td>
                        <td><Badge tone="outline">{a.action}</Badge></td>
                        <td className="small mono">{a.entity_type}{a.entity_id ? ` · ${a.entity_id}` : ''}</td>
                        <td className="small">{a.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminSettingsPage() {
  const state = useApi<{ settings: any[]; note?: string }>('/api/v1/admin/settings');
  return (
    <AdminShell title="Settings" subtitle="Runtime configuration actually in force in this process.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.note ? <Alert tone="info" title="Read-only settings">{state.data.note}</Alert> : null}
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Setting</th><th>Value</th><th>Source</th><th>Note</th></tr></thead>
                <tbody>
                  {state.data.settings.map((s) => (
                    <tr key={s.key}>
                      <td><strong>{s.label}</strong><div className="small muted mono">{s.key}</div></td>
                      <td>{s.value}{s.unit ? ` ${s.unit}` : ''}</td>
                      <td className="small mono">{s.source}</td>
                      <td className="small">{s.note || (s.editable ? 'Editable' : 'Read-only')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </AdminShell>
  );
}

/* ----------------------------- Reconciliation ----------------------------- */

export function AdminListingsReconciliationPage() {
  const state = useApi<any>('/api/v1/admin/listings-reconciliation');
  const data = state.data;
  return (
    <AdminShell title="Listings reconciliation" subtitle="Approved vs publicly visible catalogue reconciliation.">
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Listings" value={data.totals.total} />
            <Stat label="Live" value={data.totals.live} />
            <Stat label="Publicly visible" value={data.totals.public} />
            <Stat label="Live but hidden" value={data.totals.liveButHidden} />
            <Stat label="Approved, not published" value={data.totals.approvedNotPublished} />
          </div>
          {data.liveButHidden.length > 0 ? (
            <>
              <h3 className="mt-2">Live but hidden from public</h3>
              <div className="card" style={{ padding: 0 }}>
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Listing</th><th>Provider</th><th>Reason</th></tr></thead>
                    <tbody>
                      {data.liveButHidden.map((l: any) => (
                        <tr key={l.id}>
                          <td><strong>{l.title}</strong><div className="small muted mono">{l.id}</div></td>
                          <td className="small">{l.providerName}</td>
                          <td className="small">{l.publicReason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : <Alert tone="ok" title="No hidden live listings">Every LIVE listing is publicly visible.</Alert>}
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminEventsAuditPage() {
  const state = useApi<any>('/api/v1/admin/events-audit');
  const data = state.data;
  return (
    <AdminShell title="Events audit" subtitle="Event listings, sessions, ticket types, sales and public visibility.">
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Event listings" value={data.totals.total} />
            <Stat label="Public" value={data.totals.public} />
            <Stat label="Excluded from public" value={data.totals.excluded} />
            <Stat label="Live but excluded" value={data.totals.liveButExcluded} />
          </div>
          {data.events.length === 0 ? <Empty title="No event listings yet" /> : data.events.map((e: any) => (
            <div key={e.id} className="card" style={{ marginBottom: 12 }}>
              <div className="row-between">
                <div>
                  <strong>{e.title}</strong> <StatusBadge status={e.status} kind="listing" />
                  <div className="small muted">{e.destination || 'No destination'} · {e.id}</div>
                  {!e.isPublic ? <div className="small">Not public: {e.exclusionReason}</div> : null}
                </div>
                <div className="row">
                  <Badge tone={e.isPublic ? 'ok' : 'warn'}>{e.isPublic ? 'Public' : 'Hidden'}</Badge>
                  <Link href={`/listing/${e.id}`} className="btn btn-sm btn-outline">View</Link>
                </div>
              </div>
              <div className="small muted mt-1">
                {e.sessions.length} session(s) · {e.ticketTypes.length} ticket type(s) · {e.ticketsSold} ticket(s) sold · {e.paidBookings} paid booking(s)
              </div>
            </div>
          ))}
        </>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------- Registers & honest stubs ----------------------- */

export function AdminRegisterPage({ module, title, subtitle }: { module: string; title: string; subtitle?: string }) {
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <PlatformRecordsPanel module={module} heading={false} />
    </AdminShell>
  );
}

export function AdminNotAvailablePage({
  title,
  subtitle,
  body,
  links = [],
}: {
  title: string;
  subtitle?: string;
  body: string;
  links?: Array<{ href: string; label: string }>;
}) {
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <div className="card">
        <Alert tone="info" title="Not implemented in this build">{body}</Alert>
        {links.length > 0 ? (
          <div className="row mt-2">
            {links.map((l) => <Link key={l.href} href={l.href} className="btn btn-outline btn-sm">{l.label}</Link>)}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
