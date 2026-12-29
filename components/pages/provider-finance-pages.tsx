'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BOOKING_VERTICALS, formatDate, formatDateTime, formatMoney } from '@/lib/constants';
import type { Listing, Payment, ProviderOverview, Vertical } from '@/lib/types';
import { verticalLabel } from '@/lib/ui-format';
import { useApi } from '@/components/hooks';
import { Alert, Badge, Empty, ErrorBox, Loading, Stat, StatusBadge } from '@/components/ui';
import { ListingCard } from '@/components/listing-card';
import { ProviderShell } from '@/components/pages/provider-pages';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ------------------------------ payments table ------------------------------ */

export interface PaymentListRow extends Payment {
  booking_reference?: string | null;
  customer_name?: string | null;
  listing_title?: string | null;
  business_id?: string | null;
  booking_status?: string | null;
  received_amount?: number | null;
  test_mode?: boolean;
}

const METHOD_LABELS: Record<string, string> = {
  MOBILE_MONEY: 'M-Pesa (mobile money)',
  CARD: 'Card',
  TEST_SIMULATOR: 'Test simulator',
};

export function methodLabel(method: string | null | undefined): string {
  if (!method) return '—';
  return METHOD_LABELS[method] ?? method.replace(/_/g, ' ').toLowerCase();
}

/**
 * Shared payment rows table used by provider finance pages. Shows the honest
 * payment status, whether a row came from the test simulator, and links to the
 * booking rather than to any provider checkout page.
 */
