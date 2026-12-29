'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { BOOKING_STATUS_LABELS, BOOKING_VERTICALS, formatDateTime, formatMoney } from '@/lib/constants';
import { bookingWhen, verticalLabel } from '@/lib/ui-format';
import { useApi, useDebounced } from '@/components/hooks';
import { WorkspaceShell } from '@/components/workspace-shell';
import { AGENT_NAV, AGENT_WORKSPACE_ROLES } from '@/components/nav';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination, Stat, StatusBadge } from '@/components/ui';
import type { BookingListResponse } from '@/components/pages/provider-pages';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function AgentShell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <WorkspaceShell title={title} subtitle={subtitle} nav={AGENT_NAV} roles={AGENT_WORKSPACE_ROLES} workspaceName="Agent workspace" actions={actions}>
      {children}
    </WorkspaceShell>
  );
}

export interface AgentCustomerRow {
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  bookings_count: number;
  total_value: number;
  last_booking_at: string;
}

export interface AgentOverviewData {
  bookings: { total: number; confirmed: number; pending: number; totalValue: number; totalPaid: number };
  commissions: Array<{ status: string; count: number; total: number }>;
  customers: AgentCustomerRow[];
  commissionRate: number;
}

function commissionTotals(rows: AgentOverviewData['commissions']): Record<string, { count: number; total: number }> {
  const out: Record<string, { count: number; total: number }> = {};
  for (const r of rows) out[r.status] = { count: Number(r.count), total: Number(r.total ?? 0) };
  return out;
}

const COMMISSION_STATUS_TONES: Record<string, 'warn' | 'ok' | 'danger' | 'muted'> = {
  PENDING: 'warn',
  EARNED: 'ok',
  REVERSED: 'danger',
};

/* --------------------------------- overview -------------------------------- */

