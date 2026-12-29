'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import {
  BOOKING_STATUS_LABELS,
  BOOKING_VERTICALS,
  formatDate,
  formatDateTime,
  formatMoney,
} from '@/lib/constants';
import type { ApiListResponse, Booking, Listing, ProviderOverview } from '@/lib/types';
import { bookingWhen, verticalLabel, humaniseKey } from '@/lib/ui-format';
import { useApi, useDebounced } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { WorkspaceShell } from '@/components/workspace-shell';
import { PROVIDER_NAV, PROVIDER_WORKSPACE_ROLES } from '@/components/nav';
import { ListingCard } from '@/components/listing-card';
import { BookingDetail } from '@/components/booking-detail';
import { MessageThreadView } from '@/components/pages/account-pages';
import { CheckInHistoryTable, CheckInPanel } from '@/components/pages/checkin-panel';
import {
  Alert,
  Badge,
  Empty,
  ErrorBox,
  Loading,
  Notice,
  Pagination,
  Stat,
  StatusBadge,
} from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function ProviderShell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <WorkspaceShell title={title} subtitle={subtitle} nav={PROVIDER_NAV} roles={PROVIDER_WORKSPACE_ROLES} workspaceName="Provider workspace" actions={actions}>
      {children}
    </WorkspaceShell>
  );
}