export function PaymentsTable({ rows, bookingBase = '/provider/bookings', showCustomer = true }: { rows: PaymentListRow[]; bookingBase?: string; showCustomer?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="table table-compact">
        <thead>
          <tr>
            <th>Initiated</th>
            <th>Payment ref</th>
            <th>Booking</th>
            <th>What</th>
            {showCustomer ? <th>Customer</th> : null}
            <th>Method</th>
            <th className="num">Amount</th>
            <th className="num">Received</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td className="small nowrap">{formatDateTime(p.created_at)}</td>
              <td className="mono small">{p.reference}</td>
              <td className="mono small">
                {p.booking_reference ? <Link href={`${bookingBase}/${p.booking_reference}`}>{p.booking_reference}</Link> : '—'}
                {p.booking_status ? <div className="small muted">{String(p.booking_status).replace(/_/g, ' ').toLowerCase()}</div> : null}
              </td>
              <td className="small">{p.listing_title ?? '—'}</td>
              {showCustomer ? <td className="small">{p.customer_name ?? '—'}</td> : null}
              <td className="small">
                {methodLabel(p.method)}
                <div className="small muted">{p.provider}</div>
                {p.test_mode || p.method === 'TEST_SIMULATOR' || p.provider === 'simulator' ? <Badge tone="warn">Test simulator</Badge> : null}
              </td>
              <td className="num">{formatMoney(p.amount, p.currency)}</td>
              <td className="num">{p.received_amount !== null && p.received_amount !== undefined ? formatMoney(p.received_amount, p.currency) : '—'}</td>
              <td>
                <StatusBadge status={p.status} kind="payment" />
                {p.failure_reason ? <div className="small muted">{p.failure_reason}</div> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* --------------------------------- ledger ---------------------------------- */

interface LedgerRow {
  account: string;
  currency: string;
  direction: string;
  total: number;
}

function ledgerNet(rows: LedgerRow[]): Record<string, Record<string, number>> {
  // Debits to a payable/revenue account increase what is owed/earned; credits reduce it (refunds, reversals).
  const out: Record<string, Record<string, number>> = {};
  for (const r of rows) {
    const sign = r.direction === 'DEBIT' ? 1 : -1;
    out[r.account] = out[r.account] ?? {};
    out[r.account][r.currency] = (out[r.account][r.currency] ?? 0) + sign * Number(r.total ?? 0);
  }
  return out;
}

export function LedgerSummary({ ledger }: { ledger: LedgerRow[] }) {
  const net = ledgerNet(ledger);
  const currencies = Array.from(new Set(ledger.map((l) => l.currency)));
  if (ledger.length === 0) {
    return <p className="muted mb-0">No verified payments have been posted to the ledger for your businesses yet.</p>;
  }
  return (
    <div className="table-wrap">
      <table className="table table-compact">
        <thead>
          <tr><th>Account</th><th>Currency</th><th className="num">Net balance</th><th>Meaning</th></tr>
        </thead>
        <tbody>
          {currencies.flatMap((cur) => {
            const rows: Array<[string, string]> = [
              ['PROVIDER_PAYABLE', 'Owed to your business from verified payments (less refunds and reversals)'],
              ['PLATFORM_REVENUE', 'Platform commission retained from verified payments (less refunds and reversals)'],
            ];
            return rows.map(([account, meaning]) => (
              <tr key={`${account}-${cur}`}>
                <td className="mono small">{account}</td>
                <td>{cur}</td>
                <td className="num">{formatMoney(net[account]?.[cur] ?? 0, cur)}</td>
                <td className="small muted">{meaning}</td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}

/* --------------------------------- payouts --------------------------------- */

interface PayoutRow {
  id: string;
  business_id: string;
  amount: number;
  currency: string;
  status: string;
  period_start: string | null;
  period_end: string | null;
  reference: string | null;
  created_at: string;
  paid_at: string | null;
}

interface PayoutsResponse {
  payouts: PayoutRow[];
  ledger: LedgerRow[];
  note: string;
}

export function ProviderPayoutsPage({ wallet = false }: { wallet?: boolean }) {
  const state = useApi<PayoutsResponse>('/api/v1/provider/payouts');
  const data = state.data;
  const payouts = data?.payouts ?? [];
  const net = ledgerNet(data?.ledger ?? []);
  const payableCur = Object.keys(net.PROVIDER_PAYABLE ?? {});
  const paidTotal = payouts.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0);
  const openTotal = payouts.filter((p) => ['PENDING', 'PROCESSING'].includes(p.status)).reduce((s, p) => s + Number(p.amount), 0);

  const title = wallet ? 'Wallet & payouts' : 'Payouts';
  return (
    <ProviderShell
      title={title}
      subtitle={wallet ? 'What you have earned from verified payments, and the manual payout batches recorded against your businesses.' : 'Manual payout batches recorded by the finance team against your businesses.'}
      actions={<Link href="/provider/commissions" className="btn btn-sm btn-outline">Fees &amp; commissions</Link>}
    >
      <Alert tone="info" title="How payouts work">
        {data?.note ?? 'Payouts are recorded as batches and settled off-platform by the finance team. Ledger entries show verified payments only.'}{' '}
        There is no automated bank or mobile-money disbursement in this build: a payout marked <strong>PAID</strong> means the finance team recorded the off-platform transfer with a reference — not that money was sent by this system. Balances are only posted from <strong>verified</strong> payments; test-simulator payments are labelled as such and are not real money.
      </Alert>

      {state.loading && !data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          <div className="stat-grid">
            {payableCur.length === 0 ? (
              <Stat label="Provider payable (ledger)" value={formatMoney(0)} sub="No verified payments posted yet" />
            ) : (
              payableCur.map((cur) => (
                <Stat key={cur} label="Provider payable (ledger)" value={formatMoney(net.PROVIDER_PAYABLE?.[cur] ?? 0, cur)} sub="Net of refunds and reversals" />
              ))
            )}
            <Stat label="Payouts marked paid" value={formatMoney(paidTotal)} sub={`${payouts.filter((p) => p.status === 'PAID').length} batch(es) recorded as settled off-platform`} />
            <Stat label="Payouts in progress" value={formatMoney(openTotal)} sub={`${payouts.filter((p) => ['PENDING', 'PROCESSING'].includes(p.status)).length} batch(es) pending or processing`} />
          </div>

          <div className="card">
            <div className="card-head"><h3 style={{ margin: 0 }}>Your payout batches</h3></div>
            {payouts.length === 0 ? (
              <Empty title="No payout batches yet">
                <p>When the finance team records a payout for your business it appears here with its period, reference and status.</p>
              </Empty>
            ) : (
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead>
                    <tr><th>Recorded</th><th>Reference</th><th className="num">Amount</th><th>Period</th><th>Status</th><th>Paid at</th></tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="small nowrap">{formatDate(p.created_at)}</td>
                        <td className="mono small">{p.reference || '—'}</td>
                        <td className="num">{formatMoney(p.amount, p.currency)}</td>
                        <td className="small">{p.period_start || p.period_end ? `${p.period_start ? formatDate(p.period_start) : '…'} → ${p.period_end ? formatDate(p.period_end) : '…'}` : '—'}</td>
                        <td><StatusBadge status={p.status} kind="payout" /></td>
                        <td className="small">{p.paid_at ? formatDateTime(p.paid_at) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Ledger balances for your businesses</h3>
            <p className="note">These come from double-entry ledger postings created only when a payment is verified (or a refund/reversal is processed).</p>
            <LedgerSummary ledger={data.ledger} />
          </div>
        </>
      ) : null}
    </ProviderShell>
  );
}

/* ------------------------- commissions & transactions ---------------------- */

export function ProviderCommissionsPage() {
  const payouts = useApi<PayoutsResponse>('/api/v1/provider/payouts');
  const payments = useApi<{ data: PaymentListRow[]; summary: { count: number; received: number }; scope: string }>('/api/v1/payments?scope=provider');
  const net = ledgerNet(payouts.data?.ledger ?? []);
  const curList = Array.from(new Set([...Object.keys(net.PROVIDER_PAYABLE ?? {}), ...Object.keys(net.PLATFORM_REVENUE ?? {})]));

  return (
    <ProviderShell
      title="Fees & commissions"
      subtitle="Platform commission retained and amount payable to your businesses, derived from the ledger."
      actions={<Link href="/provider/transactions" className="btn btn-sm btn-outline">All transactions</Link>}
    >
      <Alert tone="info" title="How fees are calculated">
        When a payment is verified, the ledger credits gateway clearing and debits provider payable, platform revenue (8% platform commission) and — when the booking was made through an agent — agent payable (5% agent commission). Refunds reverse the corresponding amounts. Only verified payments are posted; pending, failed or test-unverified payments are not income.
      </Alert>

      {payouts.loading && !payouts.data ? <Loading /> : null}
      {payouts.error ? <ErrorBox error={payouts.error} onRetry={payouts.reload} /> : null}
      {payouts.data ? (
        <>
          <div className="stat-grid">
            {curList.length === 0 ? (
              <>
                <Stat label="Platform commission" value={formatMoney(0)} sub="No verified payments yet" />
                <Stat label="Payable to you" value={formatMoney(0)} sub="No verified payments yet" />
              </>
            ) : (
              curList.flatMap((cur) => [
                <Stat key={`fee-${cur}`} label="Platform commission (net)" value={formatMoney(net.PLATFORM_REVENUE?.[cur] ?? 0, cur)} sub="Retained by Suparmall" />,
                <Stat key={`pay-${cur}`} label="Payable to your businesses (net)" value={formatMoney(net.PROVIDER_PAYABLE?.[cur] ?? 0, cur)} sub="Before subtracting recorded payouts" />,
              ])
            )}
            <Stat label="Verified receipts shown" value={formatMoney(payments.data?.summary.received ?? 0)} sub={`${payments.data?.summary.count ?? 0} payment record(s) on your bookings`} />
          </div>

          <div className="card">
            <h3>Ledger breakdown</h3>
            <LedgerSummary ledger={payouts.data.ledger} />
            <p className="note mb-0">The platform-fee and payable figures above are the authoritative ledger postings. Agent commission rows (when an agent introduced the booking) are recorded separately and are not netted from your payable.</p>
          </div>
        </>
      ) : null}

      <div className="card">
        <div className="card-head">
          <h3 style={{ margin: 0 }}>Payments on your bookings</h3>
          <Link href="/provider/transactions" className="btn btn-sm btn-ghost">Open transactions →</Link>
        </div>
        <p className="note">Every payment attempt (paid, pending, failed) on bookings for your businesses. Only rows marked PAID / PARTIALLY_PAID contribute to receipts.</p>
        {payments.loading && !payments.data ? <Loading /> : null}
        {payments.error ? <ErrorBox error={payments.error} onRetry={payments.reload} /> : null}
        {payments.data && payments.data.data.length === 0 ? (
          <Empty title="No payments yet"><p>Payments appear here as soon as a customer initiates checkout on one of your bookings.</p></Empty>
        ) : null}
        {payments.data && payments.data.data.length > 0 ? <PaymentsTable rows={payments.data.data.slice(0, 25)} /> : null}
      </div>
    </ProviderShell>
  );
}

export function ProviderTransactionsPage() {
  const [status, setStatus] = useState('');
  const query = new URLSearchParams({ scope: 'provider' });
  if (status) query.set('status', status);
  const state = useApi<{ data: PaymentListRow[]; summary: { count: number; received: number }; scope: string }>(`/api/v1/payments?${query.toString()}`);
  const rows = state.data?.data ?? [];
  const testCount = rows.filter((r) => r.test_mode || r.method === 'TEST_SIMULATOR' || r.provider === 'simulator').length;

  return (
    <ProviderShell
      title="Transactions"
      subtitle="Payment records against bookings for your businesses. Amounts are only counted as received when a payment is verified."
      actions={<Link href="/provider/commissions" className="btn btn-sm btn-outline">Fees &amp; commissions</Link>}
    >
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data ? (
        <>
          <div className="stat-grid">
            <Stat label="Payment records" value={state.data.summary.count} sub="All attempts incl. pending and failed" />
            <Stat label="Verified receipts" value={formatMoney(state.data.summary.received)} sub="Sum of received amounts on paid records" />
            <Stat label="Test-simulator records" value={testCount} sub="Created with the labelled test simulator — not real money" />
          </div>
          <div className="card">
            <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label className="field" style={{ maxWidth: 260 }}>
                <span>Payment status</span>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  {['PENDING', 'PROCESSING', 'PAID', 'PARTIALLY_PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED'].map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="note mb-0 mt-1">M-Pesa and card payments only become <strong>PAID</strong> after the provider callback is verified. In this build those providers report <strong>NOT_CONFIGURED</strong> until real credentials are supplied, so a mobile-money or card record will not be marked paid on its own.</p>
          </div>
          {rows.length === 0 ? (
            <Empty title="No transactions match this filter"><p>Try another status, or wait for a customer to initiate payment on one of your bookings.</p></Empty>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <PaymentsTable rows={rows} />
            </div>
          )}
        </>
      ) : null}
    </ProviderShell>
  );
}

/* --------------------------------- reports --------------------------------- */

export function ProviderReportsPage() {
  const overview = useApi<ProviderOverview & { businessIds: string[]; businesses: Array<{ id: string; name: string; kyc_status: string }> }>('/api/v1/provider/overview');
  const listings = useApi<{ data: Listing[]; pagination: { total: number } }>('/api/v1/listings?scope=provider&pageSize=50&sort=newest');
  const payouts = useApi<PayoutsResponse>('/api/v1/provider/payouts');
  const ov = overview.data;

  const rows = listings.data?.data ?? [];
  const byStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of rows) map.set(l.status, (map.get(l.status) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);
  const byVertical = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of rows) map.set(String(l.vertical ?? 'OTHER'), (map.get(String(l.vertical ?? 'OTHER')) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);
  const net = ledgerNet(payouts.data?.ledger ?? []);

  return (
    <ProviderShell title="Reports" subtitle="A live summary of your listings, bookings and money — calculated from the same records the rest of the platform uses.">
      {overview.loading && !ov ? <Loading /> : null}
      {overview.error ? <ErrorBox error={overview.error} onRetry={overview.reload} /> : null}
      {ov ? (
        <div className="card">
          <h3>Business summary</h3>
          <div className="stat-grid">
            <Stat label="Listings" value={`${ov.listings.live} live / ${ov.listings.total} total`} sub={`${ov.listings.pending} pending review · ${ov.listings.draft} draft · ${ov.listings.changesRequested} changes requested`} />
            <Stat label="Today's bookings" value={ov.todayBookings} sub={`${ov.upcomingBookings} upcoming or active`} />
            <Stat label="Pending approvals" value={ov.pendingApprovals} sub="Requests and enquiries awaiting your decision" />
            <Stat label="Verified payments received" value={formatMoney(ov.paymentsReceived, ov.currency)} sub="From verified payments only" />
            <Stat label="Outstanding balance" value={formatMoney(ov.outstandingBalance, ov.currency)} sub="Balances due on active bookings" />
            <Stat label="Open refund requests" value={ov.refundRequests} sub="Awaiting review or processing" />
            <Stat label="Payout status" value={ov.payoutStatus} sub="Manual off-platform settlement" />
            <Stat label="Enquiries / pay-later" value={ov.enquiries} sub="No online charge at booking" />
          </div>
        </div>
      ) : null}

      <div className="split">
        <div className="card">
          <div className="card-head">
            <h3 style={{ margin: 0 }}>Listings by status</h3>
            <Link href="/provider/listings" className="btn btn-sm btn-ghost">All listings →</Link>
          </div>
          {listings.loading && !listings.data ? <Loading /> : null}
          {listings.error ? <ErrorBox error={listings.error} onRetry={listings.reload} /> : null}
          {listings.data && rows.length === 0 ? <p className="muted mb-0">No listings yet.</p> : null}
          {rows.length > 0 ? (
            <table className="table table-compact">
              <thead><tr><th>Status</th><th className="num">Listings</th></tr></thead>
              <tbody>
                {byStatus.map(([status, count]) => (
                  <tr key={status}>
                    <td><StatusBadge status={status} kind="listing" /></td>
                    <td className="num">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {listings.data && listings.data.pagination.total > rows.length ? (
            <p className="note mb-0">Showing the {rows.length} most recent of {listings.data.pagination.total} listings.</p>
          ) : null}
        </div>
        <div className="card">
          <h3>Listings by marketplace</h3>
          {rows.length === 0 ? <p className="muted mb-0">—</p> : (
            <table className="table table-compact">
              <thead><tr><th>Marketplace</th><th className="num">Listings</th></tr></thead>
              <tbody>
                {byVertical.map(([vertical, count]) => (
                  <tr key={vertical}><td>{verticalLabel(vertical)}</td><td className="num">{count}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3 style={{ margin: 0 }}>Ledger position</h3>
          <Link href="/provider/wallet" className="btn btn-sm btn-ghost">Wallet &amp; payouts →</Link>
        </div>
        <LedgerSummary ledger={payouts.data?.ledger ?? []} />
        {Object.keys(net).length > 0 ? (
          <p className="note mb-0">Ledger balances reflect verified payments less processed refunds and reversals. See Payouts for the manual settlement batches recorded against your businesses.</p>
        ) : null}
      </div>
    </ProviderShell>
  );
}

/* --------------------------- inventory chooser pages ----------------------- */

export function ProviderInventoryChooserPage({
  vertical,
  title,
  subtitle,
  note,
}: {
  vertical?: Vertical;
  title: string;
  subtitle?: string;
  note?: string;
}) {
  const [status, setStatus] = useState('');
  const query = new URLSearchParams({ scope: 'provider', pageSize: '50', sort: 'newest' });
  if (vertical) query.set('vertical', vertical);
  if (status) query.set('statuses', status);
  const state = useApi<{ data: Listing[]; pagination: { total: number } }>(`/api/v1/listings?${query.toString()}`);
  const rows = state.data?.data ?? [];
  const def = vertical ? BOOKING_VERTICALS.find((v) => v.vertical === vertical) : null;

  return (
    <ProviderShell
      title={title}
      subtitle={subtitle ?? 'Choose a listing to manage its inventory, availability, rates and blocks.'}
      actions={<Link href="/provider/listings" className="btn btn-sm btn-outline">All listings</Link>}
    >
      <Alert tone="info" title="Inventory lives on each listing">
        {note ?? (def ? `${def.name} inventory: ${def.inventory}.` : 'Units, spaces, vehicles, services, schedules, departures, sessions, tickets and availability blocks are managed inside each listing’s editor on the Inventory tab.')}{' '}
        Only business owners and platform administrators can change inventory.
      </Alert>

      <div className="card">
        <div className="form-grid form-grid-3">
          {vertical ? (
            <div className="field">
              <span>Marketplace</span>
              <div className="input" style={{ background: 'var(--surface-2)' }}>{def?.name ?? vertical}</div>
            </div>
          ) : null}
          <label className="field">
            <span>Listing status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {['DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'LIVE', 'REJECTED', 'SUSPENDED', 'ARCHIVED'].map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No listings found">
          <p>{vertical ? 'You have no listings in this marketplace yet.' : 'Create a listing first, then configure its inventory.'}</p>
          <Link href="/provider/listings/new" className="btn btn-primary btn-sm">New listing</Link>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="grid grid-3">
          {rows.map((l) => (
            <div key={l.id} className="stack-sm">
              <ListingCard listing={l} showStatus href={`/provider/listings/${l.id}/edit?tab=inventory`} />
              <div className="row">
                <Link href={`/provider/listings/${l.id}/edit?tab=inventory`} className="btn btn-sm btn-primary">Manage inventory</Link>
                <Link href={`/provider/listings/${l.id}/edit`} className="btn btn-sm btn-outline">Edit listing</Link>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </ProviderShell>
  );
}

/* ----------------------------- team directory ------------------------------ */

interface TeamRow {
  id: string;
  business_id: string;
  business_name: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  user_role: string;
  role: string;
  created_at: string;
}

export function ProviderTeamDirectoryPage() {
  const state = useApi<{ data: TeamRow[]; businessRoles: Record<string, string> }>('/api/v1/provider/staff');
  const rows = state.data?.data ?? [];
  const roles = state.data?.businessRoles ?? {};
  const grouped = new Map<string, TeamRow[]>();
  for (const r of rows) grouped.set(r.business_name, [...(grouped.get(r.business_name) ?? []), r]);

  return (
    <ProviderShell
      title="Team directory"
      subtitle="Everyone with access to your businesses and the role they hold."
      actions={<Link href="/provider/staff" className="btn btn-sm btn-primary">Manage team</Link>}
    >
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No team members yet"><p>Team members are added from the Staff &amp; team page by a business owner.</p></Empty>
      ) : null}
      {Array.from(grouped.entries()).map(([business, people]) => (
        <div className="card" key={business}>
          <h3>{business}</h3>
          <div className="grid grid-2">
            {people.map((p) => (
              <div className="card-soft" key={p.id}>
                <div className="row-between">
                  <strong>{p.name}</strong>
                  <Badge tone={p.role === 'OWNER' ? 'brand' : 'outline'}>{roles[p.role] ?? p.role.replace(/_/g, ' ').toLowerCase()}</Badge>
                </div>
                <div className="small muted">{p.email}{p.phone ? ` · ${p.phone}` : ''}</div>
                <div className="small muted">Account role: {p.user_role.replace(/_/g, ' ').toLowerCase()} · added {formatDate(p.created_at)}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="note">Permissions come from the team role. Only owners can add or remove people and edit listings; staff roles focus on bookings, check-ins and customer care.</p>
    </ProviderShell>
  );
}

/* ----------------------- honest not-enabled placeholders ------------------- */

export function ProviderNotEnabledPage({ title, subtitle, body, links }: { title: string; subtitle?: string; body: string; links: Array<{ href: string; label: string }> }) {
  return (
    <ProviderShell title={title} subtitle={subtitle}>
      <Alert tone="info" title="Not enabled in this build">
        {body}
      </Alert>
      <div className="row">
        {links.map((l) => <Link key={l.href} href={l.href} className="btn btn-outline btn-sm">{l.label}</Link>)}
      </div>
    </ProviderShell>
  );
}