export function AgentOverviewPage({ variant = 'overview' }: { variant?: 'overview' | 'dashboard' }) {
  const state = useApi<AgentOverviewData>('/api/v1/agent/overview');
  const recent = useApi<BookingListResponse>('/api/v1/bookings?scope=agent&page=1&pageSize=6');
  const data = state.data;
  const comm = commissionTotals(data?.commissions ?? []);
  const earned = comm.EARNED?.total ?? 0;
  const pending = comm.PENDING?.total ?? 0;
  const reversed = comm.REVERSED?.total ?? 0;

  return (
    <AgentShell
      title={variant === 'dashboard' ? 'Agent dashboard' : 'Agent workspace'}
      subtitle="Bookings you have introduced to Suparmall, your customers, and the commission recorded on those bookings."
      actions={<><Link href="/bookings" className="btn btn-primary btn-sm">Browse marketplaces</Link><Link href="/agent/bookings" className="btn btn-outline btn-sm">My bookings</Link></>}
    >
      {state.loading && !data ? <Loading label="Loading agent workspace…" /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Bookings introduced" value={data.bookings.total} sub={`${data.bookings.confirmed} confirmed · ${data.bookings.pending} awaiting payment or approval`} />
            <Stat label="Total booking value" value={formatMoney(data.bookings.totalValue)} sub="Sum of booking totals you introduced" />
            <Stat label="Verified paid" value={formatMoney(data.bookings.totalPaid)} sub="Only verified payments count" />
            <Stat label="Commission rate" value={`${data.commissionRate}%`} sub="Recorded on the verified payment amount" />
            <Stat label="Commission earned" value={formatMoney(earned)} sub="Bookings completed" />
            <Stat label="Commission pending" value={formatMoney(pending)} sub="Paid bookings not yet completed" />
            <Stat label="Commission reversed" value={formatMoney(reversed)} sub="Cancelled or refunded bookings" />
            <Stat label="Customers" value={data.customers.length} sub="Distinct customers you have booked" />
          </div>

          <div className="card card-soft">
            <h3>How agent commission works</h3>
            <p className="small mb-0">
              When a booking attributed to you receives a <strong>verified payment</strong>, Suparmall records a {data.commissionRate}% commission as <Badge tone="warn">PENDING</Badge>. It becomes <Badge tone="ok">EARNED</Badge> when the booking is marked completed, and is <Badge tone="danger">REVERSED</Badge> if the booking is cancelled or refunded. Commission payout to agents is settled off-platform by the finance team; this page shows the recorded position only.
            </p>
          </div>
        </>
      ) : null}

      <div className="card">
        <div className="card-head">
          <h3 style={{ margin: 0 }}>Recent bookings</h3>
          <Link href="/agent/bookings" className="btn btn-sm btn-ghost">All bookings →</Link>
        </div>
        {recent.loading && !recent.data ? <Loading /> : null}
        {recent.error ? <ErrorBox error={recent.error} onRetry={recent.reload} /> : null}
        {recent.data && recent.data.data.length === 0 ? (
          <Empty title="No bookings yet">
            <p>Bookings you create for customers while signed in with your agent account are attributed to you and appear here.</p>
            <Link href="/bookings" className="btn btn-primary btn-sm">Browse marketplaces</Link>
          </Empty>
        ) : null}
        {recent.data && recent.data.data.length > 0 ? (
          <div className="table-wrap">
            <table className="table table-compact">
              <thead><tr><th>Reference</th><th>Customer</th><th>What</th><th>When</th><th className="num">Total</th><th className="num">Paid</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {recent.data.data.map((b) => (
                  <tr key={b.id}>
                    <td className="mono small">{b.reference}<div className="small muted">{formatDateTime(b.created_at)}</div></td>
                    <td>{b.customer_name}</td>
                    <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}</div></td>
                    <td className="small">{bookingWhen(b)}</td>
                    <td className="num">{b.total > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                    <td className="num">{formatMoney(b.amount_paid, b.currency)}</td>
                    <td><StatusBadge status={b.status} kind="booking" /></td>
                    <td className="right"><Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </AgentShell>
  );
}

/* --------------------------------- bookings -------------------------------- */

export function AgentBookingsPage() {
  const [status, setStatus] = useState('');
  const [vertical, setVertical] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [status, vertical, debouncedQ]);

  const query = new URLSearchParams({ scope: 'agent', page: String(page), pageSize: '12' });
  if (status) query.set('status', status);
  if (vertical) query.set('vertical', vertical);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<BookingListResponse>(`/api/v1/bookings?${query.toString()}`);

  return (
    <AgentShell
      title="Agent bookings"
      subtitle="Every booking attributed to your agent account, with the verified amount paid and current status."
      actions={<Link href="/bookings" className="btn btn-primary btn-sm">New booking</Link>}
    >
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
            <Empty title="No bookings match these filters">
              <p>Bookings created through your agent account appear here. Change the filters or start a new booking on a marketplace.</p>
              <Link href="/bookings" className="btn btn-primary btn-sm">Browse marketplaces</Link>
            </Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Reference</th><th>Customer</th><th>What</th><th>When</th><th className="num">Total</th><th className="num">Paid</th><th>Status</th><th>Payment</th><th></th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((b) => (
                      <tr key={b.id}>
                        <td className="mono small">{b.reference}<div className="small muted">{formatDateTime(b.created_at)}</div></td>
                        <td><strong>{b.customer_name}</strong><div className="small muted">{b.customer_email}</div></td>
                        <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}</div></td>
                        <td className="small">{bookingWhen(b)}</td>
                        <td className="num">{b.total > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                        <td className="num">{formatMoney(b.amount_paid, b.currency)}</td>
                        <td><StatusBadge status={b.status} kind="booking" /></td>
                        <td><StatusBadge status={b.payment_status} kind="payment" /></td>
                        <td className="right">
                          <Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link>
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
    </AgentShell>
  );
}

/* -------------------------------- customers -------------------------------- */

export function AgentCustomersPage() {
  const state = useApi<AgentOverviewData>('/api/v1/agent/overview');
  const rows = state.data?.customers ?? [];
  return (
    <AgentShell title="Agent customers" subtitle="People you have booked for, aggregated from the bookings attributed to your account.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No customers yet">
          <p>When you create a booking on behalf of a customer while signed in as an agent, that customer is listed here.</p>
          <Link href="/bookings" className="btn btn-primary btn-sm">Browse marketplaces</Link>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Customer</th><th>Contact</th><th className="num">Bookings</th><th className="num">Total value</th><th>Last booking</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.customer_email.toLowerCase()}>
                    <td><strong>{c.customer_name}</strong></td>
                    <td className="small">{c.customer_email}<div className="muted">{c.customer_phone || '—'}</div></td>
                    <td className="num">{c.bookings_count}</td>
                    <td className="num">{formatMoney(c.total_value)}</td>
                    <td className="small">{formatDateTime(c.last_booking_at)}</td>
                    <td className="right"><Link href={`/agent/bookings?q=${encodeURIComponent(c.customer_email)}`} className="btn btn-sm btn-outline">Bookings</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </AgentShell>
  );
}

/* ------------------------------- commissions ------------------------------- */

export function AgentCommissionsPage() {
  const state = useApi<AgentOverviewData>('/api/v1/agent/overview');
  const data = state.data;
  const comm = commissionTotals(data?.commissions ?? []);
  const total = (comm.PENDING?.total ?? 0) + (comm.EARNED?.total ?? 0) + (comm.REVERSED?.total ?? 0);

  return (
    <AgentShell
      title="Agent commissions"
      subtitle="Commission recorded against the bookings attributed to you. Calculations use verified payments only."
      actions={<Link href="/agent/bookings" className="btn btn-sm btn-outline">Bookings</Link>}
    >
      <Alert tone="info" title="Commission lifecycle">
        Commission is recorded at {data?.commissionRate ?? 5}% of each <strong>verified payment</strong> on a booking attributed to you. It starts as <Badge tone="warn">PENDING</Badge>, becomes <Badge tone="ok">EARNED</Badge> when the booking is completed, and is <Badge tone="danger">REVERSED</Badge> if the booking is cancelled or refunded. Payouts to agents are settled off-platform by the finance team — this page records the position, it does not move money.
      </Alert>

      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            <Stat label="Pending commission" value={formatMoney(comm.PENDING?.total ?? 0)} sub={`${comm.PENDING?.count ?? 0} booking(s) paid but not completed`} />
            <Stat label="Earned commission" value={formatMoney(comm.EARNED?.total ?? 0)} sub={`${comm.EARNED?.count ?? 0} completed booking(s)`} />
            <Stat label="Reversed commission" value={formatMoney(comm.REVERSED?.total ?? 0)} sub={`${comm.REVERSED?.count ?? 0} cancelled or refunded booking(s)`} />
            <Stat label="Total recorded" value={formatMoney(total)} sub={`${data.commissions.reduce((s, c) => s + Number(c.count), 0)} commission row(s)`} />
            <Stat label="Commission rate" value={`${data.commissionRate}%`} sub="Of each verified payment on your bookings" />
            <Stat label="Verified paid on your bookings" value={formatMoney(data.bookings.totalPaid)} sub={`Across ${data.bookings.total} booking(s)`} />
          </div>

          <div className="card">
            <h3>Commission by status</h3>
            {data.commissions.length === 0 ? (
              <Empty title="No commission recorded yet">
                <p>Commission rows are created when a booking attributed to you receives a verified payment.</p>
              </Empty>
            ) : (
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th>Status</th><th className="num">Rows</th><th className="num">Amount</th><th>Meaning</th></tr></thead>
                  <tbody>
                    {data.commissions.map((c) => (
                      <tr key={c.status}>
                        <td><Badge tone={COMMISSION_STATUS_TONES[c.status] ?? 'muted'}>{c.status.replace(/_/g, ' ').toLowerCase()}</Badge></td>
                        <td className="num">{c.count}</td>
                        <td className="num">{formatMoney(c.total)}</td>
                        <td className="small muted">
                          {c.status === 'PENDING' ? 'Waiting for the booking to be completed.' : c.status === 'EARNED' ? 'Booking completed — commission earned.' : c.status === 'REVERSED' ? 'Booking cancelled or refunded — commission reversed.' : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="note mb-0">Commission is computed on the payment amount when each payment is verified, so a deposit-only payment records commission on the deposit; the balance records further commission when it is paid. Reversals are recorded when a booking is cancelled or refunded.</p>
          </div>
        </>
      ) : null}
    </AgentShell>
  );
}

/* ---------------------------------- reports -------------------------------- */

export function AgentReportsPage() {
  const state = useApi<AgentOverviewData>('/api/v1/agent/overview');
  const bookings = useApi<BookingListResponse>('/api/v1/bookings?scope=agent&page=1&pageSize=50');
  const data = state.data;
  const comm = commissionTotals(data?.commissions ?? []);
  const byVertical = new Map<string, { count: number; total: number; paid: number }>();
  for (const b of bookings.data?.data ?? []) {
    const key = String(b.vertical ?? 'OTHER');
    const cur = byVertical.get(key) ?? { count: 0, total: 0, paid: 0 };
    cur.count += 1;
    cur.total += Number(b.total ?? 0);
    cur.paid += Number(b.amount_paid ?? 0);
    byVertical.set(key, cur);
  }
  const byStatus = bookings.data?.summary.byStatus ?? [];

  return (
    <AgentShell title="Agent reports" subtitle="Booking value, receipts and commission across the bookings attributed to you.">
      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {bookings.error ? <ErrorBox error={bookings.error} onRetry={bookings.reload} /> : null}
      {data ? (
        <div className="stat-grid">
          <Stat label="Bookings" value={data.bookings.total} sub={`${data.bookings.confirmed} confirmed · ${data.bookings.pending} pending`} />
          <Stat label="Booking value" value={formatMoney(data.bookings.totalValue)} sub="All statuses" />
          <Stat label="Verified paid" value={formatMoney(data.bookings.totalPaid)} sub="Received against these bookings" />
          <Stat label="Outstanding" value={formatMoney(Math.max(0, data.bookings.totalValue - data.bookings.totalPaid))} sub="Balance not yet paid" />
          <Stat label="Commission earned" value={formatMoney(comm.EARNED?.total ?? 0)} sub="From completed bookings" />
          <Stat label="Commission pending" value={formatMoney(comm.PENDING?.total ?? 0)} sub="From paid, not-yet-completed bookings" />
        </div>
      ) : null}

      <div className="split">
        <div className="card">
          <h3>Bookings by marketplace</h3>
          {byVertical.size === 0 ? <p className="muted mb-0">No bookings yet.</p> : (
            <div className="table-wrap">
              <table className="table table-compact">
                <thead><tr><th>Marketplace</th><th className="num">Bookings</th><th className="num">Value</th><th className="num">Verified paid</th></tr></thead>
                <tbody>
                  {Array.from(byVertical.entries()).map(([vertical, row]) => (
                    <tr key={vertical}>
                      <td>{verticalLabel(vertical)}</td>
                      <td className="num">{row.count}</td>
                      <td className="num">{formatMoney(row.total)}</td>
                      <td className="num">{formatMoney(row.paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {bookings.data && bookings.data.pagination.total > bookings.data.data.length ? (
            <p className="note mb-0">Figures cover the {bookings.data.data.length} most recent bookings of {bookings.data.pagination.total}. Summary stats above cover every booking.</p>
          ) : null}
        </div>
        <div className="card">
          <h3>Bookings by status</h3>
          {byStatus.length === 0 ? <p className="muted mb-0">No bookings yet.</p> : (
            <div className="table-wrap">
              <table className="table table-compact">
                <thead><tr><th>Status</th><th className="num">Bookings</th><th className="num">Value</th></tr></thead>
                <tbody>
                  {byStatus.map((s) => (
                    <tr key={s.status}>
                      <td><StatusBadge status={s.status} kind="booking" /></td>
                      <td className="num">{s.count}</td>
                      <td className="num">{formatMoney(s.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AgentShell>
  );
}