export interface BookingListResponse {
  data: Booking[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  summary: { total: number; totalValue: number; totalPaid: number; outstanding: number; byStatus: Array<{ status: string; count: number; total: number }> };
  scope: string;
}

interface ProviderOverviewData extends ProviderOverview {
  businessIds: string[];
  businesses: Array<{ id: string; name: string; kyc_status: string }>;
}

const KYC_TONE: Record<string, 'ok' | 'warn' | 'danger' | 'muted'> = {
  VERIFIED: 'ok',
  APPROVED: 'ok',
  PENDING: 'warn',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
};

/* ------------------------------- Overview -------------------------------- */

export function ProviderOverviewPage() {
  const state = useApi<ProviderOverviewData>('/api/v1/provider/overview');
  const data = state.data;

  return (
    <ProviderShell
      title="Provider workspace"
      subtitle="Your listings, bookings, inventory and payouts across every business you manage."
      actions={<><Link href="/provider/listings/new" className="btn btn-primary btn-sm">New listing</Link><Link href="/provider/bookings" className="btn btn-outline btn-sm">Bookings</Link></>}
    >
      {state.loading && !data ? <Loading label="Loading provider dashboard…" /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          {data.businesses.length === 0 ? (
            <Alert tone="warn" title="No business profile linked yet">
              Your account is not linked to a business, so listings and bookings cannot be created. Register a business profile to get started.
              <div className="row mt-1"><Link href="/provider/businesses" className="btn btn-sm btn-primary">Register a business</Link></div>
            </Alert>
          ) : (
            <div className="row" style={{ flexWrap: 'wrap', marginBottom: 14 }}>
              {data.businesses.map((b) => (
                <span key={b.id} className="row" style={{ gap: 6 }}>
                  <strong className="small">{b.name}</strong>
                  <Badge tone={KYC_TONE[b.kyc_status] ?? 'muted'}>KYC {String(b.kyc_status).toLowerCase()}</Badge>
                </span>
              ))}
            </div>
          )}

          <div className="stat-grid">
            <Stat label="Live listings" value={`${data.listings.live} / ${data.listings.total}`} sub={`${data.listings.pending} pending review · ${data.listings.draft} draft · ${data.listings.changesRequested} changes requested`} />
            <Stat label="Pending approvals" value={data.pendingApprovals} sub="Requests and enquiries waiting for your decision" />
            <Stat label="Today's bookings" value={data.todayBookings} sub={`${data.upcomingBookings} upcoming / active`} />
            <Stat label="Available inventory" value={data.availableInventory} sub="Bookable units, spaces, vehicles, services, departures, sessions" />
            <Stat label="Payments received" value={formatMoney(data.paymentsReceived, data.currency)} sub="Verified provider receipts only" />
            <Stat label="Outstanding balance" value={formatMoney(data.outstandingBalance, data.currency)} sub="Balances due on active bookings" />
            <Stat label="Open refund requests" value={data.refundRequests} sub="Awaiting finance review or provider confirmation" />
            <Stat label="Payout status" value={data.payoutStatus} sub="Manual off-platform settlement batches" />
          </div>

          <div className="split mt-3" style={{ alignItems: 'start' }}>
            <div className="stack">
              <div className="card">
                <div className="card-head">
                  <h3>Inventory summary</h3>
                  <Link href="/provider/inventory" className="btn btn-sm btn-outline">Manage inventory</Link>
                </div>
                <p className="mb-0">{data.occupancyNote}</p>
                <p className="note mb-0 mt-1">Occupancy is calculated per resource from the inventory allocation ledger; there is no wall-clock occupancy estimate.</p>
              </div>
              <div className="card">
                <div className="card-head">
                  <h3>Quick actions</h3>
                </div>
                <div className="row">
                  <Link href="/provider/listings" className="btn btn-outline btn-sm">My listings</Link>
                  <Link href="/provider/bookings" className="btn btn-outline btn-sm">Bookings</Link>
                  <Link href="/provider/bookings/calendar" className="btn btn-outline btn-sm">Calendar</Link>
                  <Link href="/provider/checkin" className="btn btn-outline btn-sm">Check-in &amp; scan</Link>
                  <Link href="/provider/messages" className="btn btn-outline btn-sm">Messages</Link>
                  <Link href="/provider/customers" className="btn btn-outline btn-sm">Customers</Link>
                  <Link href="/provider/payouts" className="btn btn-outline btn-sm">Payouts</Link>
                  <Link href="/provider/staff" className="btn btn-outline btn-sm">Staff &amp; team</Link>
                </div>
              </div>
            </div>
            <div className="stack">
              <div className="card card-soft">
                <h3>What needs attention</h3>
                {data.pendingApprovals === 0 && data.refundRequests === 0 && data.listings.pending === 0 && data.listings.changesRequested === 0 ? (
                  <p className="muted mb-0">Nothing is waiting on you right now.</p>
                ) : (
                  <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                    {data.pendingApprovals > 0 ? <li><strong>{data.pendingApprovals}</strong> booking request(s) awaiting approval — <Link href="/provider/bookings?status=PENDING_HOST">review them</Link>.</li> : null}
                    {data.listings.pending > 0 ? <li><strong>{data.listings.pending}</strong> listing(s) pending marketplace review.</li> : null}
                    {data.listings.changesRequested > 0 ? <li><strong>{data.listings.changesRequested}</strong> listing(s) have changes requested — <Link href="/provider/listings?status=CHANGES_REQUESTED">fix and resubmit</Link>.</li> : null}
                    {data.refundRequests > 0 ? <li><strong>{data.refundRequests}</strong> refund request(s) open on your bookings.</li> : null}
                  </ul>
                )}
              </div>
              <div className="card card-soft">
                <h3>Enquiries &amp; pay-later</h3>
                <p className="small muted mb-0">{data.enquiries} booking(s) taken on enquiry or pay-later terms. These never charge online; approve them to confirm and show the balance as an invoice.</p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </ProviderShell>
  );
}

/* ------------------------------ Businesses -------------------------------- */

interface BusinessRow {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  description: string;
  phone: string | null;
  email: string | null;
  kyc_status: string;
  created_at: string;
  listings_count: number;
  team_count: number;
}

export function ProviderBusinessesPage() {
  const { user } = useSession();
  const { toast } = useToast();
  const state = useApi<{ data: BusinessRow[] }>('/api/v1/provider/businesses');
  const canManage = ['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '');
  const [form, setForm] = useState({ name: '', description: '', phone: '', email: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', phone: '', email: '' });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) { setError('Enter the business name.'); return; }
    setBusy('create');
    try {
      await apiFetch('/api/v1/provider/businesses', { method: 'POST', body: form });
      toast('Business profile registered — it starts with PENDING KYC.', 'ok');
      setForm({ name: '', description: '', phone: '', email: '' });
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const startEdit = (b: BusinessRow) => {
    setEditId(b.id);
    setEditForm({ name: b.name, description: b.description ?? '', phone: b.phone ?? '', email: b.email ?? '' });
    setError(null);
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editId) return;
    setBusy(`edit-${editId}`);
    setError(null);
    try {
      await apiFetch('/api/v1/provider/businesses', { method: 'PATCH', body: { id: editId, ...editForm } });
      toast('Business details updated.', 'ok');
      setEditId(null);
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const rows = state.data?.data ?? [];

  return (
    <ProviderShell title="Businesses" subtitle="Business profiles linked to your account, their KYC status, listings and team.">
      <Alert tone="info" title="Business verification (KYC)">
        New businesses start in <strong>PENDING</strong> KYC. The compliance team reviews registration details before a business can receive payouts. KYC status is managed by the platform and cannot be changed here.
      </Alert>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No businesses yet">
          <p>{canManage ? 'Register your first business profile using the form below.' : 'Ask a business owner to add you to their team.'}</p>
        </Empty>
      ) : null}

      {rows.length > 0 ? (
        <div className="grid grid-2">
          {rows.map((b) => (
            <div className="card" key={b.id}>
              {editId === b.id ? (
                <form onSubmit={saveEdit}>
                  <h3 style={{ marginTop: 0 }}>Edit {b.name}</h3>
                  <div className="form-grid">
                    <label className="field"><span>Business name</span><input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></label>
                    <label className="field"><span>Phone</span><input className="input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></label>
                    <label className="field"><span>Email</span><input className="input" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></label>
                    <label className="field span-2"><span>Description</span><textarea className="textarea" rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></label>
                  </div>
                  <div className="row mt-1">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy !== null}>{busy === `edit-${editId}` ? 'Saving…' : 'Save changes'}</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditId(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ margin: '0 0 4px' }}>{b.name}</h3>
                      <div className="small muted">/{b.slug} · added {formatDate(b.created_at)}</div>
                    </div>
                    <Badge tone={KYC_TONE[b.kyc_status] ?? 'muted'}>KYC {String(b.kyc_status).replace(/_/g, ' ').toLowerCase()}</Badge>
                  </div>
                  {b.description ? <p className="small" style={{ marginTop: 8 }}>{b.description}</p> : null}
                  <dl className="kv mt-1">
                    <dt>Listings</dt><dd>{b.listings_count} · <Link href={`/provider/listings?businessId=${b.id}`}>view listings</Link></dd>
                    <dt>Team members</dt><dd>{b.team_count}</dd>
                    <dt>Phone</dt><dd>{b.phone || '—'}</dd>
                    <dt>Email</dt><dd>{b.email || '—'}</dd>
                    <dt>Business id</dt><dd className="mono small">{b.id}</dd>
                  </dl>
                  {canManage ? (
                    <div className="row mt-1">
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => startEdit(b)}>Edit details</button>
                      <Link href={`/provider/listings/new?businessId=${b.id}`} className="btn btn-sm btn-ghost">New listing</Link>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {canManage ? (
        <div className="card mt-3">
          <h3>Register a new business</h3>
          <p className="note">New businesses begin with <strong>PENDING</strong> KYC. You become the business owner and can add team members straight away.</p>
          <form onSubmit={create} className="form-grid">
            <label className="field"><span>Business name *</span><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rift Valley Tours Ltd" /></label>
            <label className="field"><span>Phone</span><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="field"><span>Email</span><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="field span-2"><span>Description</span><textarea className="textarea" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What the business offers" /></label>
          </form>
          {error ? <ErrorBox error={error} /> : null}
          <div className="row mt-1">
            <button type="button" className="btn btn-primary" disabled={busy === 'create'} onClick={create as any}>{busy === 'create' ? 'Registering…' : 'Register business'}</button>
          </div>
        </div>
      ) : (
        <Notice>Only business owners and platform administrators can add or edit business profiles.</Notice>
      )}
    </ProviderShell>
  );
}

/* ------------------------------- Listings --------------------------------- */

export function ProviderListingsPage({ initialStatus = '', initialBusinessId = '' }: { initialStatus?: string; initialBusinessId?: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [businessId, setBusinessId] = useState(initialBusinessId);
  const [vertical, setVertical] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  const businesses = useApi<{ data: BusinessRow[] }>('/api/v1/provider/businesses');

  useEffect(() => { setPage(1); }, [status, businessId, vertical, debouncedQ]);

  const query = new URLSearchParams({ scope: 'provider', page: String(page), pageSize: '12', sort: 'newest' });
  if (status) query.set('statuses', status);
  if (vertical) query.set('vertical', vertical);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  if (businessId) query.set('businessId', businessId);
  const state = useApi<{ data: Listing[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(`/api/v1/listings?${query.toString()}`);

  return (
    <ProviderShell
      title="Listings"
      subtitle="Everything you have drafted, submitted, published or archived. Listings are never deleted — archive instead."
      actions={<Link href="/provider/listings/new" className="btn btn-primary btn-sm">New listing</Link>}
    >
      <div className="card">
        <div className="form-grid form-grid-4">
          <label className="field">
            <span>Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_REVIEW">Pending review</option>
              <option value="CHANGES_REQUESTED">Changes requested</option>
              <option value="APPROVED">Approved (not published)</option>
              <option value="LIVE">Live</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className="field">
            <span>Marketplace</span>
            <select className="select" value={vertical} onChange={(e) => setVertical(e.target.value)}>
              <option value="">All marketplaces</option>
              {BOOKING_VERTICALS.map((v) => <option key={v.vertical} value={v.vertical}>{v.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Business</span>
            <select className="select" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
              <option value="">All businesses</option>
              {(businesses.data?.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Search</span>
            <input className="input" placeholder="Title, destination, category" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && state.data.data.length === 0 ? (
        <Empty title="No listings match these filters">
          <p>Change the filters, or create a new listing for one of your businesses.</p>
          <Link href="/provider/listings/new" className="btn btn-primary btn-sm">Create a listing</Link>
        </Empty>
      ) : null}
      {state.data && state.data.data.length > 0 ? (
        <>
          <div className="grid grid-3">
            {state.data.data.map((l) => (
              <div key={l.id} className="stack-sm">
                <ListingCard listing={l} showStatus href={`/provider/listings/${l.id}/edit`} />
                <div className="row">
                  <Link href={`/provider/listings/${l.id}/edit`} className="btn btn-sm btn-outline">Edit &amp; inventory</Link>
                  <Link href={`/listing/${l.id}`} className="btn btn-sm btn-ghost">Preview</Link>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
        </>
      ) : null}
    </ProviderShell>
  );
}

/* ------------------------------- Bookings --------------------------------- */

export function ProviderBookingsPage({ initialStatus = '' }: { initialStatus?: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [vertical, setVertical] = useState('');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [status, vertical, debouncedQ]);

  const query = new URLSearchParams({ scope: 'provider', page: String(page), pageSize: '12' });
  if (status) query.set('status', status);
  if (vertical) query.set('vertical', vertical);
  if (debouncedQ.trim()) query.set('q', debouncedQ.trim());
  const state = useApi<BookingListResponse>(`/api/v1/bookings?${query.toString()}`);

  return (
    <ProviderShell title="Bookings" subtitle="Every booking across your businesses with verified payment totals and honest status.">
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
            <input className="input" placeholder="Reference, guest, listing" value={q} onChange={(e) => setQ(e.target.value)} />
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
          {state.data.summary.byStatus.length > 0 ? (
            <div className="pill-list" style={{ marginBottom: 12 }}>
              {state.data.summary.byStatus.map((s) => (
                <span key={s.status} className="tag">{BOOKING_STATUS_LABELS[s.status as keyof typeof BOOKING_STATUS_LABELS] ?? s.status}: {s.count}</span>
              ))}
            </div>
          ) : null}
          {state.data.data.length === 0 ? (
            <Empty title="No bookings match these filters">
              <p>New bookings and enquiries appear here as soon as customers book one of your listings.</p>
            </Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Reference</th><th>Guest</th><th>What</th><th>When</th><th className="num">Total</th><th className="num">Paid</th><th>Status</th><th>Payment</th><th></th></tr>
                  </thead>
                  <tbody>
                    {state.data.data.map((b) => (
                      <tr key={b.id}>
                        <td className="mono small">{b.reference}<div className="small muted">{formatDateTime(b.created_at)}</div></td>
                        <td><strong>{b.customer_name}</strong><div className="small muted">{b.customer_phone}</div></td>
                        <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}</div></td>
                        <td className="small">{bookingWhen(b)}</td>
                        <td className="num">{b.total > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                        <td className="num">{formatMoney(b.amount_paid, b.currency)}</td>
                        <td><StatusBadge status={b.status} kind="booking" /></td>
                        <td><StatusBadge status={b.payment_status} kind="payment" /></td>
                        <td className="right actions-cell">
                          {b.status === 'PENDING_HOST' ? <Link href={`/provider/bookings/${b.reference}`} className="btn btn-sm btn-primary">Review</Link> : null}
                          <Link href={`/provider/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link>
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
    </ProviderShell>
  );
}

export function ProviderBookingDetailPage({ reference }: { reference: string }) {
  return (
    <ProviderShell title={`Booking ${reference}`} subtitle="Guest details, payment state, voucher/tickets and the actions you can take.">
      <BookingDetail bookingId={reference} variant="provider" />
    </ProviderShell>
  );
}

/* ------------------------------- Calendar --------------------------------- */

export function ProviderCalendarPage() {
  const [from, setFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ scope: 'provider', page: String(page), pageSize: '50' });
  if (from) query.set('from', from);
  const state = useApi<BookingListResponse>(`/api/v1/bookings?${query.toString()}`);

  const rows = (state.data?.data ?? []).filter((b) => !['CANCELLED', 'DECLINED', 'EXPIRED'].includes(b.status));
  const groups = new Map<string, Booking[]>();
  for (const b of rows) {
    const sel = (b.selection ?? {}) as Record<string, any>;
    const date = sel.checkIn || sel.date || (sel.pickupAt ? String(sel.pickupAt).slice(0, 10) : '') || (sel.startAt ? String(sel.startAt).slice(0, 10) : '') || sel.departureDate || (b.pricing?.lines?.find((l) => /session|date|depart/i.test(l.label))?.detail ?? '') || 'Unscheduled';
    const key = String(date || 'Unscheduled');
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  const sortedKeys = Array.from(groups.keys()).sort();

  return (
    <ProviderShell title="Booking calendar" subtitle="Upcoming and active bookings grouped by service date. Use the date filter to look forward.">
      <div className="card">
        <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <label className="field" style={{ maxWidth: 220 }}>
            <span>Show bookings from</span>
            <input type="date" className="input" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          </label>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => { setFrom(new Date().toISOString().slice(0, 10)); setPage(1); }}>Today</button>
          <Link href="/provider/bookings" className="btn btn-ghost btn-sm">List view</Link>
        </div>
        <p className="note mb-0 mt-1">Calendar shows the service date where the booking selection has a simple date, otherwise it is listed under <strong>Unscheduled</strong> with its selection details. It is not a drag-and-drop scheduler.</p>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No active bookings in this range">
          <p>Bookings created from this date onward, and bookings awaiting payment or approval, appear here. Cancelled, declined and expired bookings are hidden.</p>
        </Empty>
      ) : null}
      {sortedKeys.map((key) => (
        <div className="card" key={key}>
          <h3>{key === 'Unscheduled' ? 'Unscheduled / selections without a single date' : formatDate(key)}</h3>
          <div className="table-wrap">
            <table className="table table-compact">
              <thead><tr><th>Reference</th><th>Guest</th><th>What</th><th>Selection</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {(groups.get(key) ?? []).map((b) => (
                  <tr key={b.id}>
                    <td className="mono small">{b.reference}</td>
                    <td>{b.customer_name}</td>
                    <td><strong>{b.listing_title}</strong><div className="small muted">{verticalLabel(b.vertical)}</div></td>
                    <td className="small">{bookingWhen(b)}</td>
                    <td><StatusBadge status={b.status} kind="booking" /></td>
                    <td className="right"><Link href={`/provider/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {state.data ? <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} /> : null}
    </ProviderShell>
  );
}

/* --------------------------- Check-in & scanner --------------------------- */

export function ProviderCheckinPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <ProviderShell title="Check-in & QR scan" subtitle="Verify booking vouchers and event tickets. Every attempt is recorded; duplicates are blocked.">
      <div className="split" style={{ alignItems: 'start' }}>
        <div className="stack">
          <CheckInPanel onCheckedIn={() => setRefreshKey((k) => k + 1)} />
          <div className="card card-soft">
            <h3>How scanning works</h3>
            <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
              <li>Each voucher or ticket carries a signed QR token. The server verifies the signature and checks that the booking is confirmed before admitting anyone.</li>
              <li>A ticket is admitted once. Scanning it again returns <strong>409 — already checked in</strong> and logs the duplicate attempt.</li>
              <li>You can also check a guest in manually from the booking page if their device cannot show the QR code. Manual check-in is recorded separately.</li>
              <li>Check-in history is shared with platform administrators for audit.</li>
            </ul>
          </div>
        </div>
        <CheckInHistoryTable refreshKey={refreshKey} />
      </div>
    </ProviderShell>
  );
}

/* ------------------------------- Customers -------------------------------- */

interface ProviderCustomerRow {
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  bookings_count: number;
  total_value: number;
  total_paid: number;
  last_booking_at: string;
  verticals: string | null;
}

export function ProviderCustomersPage() {
  const state = useApi<{ data: ProviderCustomerRow[] }>('/api/v1/provider/customers');
  const rows = state.data?.data ?? [];
  return (
    <ProviderShell title="Customers" subtitle="People who have booked with your businesses, aggregated from real booking records.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No customers yet">
          <p>When someone books one of your listings they are listed here so you can recognise returning guests.</p>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Customer</th><th>Contact</th><th>Marketplaces</th><th className="num">Bookings</th><th className="num">Total value</th><th className="num">Verified paid</th><th>Last booking</th></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.customer_email.toLowerCase()}>
                    <td><strong>{c.customer_name}</strong></td>
                    <td className="small">{c.customer_email}<div className="muted">{c.customer_phone}</div></td>
                    <td className="small">{String(c.verticals ?? '').split(',').filter(Boolean).map((v) => verticalLabel(v)).join(', ') || '—'}</td>
                    <td className="num">{c.bookings_count}</td>
                    <td className="num">{formatMoney(c.total_value)}</td>
                    <td className="num">{formatMoney(c.total_paid)}</td>
                    <td className="small">{formatDateTime(c.last_booking_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </ProviderShell>
  );
}

/* -------------------------------- Messages -------------------------------- */

interface ConversationRow {
  id: string;
  subject: string;
  status: string;
  listing_id: string | null;
  listing_title: string | null;
  listing_status: string | null;
  business_name: string | null;
  message_count: number;
  last_message: string | null;
  last_message_at: string | null;
  updated_at: string;
  created_at: string;
}

export function ProviderMessagesPage() {
  const state = useApi<{ data: ConversationRow[] }>('/api/v1/conversations');
  const rows = state.data?.data ?? [];
  return (
    <ProviderShell title="Messages" subtitle="Guest conversations for your listings and bookings. History is kept even when a listing is archived.">
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No conversations yet">
          <p>When a customer messages you about a listing or booking the conversation appears here.</p>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="stack-sm">
          {rows.map((c) => (
            <Link key={c.id} href={`/provider/messages/${c.id}`} className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div className="row-between">
                <div>
                  <div className="row" style={{ gap: 8 }}>
                    <h3 style={{ margin: 0 }}>{c.subject}</h3>
                    <StatusBadge status={c.status} />
                    {c.listing_status === 'ARCHIVED' ? <Badge tone="muted">Listing archived</Badge> : null}
                  </div>
                  <div className="small muted" style={{ marginTop: 4 }}>
                    {c.business_name ?? 'Business'}{c.listing_title ? ` · ${c.listing_title}` : ''} · {c.message_count} message(s) · last activity {formatDateTime(c.last_message_at ?? c.updated_at)}
                  </div>
                  {c.last_message ? <p className="small" style={{ margin: '6px 0 0' }}>{c.last_message.slice(0, 160)}{c.last_message.length > 160 ? '…' : ''}</p> : null}
                </div>
                <span className="small muted">Open →</span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </ProviderShell>
  );
}

export function ProviderMessageThreadPage({ id }: { id: string }) {
  return (
    <ProviderShell title="Conversation" subtitle="Reply to the guest — history is never deleted.">
      <MessageThreadView conversationId={id} backHref="/provider/messages" backLabel="All conversations" />
    </ProviderShell>
  );
}

/* ------------------------------ Staff & team ------------------------------- */

interface StaffRow {
  id: string;
  business_id: string;
  business_name: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  user_role: string;
  role: string;
  permissions: string;
  created_at: string;
}

export function ProviderStaffPage() {
  const { user, refresh } = useSession();
  const { toast } = useToast();
  const state = useApi<{ data: StaffRow[]; businessRoles: Record<string, string> }>('/api/v1/provider/staff');
  const businesses = useApi<{ data: BusinessRow[] }>('/api/v1/provider/businesses');
  const canManage = ['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '');
  const [businessId, setBusinessId] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('RESERVATIONS');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bizList = businesses.data?.data ?? [];
  const roles = state.data?.businessRoles ?? {};
  const rows = state.data?.data ?? [];

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) { setError('Enter the email address of an existing Suparmall user.'); return; }
    setBusy('add');
    try {
      await apiFetch('/api/v1/provider/staff', { method: 'POST', body: { businessId: businessId || undefined, email: email.trim(), role } });
      toast('Team member added.', 'ok');
      setEmail('');
      state.reload();
      businesses.reload();
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (row: StaffRow) => {
    if (!window.confirm(`Remove ${row.name} (${row.email}) from ${row.business_name}?`)) return;
    setError(null);
    setBusy(row.id);
    try {
      await apiFetch(`/api/v1/provider/staff?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' });
      toast('Team member removed.', 'ok');
      state.reload();
      businesses.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <ProviderShell title="Staff & team" subtitle="People who can access your business workspace. Team members must already have a Suparmall account.">
      <Alert tone="info" title="How team roles work">
        Add an existing Suparmall user by email and choose their business role. A customer account is upgraded to provider staff on first assignment. Platform staff accounts cannot be added, and the business owner can never be removed from their own business. Every change is written to the audit trail.
      </Alert>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? <Empty title="No team members yet">{canManage ? 'Add your first team member below.' : 'Ask the business owner to add team members.'}</Empty> : null}

      {rows.length > 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Person</th><th>Business</th><th>Business role</th><th>Account role</th><th>Added</th><th></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong><div className="small muted">{r.email}{r.phone ? ` · ${r.phone}` : ''}</div></td>
                    <td>{r.business_name}</td>
                    <td><Badge tone={r.role === 'OWNER' ? 'brand' : 'outline'}>{roles[r.role] ?? r.role}</Badge></td>
                    <td className="small">{r.user_role.replace(/_/g, ' ').toLowerCase()}</td>
                    <td className="small">{formatDate(r.created_at)}</td>
                    <td className="right actions-cell">
                      {r.role === 'OWNER' ? (
                        <span className="small muted">Owner — cannot be removed</span>
                      ) : canManage ? (
                        <button type="button" className="btn btn-sm btn-ghost" disabled={busy === r.id} onClick={() => remove(r)}>
                          {busy === r.id ? 'Removing…' : 'Remove'}
                        </button>
                      ) : (
                        <span className="small muted">Owner only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {canManage ? (
        <div className="card mt-2">
          <h3>Add a team member</h3>
          <p className="note">They need an existing Suparmall account. If they do not have one, ask them to register first.</p>
          <form onSubmit={add} className="form-grid form-grid-3">
            <label className="field">
              <span>Business</span>
              <select className="select" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
                <option value="">— choose —</option>
                {bizList.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Email of existing user</span>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </label>
            <label className="field">
              <span>Business role</span>
              <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
                {Object.entries(roles).filter(([k]) => k !== 'OWNER').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </form>
          {error ? <ErrorBox error={error} /> : null}
          <div className="row mt-1">
            <button type="button" className="btn btn-primary" disabled={busy === 'add'} onClick={add as any}>{busy === 'add' ? 'Adding…' : 'Add team member'}</button>
          </div>
        </div>
      ) : (
        <Notice>Only a business owner or platform administrator can add or remove team members.</Notice>
      )}
    </ProviderShell>
  );
}
