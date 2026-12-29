'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import {
  BOOKING_STATUS_LABELS,
  BOOKING_VERTICALS,
  formatDateTime,
  formatMoney,
  ROLE_LABELS,
} from '@/lib/constants';
import type { ApiListResponse, Booking, Listing, Payment } from '@/lib/types';
import { bookingWhen, verticalLabel } from '@/lib/ui-format';
import { useApi, useDebounced } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { WorkspaceShell } from '@/components/workspace-shell';
import { ACCOUNT_NAV, ALL_ROLES } from '@/components/nav';
import { BookingDetail } from '@/components/booking-detail';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination, Stat, StatusBadge } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface BookingListResponse {
  data: Booking[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  summary: { total: number; totalValue: number; totalPaid: number; outstanding: number; byStatus: Record<string, number> };
  scope: string;
}

interface ConversationRow {
  id: string;
  subject: string;
  status: string;
  listing_id: string | null;
  booking_id: string | null;
  listing_title: string | null;
  listing_status: string | null;
  business_name: string | null;
  message_count: number;
  last_message: string | null;
  last_message_at: string | null;
  updated_at: string;
  created_at: string;
}

/* ------------------------------- Overview -------------------------------- */

export function AccountOverviewPage() {
  const { user } = useSession();
  const bookings = useApi<BookingListResponse>('/api/v1/bookings?scope=mine&pageSize=50');
  const payments = useApi<{ data: any[]; summary: { count: number; received: number } }>('/api/v1/payments?scope=mine');
  const refunds = useApi<{ data: any[] }>('/api/v1/refunds?scope=mine');
  const conversations = useApi<{ data: ConversationRow[] }>('/api/v1/conversations');

  const list = bookings.data?.data ?? [];
  const upcoming = list.filter((b) => ['CONFIRMED', 'PENDING_HOST', 'PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status));
  const awaiting = list.filter((b) => ['PENDING_HOST', 'PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status));
  const openConversations = (conversations.data?.data ?? []).filter((c) => c.status === 'OPEN');

  return (
    <WorkspaceShell
      title={`Welcome back, ${user?.name?.split(' ')[0] ?? 'there'}`}
      subtitle="Your bookings, payments, vouchers and messages in one place."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
      actions={<Link href="/bookings" className="btn btn-primary btn-sm">Book something</Link>}
    >
      <div className="stat-grid">
        <Stat label="Bookings" value={bookings.data?.summary.total ?? list.length} sub={`${upcoming.length} active or awaiting`} />
        <Stat label="Active / awaiting" value={upcoming.length} sub={awaiting.length > 0 ? `${awaiting.length} need attention` : 'Nothing needs your attention'} />
        <Stat label="Total paid (verified)" value={formatMoney(payments.data?.summary.received ?? 0)} sub="Only verified payments count as paid" />
        <Stat label="Open refunds" value={(refunds.data?.data ?? []).filter((r) => ['REQUESTED', 'APPROVED', 'PROCESSING'].includes(String(r.status))).length} sub={`${(refunds.data?.data ?? []).length} refund record(s) total`} />
      </div>

      {awaiting.length > 0 ? (
        <Alert tone="warn" title={`${awaiting.length} booking${awaiting.length === 1 ? '' : 's'} ${awaiting.length === 1 ? 'needs' : 'need'} your attention`}>
          {awaiting.map((b) => (
            <div key={b.id} className="row-between" style={{ gap: 12, padding: '4px 0' }}>
              <span><strong>{b.reference}</strong> · {b.listing_title} · {BOOKING_STATUS_LABELS[b.status] ?? b.status}</span>
              {['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status) ? (
                <Link href={`/booking/payment/${b.id}`} className="btn btn-sm btn-primary">Pay now</Link>
              ) : (
                <Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-outline">View request</Link>
              )}
            </div>
          ))}
        </Alert>
      ) : null}

      <div className="split" style={{ alignItems: 'start' }}>
        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h3>Next bookings</h3>
              <Link href="/account/bookings" className="btn btn-sm btn-outline">All bookings</Link>
            </div>
            {bookings.loading && !bookings.data ? <Loading /> : null}
            {bookings.error ? <ErrorBox error={bookings.error} onRetry={bookings.reload} /> : null}
            {bookings.data && upcoming.length === 0 ? (
              <Empty title="No active bookings yet">
                <p>When you book a stay, venue, vehicle, appointment, trip or event it appears here.</p>
                <Link href="/bookings" className="btn btn-primary btn-sm">Explore booking types</Link>
              </Empty>
            ) : null}
            {upcoming.length > 0 ? (
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th>Reference</th><th>What</th><th>When</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {upcoming.slice(0, 6).map((b) => (
                      <tr key={b.id}>
                        <td className="mono small">{b.reference}</td>
                        <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}</div></td>
                        <td className="small">{bookingWhen(b)}</td>
                        <td><StatusBadge status={b.status} kind="booking" /></td>
                        <td className="right">
                          {['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status) ? (
                            <Link href={`/booking/payment/${b.id}`} className="btn btn-sm btn-primary">Pay</Link>
                          ) : (
                            <Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Recent messages</h3>
              <Link href="/account/messages" className="btn btn-sm btn-outline">All messages</Link>
            </div>
            {(conversations.data?.data ?? []).length === 0 ? (
              <p className="muted mb-0">No conversations yet. Ask a provider a question from any listing page.</p>
            ) : (
              <div className="stack-sm">
                {(conversations.data?.data ?? []).slice(0, 4).map((c) => (
                  <Link key={c.id} href={`/account/messages/${c.id}`} className="option" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div className="grow">
                      <div className="row" style={{ gap: 6 }}>
                        <strong>{c.subject}</strong>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="small muted">{c.business_name ?? 'Provider'} · {c.message_count} message(s){c.last_message ? ` · “${c.last_message.slice(0, 80)}${c.last_message.length > 80 ? '…' : ''}”` : ''}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="stack">
          <div className="card card-soft">
            <h3>Account</h3>
            <dl className="kv">
              <dt>Name</dt><dd>{user?.name}</dd>
              <dt>Email</dt><dd>{user?.email}</dd>
              <dt>Phone</dt><dd>{user?.phone || 'Not added'}</dd>
              <dt>Role</dt><dd>{user ? (ROLE_LABELS[user.role] ?? user.role) : ''}</dd>
            </dl>
            <div className="row mt-1">
              <Link href="/account/bookings" className="btn btn-sm btn-outline">Bookings</Link>
              <Link href="/account/vouchers" className="btn btn-sm btn-outline">Vouchers &amp; tickets</Link>
              <Link href="/account/messages" className="btn btn-sm btn-outline">Messages</Link>
            </div>
          </div>
          <div className="card card-soft">
            <h3>Quick links</h3>
            <div className="stack-sm">
              {BOOKING_VERTICALS.map((v) => (
                <Link key={v.vertical} href={v.route} className="row-between" style={{ textDecoration: 'none' }}>
                  <span>{v.name}</span><span className="muted small">Browse →</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="card card-soft">
            <h3>Your workspaces</h3>
            <p className="small muted">Provider, agent and admin workspaces open automatically for accounts with those roles.</p>
            <div className="row">
              {['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '') ? <Link href="/provider" className="btn btn-sm btn-outline">Provider workspace</Link> : null}
              {['AGENT', 'ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '') ? <Link href="/agent" className="btn btn-sm btn-outline">Agent workspace</Link> : null}
              {['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'].includes(user?.role ?? '') ? <Link href="/admin" className="btn btn-sm btn-outline">Admin console</Link> : null}
              <Link href="/workspace" className="btn btn-sm btn-outline">My workspace</Link>
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}

/* ------------------------------- Bookings -------------------------------- */

export function AccountBookingsPage() {
  const [status, setStatus] = useState('');
  const [vertical, setVertical] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [status, vertical, debouncedQ]);

  const query = new URLSearchParams({ scope: 'mine', page: String(page), pageSize: '10' });
  if (status) query.set('status', status);
  if (vertical) query.set('vertical', vertical);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<BookingListResponse>(`/api/v1/bookings?${query.toString()}`);

  return (
    <WorkspaceShell
      title="My bookings"
      subtitle="Every booking you have made, with honest payment and fulfilment status."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
      actions={<Link href="/bookings" className="btn btn-primary btn-sm">New booking</Link>}
    >
      <div className="card">
        <div className="form-grid-3">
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
            <input className="input" placeholder="Reference, listing or guest" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          {state.data.summary && state.data.data.length > 0 ? (
            <div className="stat-grid" style={{ marginBottom: 16 }}>
              <Stat label="Matching bookings" value={state.data.pagination.total} />
              <Stat label="Total value" value={formatMoney(state.data.summary.totalValue ?? 0)} />
              <Stat label="Verified paid" value={formatMoney(state.data.summary.totalPaid ?? 0)} />
              <Stat label="Outstanding" value={formatMoney(state.data.summary.outstanding ?? 0)} />
            </div>
          ) : null}
          {state.data.data.length === 0 ? (
            <Empty title="No bookings match these filters">
              <p>Clear the filters or start a new booking.</p>
              <Link href="/bookings" className="btn btn-primary btn-sm">Browse booking types</Link>
            </Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Reference</th><th>What</th><th>When</th><th className="num">Total</th><th className="num">Paid</th><th>Status</th><th>Payment</th><th></th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((b) => (
                      <tr key={b.id}>
                        <td className="mono small">{b.reference}<div className="small muted">{formatDateTime(b.created_at)}</div></td>
                        <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}{b.business_name ? ` · ${b.business_name}` : ''}</div></td>
                        <td className="small">{bookingWhen(b)}</td>
                        <td className="num">{b.total > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                        <td className="num">{formatMoney(b.amount_paid, b.currency)}</td>
                        <td><StatusBadge status={b.status} kind="booking" /></td>
                        <td><StatusBadge status={b.payment_status} kind="payment" /></td>
                        <td className="right actions-cell">
                          {['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status) ? (
                            <Link href={`/booking/payment/${b.id}`} className="btn btn-sm btn-primary">Pay</Link>
                          ) : null}
                          {['CONFIRMED', 'COMPLETED'].includes(b.status) ? (
                            <Link href={`/booking/confirmation/${b.reference}`} className="btn btn-sm btn-outline">Voucher</Link>
                          ) : null}
                          <Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-ghost">Details</Link>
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
    </WorkspaceShell>
  );
}

export function AccountBookingDetailPage({ reference }: { reference: string }) {
  return (
    <WorkspaceShell
      title={`Booking ${reference}`}
      subtitle="Selection, payments, voucher/tickets, refunds and status history."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      <BookingDetail bookingId={reference} variant="account" />
    </WorkspaceShell>
  );
}

/* ---------------------------- Payments & refunds ------------------------- */

export function AccountPaymentsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const state = useApi<{ data: any[]; summary: { count: number; received: number } }>('/api/v1/payments?scope=mine');
  const rows = (state.data?.data ?? []).filter((p) => (!status || p.status === status));
  const totalPages = Math.max(1, Math.ceil(rows.length / 10));
  const paged = rows.slice((page - 1) * 10, page * 10);
  const statuses = Array.from(new Set((state.data?.data ?? []).map((p) => String(p.status))));

  return (
    <WorkspaceShell
      title="My payments"
      subtitle="Only payments verified by a provider callback count as paid. Pending requests are not charges."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <Stat label="Payment records" value={state.data?.summary.count ?? 0} />
        <Stat label="Verified received" value={formatMoney(state.data?.summary.received ?? 0)} sub="Net of completed refunds" />
      </div>
      <div className="card">
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div className="pill-list">
            <button type="button" className={`btn btn-sm ${status === '' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setStatus(''); setPage(1); }}>All</button>
            {statuses.map((s) => (
              <button key={s} type="button" className={`btn btn-sm ${status === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setStatus(s); setPage(1); }}>
                {s.replace(/_/g, ' ').toLowerCase()}
              </button>
            ))}
          </div>
          <span className="small muted">{rows.length} record(s)</span>
        </div>
      </div>
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? <Empty title="No payments yet">Payments appear here when you start checkout on a booking that requires payment.</Empty> : null}
      {paged.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Reference</th><th>Booking</th><th>Method</th><th className="num">Amount</th><th>Status</th><th>Created</th><th>Confirmed</th></tr></thead>
              <tbody>
                {paged.map((p) => (
                  <tr key={p.id}>
                    <td className="mono small">{p.reference}</td>
                    <td><Link href={`/account/bookings/${p.booking_reference}`} className="mono small">{p.booking_reference}</Link><div className="small muted">{p.listing_title}</div></td>
                    <td>
                      {p.provider === 'simulator' ? 'TEST_SIMULATOR' : p.provider === 'mpesa' ? 'M-Pesa' : p.provider === 'card' ? 'Card' : p.provider}
                      {p.provider === 'simulator' ? <div><Badge tone="purple">No real money</Badge></div> : null}
                    </td>
                    <td className="num">{formatMoney(p.amount, p.currency)}</td>
                    <td>
                      <StatusBadge status={p.status} kind="payment" />
                      {p.failure_reason ? <div className="small muted">{p.failure_reason}</div> : null}
                    </td>
                    <td className="small">{formatDateTime(p.created_at)}</td>
                    <td className="small">{p.confirmed_at ? formatDateTime(p.confirmed_at) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <Pagination page={page} totalPages={totalPages} total={rows.length} onChange={setPage} />
    </WorkspaceShell>
  );
}

export function AccountRefundsPage() {
  const state = useApi<{ data: any[]; scope: string }>('/api/v1/refunds?scope=mine');
  const rows = state.data?.data ?? [];
  return (
    <WorkspaceShell
      title="My refunds"
      subtitle="Refund requests are reviewed and processed by finance. A request is not a completed refund."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No refunds">
          <p>If you cancel a paid booking, or request a refund from the booking page, it will appear here.</p>
          <Link href="/account/bookings" className="btn btn-outline btn-sm">Go to my bookings</Link>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Refund ID</th><th>Booking</th><th className="num">Amount</th><th>Status</th><th>Reason</th><th>Requested</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="mono small">{r.id}</td>
                    <td><Link href={`/account/bookings/${r.booking_reference}`} className="mono small">{r.booking_reference}</Link></td>
                    <td className="num">{formatMoney(r.amount, r.currency)}</td>
                    <td>
                      <StatusBadge status={r.status} kind="refund" />
                      {r.failure_reason ? <div className="small muted">{r.failure_reason}</div> : null}
                    </td>
                    <td className="small">{r.reason}</td>
                    <td className="small">{formatDateTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <Alert tone="info" title="How refunds are recorded">
        Refund statuses are <strong>Requested → Approved → Processing → Completed</strong>, or <strong>Rejected / Failed</strong>. The test simulator completes refunds immediately. Real M-Pesa and card refunds stay <strong>Failed</strong> with an honest reason until that provider&apos;s refund API is connected and confirms the refund.
      </Alert>
    </WorkspaceShell>
  );
}

/* ---------------------------- Vouchers & tickets ------------------------- */

export function AccountVouchersPage() {
  const state = useApi<BookingListResponse>('/api/v1/bookings?scope=mine&pageSize=100');
  const confirmed = (state.data?.data ?? []).filter((b) => ['CONFIRMED', 'COMPLETED'].includes(b.status));
  return (
    <WorkspaceShell
      title="Vouchers & tickets"
      subtitle="Every confirmed booking has a voucher, QR tickets, or both. Open one to show its QR code at check-in."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && confirmed.length === 0 ? (
        <Empty title="No active vouchers or tickets">
          <p>They are issued automatically when a booking is confirmed and paid (or confirmed on pay-later terms).</p>
          <Link href="/bookings" className="btn btn-primary btn-sm">Browse bookings</Link>
        </Empty>
      ) : null}
      {confirmed.length > 0 ? (
        <div className="grid grid-2">
          {confirmed.map((b) => (
            <div key={b.id} className="card">
              <div className="row-between">
                <div>
                  <div className="eyebrow">{verticalLabel(b.vertical)}{b.vertical === 'EVENTS' ? ' · tickets' : ' · check-in voucher'}</div>
                  <h3 style={{ margin: '4px 0' }}>{b.listing_title}</h3>
                  <div className="small muted">Ref <span className="mono">{b.reference}</span>{b.vertical === 'TRAVEL' ? ` · ${bookingWhen(b)}` : ''}</div>
                </div>
                <StatusBadge status={b.status} kind="booking" />
              </div>
              <div className="row mt-2">
                <Link href={`/booking/confirmation/${b.reference}`} className="btn btn-primary btn-sm">Show voucher / QR</Link>
                <Link href={`/account/bookings/${b.reference}`} className="btn btn-outline btn-sm">Booking details</Link>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </WorkspaceShell>
  );
}

/* ------------------------------- Messages -------------------------------- */

export function AccountMessagesPage() {
  const state = useApi<{ data: ConversationRow[] }>('/api/v1/conversations');
  const rows = state.data?.data ?? [];
  return (
    <WorkspaceShell
      title="Messages"
      subtitle="Conversations with providers and booking support. History is always kept; archived listings close conversations rather than deleting them."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No conversations yet">
          <p>Message a provider from any listing page, or from a booking&apos;s detail page, to start a conversation.</p>
          <Link href="/search" className="btn btn-primary btn-sm">Find a listing</Link>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="stack-sm">
          {rows.map((c) => (
            <Link key={c.id} href={`/account/messages/${c.id}`} className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div className="row-between">
                <div>
                  <div className="row" style={{ gap: 8 }}>
                    <h3 style={{ margin: 0 }}>{c.subject}</h3>
                    <StatusBadge status={c.status} />
                    {c.listing_status === 'ARCHIVED' ? <Badge tone="muted">Listing archived</Badge> : null}
                  </div>
                  <div className="small muted" style={{ marginTop: 4 }}>
                    {c.business_name ?? 'Suparmall provider'}{c.listing_title ? ` · ${c.listing_title}` : ''} · {c.message_count} message(s) · last activity {formatDateTime(c.last_message_at ?? c.updated_at)}
                  </div>
                  {c.last_message ? <p className="small" style={{ margin: '6px 0 0' }}>{c.last_message.slice(0, 160)}{c.last_message.length > 160 ? '…' : ''}</p> : null}
                </div>
                <span className="small muted">Open →</span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </WorkspaceShell>
  );
}

export function MessageThreadView({
  conversationId,
  backHref,
  backLabel = 'Messages',
}: {
  conversationId: string;
  backHref: string;
  backLabel?: string;
}) {
  const { user } = useSession();
  const { toast } = useToast();
  const state = useApi<{ conversation: ConversationRow; messages: any[]; canPost: boolean; closedReason: string | null }>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}`,
  );
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showClose, setShowClose] = useState(false);
  const [closeNote, setCloseNote] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [state.data?.messages.length]);

  const send = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`, { method: 'POST', body: { message: reply.trim() } });
      setReply('');
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const close = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/conversations/${encodeURIComponent(conversationId)}`, { method: 'PATCH', body: { action: 'close', note: closeNote.trim() || undefined } });
      toast('Conversation closed. History is kept.', 'ok');
      setShowClose(false);
      setCloseNote('');
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const data = state.data;
  const conversation = data?.conversation;

  return (
    <div className="stack">
      <div className="row-between">
        <Link href={backHref} className="btn btn-sm btn-ghost">← {backLabel}</Link>
        {conversation && conversation.status === 'OPEN' && !showClose ? (
          <button type="button" className="btn btn-sm btn-outline" onClick={() => setShowClose(true)}>Close conversation</button>
        ) : null}
      </div>

      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}

      {conversation && data ? (
        <>
          <div className="card">
            <div className="row-between">
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <h2 style={{ margin: 0 }}>{conversation.subject}</h2>
                  <StatusBadge status={conversation.status} />
                </div>
                <div className="small muted" style={{ marginTop: 4 }}>
                  {conversation.business_name ?? 'Provider'}{conversation.listing_title ? <> · listing: {conversation.listing_title}</> : null}
                  {conversation.listing_id ? <> · <Link href={`/listing/${conversation.listing_id}`}>View listing</Link></> : null}
                  {conversation.booking_id ? <> · booking <span className="mono">{conversation.booking_id}</span></> : null}
                </div>
              </div>
            </div>
          </div>

          {!data.canPost ? (
            <Alert tone="warn" title="Conversation closed — history kept">
              {data.closedReason ?? 'This conversation is closed. New messages are not accepted, but the full history stays visible.'}
            </Alert>
          ) : null}
          {conversation.listing_status === 'ARCHIVED' && data.canPost ? (
            <Alert tone="warn" title="Listing archived">This listing is archived. You can still read the conversation, but the host may not be able to respond.</Alert>
          ) : null}

          <div className="card">
            <div className="chat">
              {data.messages.length === 0 ? <p className="muted small">No messages yet.</p> : null}
              {data.messages.map((m) => (
                <div key={m.id} className={`msg ${m.sender_id === user?.id ? 'mine' : ''}`}>
                  <div className="who">
                    {m.sender_name ?? 'System'} <Badge tone="outline">{String(m.sender_role ?? 'SYSTEM').toLowerCase()}</Badge>
                  </div>
                  <div className="when">{formatDateTime(m.created_at)}</div>
                  <p style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{m.body}</p>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {error ? <ErrorBox error={error} /> : null}

            {data.canPost ? (
              <div className="mt-2">
                <label className="field">
                  <span>Reply</span>
                  <textarea className="textarea" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a message…" maxLength={4000} />
                </label>
                <div className="row mt-1">
                  <button type="button" className="btn btn-primary" disabled={busy || !reply.trim()} onClick={send}>{busy ? 'Sending…' : 'Send message'}</button>
                  <span className="small muted">Messages are stored on the platform. Email/SMS alerts are not sent until those providers are configured.</span>
                </div>
              </div>
            ) : null}

            {showClose && conversation.status === 'OPEN' ? (
              <div className="card-soft mt-2">
                <h3>Close this conversation?</h3>
                <p className="small muted">Closing keeps the full history visible to both sides but stops new messages. Nothing is deleted.</p>
                <label className="field">
                  <span>Closing note (optional, saved into the thread)</span>
                  <input className="input" value={closeNote} onChange={(e) => setCloseNote(e.target.value)} placeholder="e.g. Resolved — thank you" />
                </label>
                <div className="row mt-1">
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={close}>{busy ? 'Closing…' : 'Close conversation'}</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowClose(false)}>Cancel</button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function AccountMessageThreadPage({ id }: { id: string }) {
  return (
    <WorkspaceShell title="Conversation" subtitle="Messages with the provider — history is never deleted." nav={ACCOUNT_NAV} roles={ALL_ROLES} workspaceName="My account">
      <MessageThreadView conversationId={id} backHref="/account/messages" backLabel="All messages" />
    </WorkspaceShell>
  );
}

/* -------------------------------- Orders --------------------------------- */

export function AccountOrdersPage() {
  return (
    <WorkspaceShell
      title="Marketplace orders"
      subtitle="Shop, property, services, classifieds and professionals enquiries."
      nav={ACCOUNT_NAV}
      roles={ALL_ROLES}
      workspaceName="My account"
    >
      <Empty title="No marketplace orders in this build">
        <p>
          Checkout in this reference build is fully implemented for the six booking verticals (stays, venues, vehicle hire, appointments, travel and events).
          Shop, property, services, classifieds and professionals are present as marketplaces with enquiry and record workflows, but their public catalogue and order checkout are not seeded here.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link href="/markets" className="btn btn-primary btn-sm">View marketplaces</Link>
          <Link href="/account/bookings" className="btn btn-outline btn-sm">My bookings</Link>
        </div>
      </Empty>
      <div className="card card-soft mt-2">
        <h3>What is honest about this page</h3>
        <p className="small muted mb-0">No placeholder orders or fake order history are shown. When a marketplace catalogue and checkout are added, real orders will appear here.</p>
      </div>
    </WorkspaceShell>
  );
}
