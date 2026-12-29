'use client';

import Link from 'next/link';
import { useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { formatDateTime, formatMoney } from '@/lib/constants';
import type { Booking } from '@/lib/types';
import { depositSummary, paymentModeLabel, selectionDetails, verticalLabel } from '@/lib/ui-format';
import { useApi } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { Alert, Badge, ErrorBox, Loading, StatusBadge } from '@/components/ui';
import { Breakdown } from '@/components/price-breakdown';
import { QrImage } from '@/components/qr-image';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface RefundRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  reason: string;
  failure_reason?: string | null;
  created_at: string;
  payment_reference?: string | null;
}

function dueNow(booking: Booking): number {
  const deposit = Number(booking.deposit_due ?? 0);
  const paid = Number(booking.amount_paid ?? 0);
  const balance = Number(booking.balance_due ?? 0);
  return Math.round(Math.max(0, paid + 0.005 < deposit ? deposit - paid : balance) * 100) / 100;
}

export function BookingDetail({
  bookingId,
  variant = 'account',
  onChanged,
}: {
  bookingId: string;
  variant?: 'account' | 'provider' | 'admin';
  onChanged?: () => void;
}) {
  const { user, permissions } = useSession();
  const { toast } = useToast();
  const state = useApi<{ booking: Booking }>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`);
  const booking = state.data?.booking;
  const refundsState = useApi<{ data: RefundRow[] }>(booking ? `/api/v1/refunds?bookingId=${encodeURIComponent(booking.id)}` : null);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');

  if (state.loading && !booking) return <Loading label="Loading booking…" />;
  if (state.error || !booking) return <ErrorBox error={state.error ?? 'Booking not found.'} onRetry={state.reload} />;
  if (!user) return <Alert tone="info" title="Sign in required">Sign in to view and manage this booking.</Alert>;

  const isCustomer = user.id === booking.customer_id || user.id === booking.agent_id || user.email.toLowerCase() === booking.customer_email.toLowerCase();
  const canCancelAsCustomer = user.id === booking.customer_id || user.id === booking.agent_id;
  const isProvider = ['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && permissions.includes('booking:manage:provider');
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user.role);
  const canHostManage = isProvider || isAdmin;
  const canPay = dueNow(booking) > 0.005 && ['PENDING_PAYMENT', 'PAYMENT_PROCESSING', 'CONFIRMED'].includes(booking.status) && (isCustomer || isAdmin);
  const cancellable = ['PENDING_HOST', 'PENDING_PAYMENT', 'PAYMENT_PROCESSING', 'CONFIRMED', 'CANCEL_REQUESTED'].includes(booking.status);
  const canCancel = cancellable && (canCancelAsCustomer || canHostManage);
  const canApprove = booking.status === 'PENDING_HOST' && canHostManage;
  const canCheckin = booking.status === 'CONFIRMED' && canHostManage;
  const canComplete = booking.status === 'CONFIRMED' && canHostManage;
  const canNoShow = booking.status === 'CONFIRMED' && canHostManage;
  const paid = Number(booking.amount_paid ?? 0);
  const refundRows = refundsState.data?.data ?? [];
  const activeRefundTotal = refundRows.filter((r) => ['REQUESTED', 'APPROVED', 'PROCESSING', 'COMPLETED'].includes(r.status)).reduce((s, r) => s + Number(r.amount), 0);
  const refundable = Math.max(0, Math.round((paid - activeRefundTotal) * 100) / 100);
  const canRequestRefund = refundable > 0.005 && ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(booking.status) && (isCustomer || canHostManage);
  const details = selectionDetails(booking);
  const voucher = booking.voucher ?? null;
  const tickets = booking.tickets ?? [];
  const history = booking.history ?? [];
  const pricing = booking.pricing;
  const messagesHref = variant === 'provider' || variant === 'admin' ? '/provider/messages' : '/account/messages';
  const backHref = variant === 'provider' ? '/provider/bookings' : variant === 'admin' ? '/admin/bookings' : '/account/bookings';

  const runAction = async (action: string, body: Record<string, unknown> = {}, successMessage?: string) => {
    setBusy(action);
    setActionError(null);
    try {
      await apiFetch(`/api/v1/bookings/${encodeURIComponent(booking.id)}`, { method: 'PATCH', body: { action, ...body } });
      toast(successMessage ?? 'Booking updated.', 'ok');
      setReason('');
      state.reload();
      refundsState.reload();
      onChanged?.();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const requestRefund = async () => {
    setBusy('refund');
    setActionError(null);
    try {
      const amount = refundAmount.trim() === '' ? null : Number(refundAmount);
      if (amount !== null && (!Number.isFinite(amount) || amount <= 0)) {
        setActionError('Enter a refund amount greater than zero, or leave it blank for the full refundable balance.');
        setBusy(null);
        return;
      }
      const res = await apiFetch<{ refunds: RefundRow[] }>('/api/v1/refunds', {
        method: 'POST',
        body: { bookingId: booking.id, amount, reason: refundReason.trim() },
      });
      toast(`${res.refunds.length} refund request${res.refunds.length === 1 ? '' : 's'} recorded for finance review.`, 'ok');
      setRefundReason('');
      setRefundAmount('');
      state.reload();
      refundsState.reload();
      onChanged?.();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="row" style={{ gap: 8 }}>
              <span className="eyebrow">Booking <span className="mono">{booking.reference}</span></span>
              <StatusBadge status={booking.status} kind="booking" />
              <StatusBadge status={booking.payment_status} kind="payment" />
              <Badge tone="outline">{verticalLabel(booking.vertical)}</Badge>
            </div>
            <h2 style={{ margin: '8px 0 4px' }}>{booking.listing_title ?? 'Booking'}</h2>
            <div className="small muted">{booking.business_name ?? 'Provider'} · created {formatDateTime(booking.created_at)}</div>
          </div>
          <div className="row no-print">
            <Link href={backHref} className="btn btn-sm btn-ghost">Back to list</Link>
            <Link href={messagesHref} className="btn btn-sm btn-outline">Messages</Link>
          </div>
        </div>

        <dl className="kv mt-2">
          <dt>Customer</dt>
          <dd>{booking.customer_name} · {booking.customer_email} · {booking.customer_phone}</dd>
          {details.map((d) => (
            <div key={d.label} style={{ display: 'contents' }}>
              <dt>{d.label}</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
          {booking.hold_expires_at && ['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(booking.status) ? (
            <>
              <dt>Hold expires</dt>
              <dd>{formatDateTime(booking.hold_expires_at)}</dd>
            </>
          ) : null}
          {booking.confirmed_at ? (<><dt>Confirmed</dt><dd>{formatDateTime(booking.confirmed_at)}</dd></>) : null}
          {booking.cancelled_at ? (<><dt>Cancelled</dt><dd>{formatDateTime(booking.cancelled_at)}</dd></>) : null}
          {booking.coupon_code ? (<><dt>Coupon</dt><dd>{booking.coupon_code}</dd></>) : null}
        </dl>

        {booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING' ? (
          <Alert tone="warn" title="Payment pending — not confirmed">
            {formatMoney(dueNow(booking), booking.currency)} is due to confirm this booking. Inventory is held only until {booking.hold_expires_at ? formatDateTime(booking.hold_expires_at) : 'the hold expires'}.
            {canPay ? (
              <div className="row mt-1 no-print">
                <Link href={`/booking/payment/${booking.id}`} className="btn btn-sm btn-primary">Pay {formatMoney(dueNow(booking), booking.currency)}</Link>
              </div>
            ) : null}
          </Alert>
        ) : null}
        {booking.status === 'PENDING_HOST' ? (
          <Alert tone="warn" title="Awaiting host review">
            {booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER'
              ? 'This enquiry/pay-later request has no online payment. The host approves it and the agreed amount appears as an invoice balance.'
              : 'The host has not approved this request yet. No payment is due until they approve.'}
          </Alert>
        ) : null}
        {booking.status === 'CONFIRMED' && Number(booking.balance_due) > 0.005 ? (
          <Alert tone="info" title={`Confirmed — ${formatMoney(booking.balance_due, booking.currency)} balance outstanding`}>
            {booking.deposit_policy === 'PAY_LATER' || booking.deposit_policy === 'ENQUIRY'
              ? 'This booking is confirmed on an invoice / pay-later basis. The balance is settled with the provider or paid online where supported.'
              : 'The deposit has been verified; the remaining balance is shown above.'}
            {Number(booking.balance_due) > 0.005 && canPay && booking.status === 'CONFIRMED' ? (
              <div className="row mt-1 no-print">
                <Link href={`/booking/payment/${booking.id}`} className="btn btn-sm btn-primary">Pay remaining {formatMoney(booking.balance_due, booking.currency)}</Link>
              </div>
            ) : null}
          </Alert>
        ) : null}
        {booking.status === 'CONFIRMED' && Number(booking.balance_due) <= 0.005 ? (
          <Alert tone="ok" title="Confirmed and paid in full">
            {booking.vertical === 'EVENTS' ? 'Tickets have been issued below.' : 'Your check-in voucher has been issued below.'}
            <div className="row mt-1 no-print">
              <Link href={`/booking/confirmation/${booking.reference}`} className="btn btn-sm btn-outline">Open confirmation page</Link>
            </div>
          </Alert>
        ) : null}
        {booking.status === 'CANCELLED' && paid > 0 ? (
          <Alert tone="warn" title="Cancelled — refund handled separately">
            This booking was cancelled after payment. Any refund request appears in the refunds table below and must be approved and processed by finance. Nothing is marked refunded until the provider confirms it.
          </Alert>
        ) : null}
        {booking.status === 'REFUND_PENDING' ? (
          <Alert tone="warn" title="Refund pending">
            A refund request is open for this booking. The finance team reviews and processes it; the status updates automatically when the refund completes or fails.
          </Alert>
        ) : null}
        {['REFUNDED', 'PARTIALLY_REFUNDED'].includes(booking.status) ? (
          <Alert tone="info" title={`Booking ${booking.status.toLowerCase().replace(/_/g, ' ')}`}>Refund records are shown below.</Alert>
        ) : null}
        {['DECLINED', 'EXPIRED'].includes(booking.status) ? (
          <Alert tone="warn" title={booking.status === 'EXPIRED' ? 'Booking expired' : 'Request declined'}>
            {booking.status === 'EXPIRED' ? 'The hold expired before payment was verified and inventory was released.' : 'The host declined this request. No payment is due.'}
          </Alert>
        ) : null}

        {actionError ? <ErrorBox error={actionError} /> : null}

        {(canPay || canApprove || canCheckin || canComplete || canNoShow || canCancel || canRequestRefund) ? (
          <div className="card-soft mt-2 no-print">
            <h3>Actions</h3>
            <div className="row" style={{ marginBottom: 10 }}>
              {canPay && !['PENDING_HOST'].includes(booking.status) ? <Link href={`/booking/payment/${booking.id}`} className="btn btn-primary btn-sm">Pay {formatMoney(dueNow(booking), booking.currency)}</Link> : null}
              {canApprove ? (
                <>
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy !== null} onClick={() => runAction('approve', {}, 'Booking approved.')}>
                    {busy === 'approve' ? 'Approving…' : booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER' ? 'Approve & confirm' : 'Approve request'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" disabled={busy !== null} onClick={() => runAction('decline', { reason: reason.trim() || undefined }, 'Request declined.')}>
                    {busy === 'decline' ? 'Declining…' : 'Decline request'}
                  </button>
                </>
              ) : null}
              {canCheckin ? (
                <button type="button" className="btn btn-sm btn-outline" disabled={busy !== null} onClick={() => runAction('checkin', { note: 'Manual check-in recorded in booking workspace' }, 'Check-in recorded.')}>
                  {busy === 'checkin' ? 'Checking in…' : 'Check in guest'}
                </button>
              ) : null}
              {canComplete ? (
                <button type="button" className="btn btn-sm btn-outline" disabled={busy !== null} onClick={() => runAction('complete', {}, 'Booking marked completed.')}>
                  {busy === 'complete' ? 'Completing…' : 'Mark completed'}
                </button>
              ) : null}
              {canNoShow ? (
                <button type="button" className="btn btn-sm btn-ghost" disabled={busy !== null} onClick={() => runAction('noshow', {}, 'Booking marked no-show.')}>
                  {busy === 'noshow' ? 'Saving…' : 'Mark no-show'}
                </button>
              ) : null}
            </div>

            {canApprove || canCancel ? (
              <div className="form-grid">
                <label className="field span-2">
                  <span>{canApprove ? 'Reason / note (used when declining, or cancelling)' : 'Reason for cancelling'}</span>
                  <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={canApprove ? 'Optional for approval; required when declining is recommended' : 'Tell the provider why you are cancelling'} />
                </label>
                {canCancel ? (
                  <div className="field" style={{ justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busy !== null}
                      onClick={() => runAction('cancel', { reason: reason.trim() || undefined }, paid > 0 ? 'Booking cancelled. A refund request was created for finance review.' : 'Booking cancelled and inventory released.')}
                    >
                      {busy === 'cancel' ? 'Cancelling…' : paid > 0 ? 'Cancel booking & request refund' : 'Cancel booking'}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
            {canCancel && paid > 0 ? <p className="note mb-0">Cancelling a paid booking releases inventory, reverses commissions and automatically creates a refund request for the amount you paid. The refund is not instant — finance must approve and process it, and the provider must confirm it where applicable.</p> : null}

            {canRequestRefund ? (
              <div className="mt-2">
                <h4 style={{ marginBottom: 6 }}>Request a refund (refundable now: {formatMoney(refundable, booking.currency)})</h4>
                <div className="form-grid">
                  <label className="field">
                    <span>Amount (blank = full refundable balance)</span>
                    <input className="input" type="number" min={0.01} step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder={String(refundable)} />
                  </label>
                  <label className="field span-2">
                    <span>Reason</span>
                    <input className="input" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="e.g. Service not as described" />
                  </label>
                  <div className="field" style={{ justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-outline" disabled={busy !== null || refundReason.trim().length < 3} onClick={requestRefund}>
                      {busy === 'refund' ? 'Submitting…' : 'Submit refund request'}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="split" style={{ alignItems: 'start' }}>
        <div className="stack">
          {(booking.items ?? []).length > 0 ? (
            <div className="card">
              <h3>Items</h3>
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th>Item</th><th>Details</th><th className="num">Qty</th><th className="num">Unit</th><th className="num">Total</th></tr></thead>
                  <tbody>
                    {(booking.items ?? []).map((i) => (
                      <tr key={i.id}>
                        <td><strong>{i.name}</strong></td>
                        <td className="small muted">{i.description}</td>
                        <td className="num">{i.quantity}</td>
                        <td className="num">{formatMoney(i.unit_price, booking.currency)}</td>
                        <td className="num">{formatMoney(i.total, booking.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {voucher ? (
            <div className="card">
              <div className="row-between">
                <div>
                  <p className="eyebrow">Check-in voucher</p>
                  <h3 className="mono" style={{ margin: '2px 0' }}>{voucher.code}</h3>
                  <div className="small muted">Type {voucher.type.replace(/_/g, ' ').toLowerCase()} · issued {formatDateTime(voucher.issued_at)}</div>
                </div>
                <Badge tone={booking.status === 'CANCELLED' || booking.status === 'EXPIRED' ? 'danger' : 'ok'}>{booking.status === 'CANCELLED' || booking.status === 'EXPIRED' ? 'Not valid' : 'Valid'}</Badge>
              </div>
              {booking.status !== 'CANCELLED' && booking.status !== 'EXPIRED' ? (
                <div className="split-even mt-2" style={{ alignItems: 'center' }}>
                  <QrImage value={voucher.qr_token} size={170} alt={`Voucher QR ${voucher.code}`} />
                  <p className="small muted">Show this QR code or quote the voucher code at check-in. The provider scans it from their workspace; a second scan is rejected.</p>
                </div>
              ) : (
                <p className="note mt-1">This voucher belongs to a cancelled or expired booking and cannot be used.</p>
              )}
            </div>
          ) : null}

          {tickets.length > 0 ? (
            <div className="card">
              <h3>Tickets ({tickets.length})</h3>
              <div className="stack-sm">
                {tickets.map((t) => (
                  <div key={t.id} className="card-soft">
                    <div className="split-even" style={{ alignItems: 'center' }}>
                      {t.status === 'VOID' ? (
                        <div className="qr-box"><span className="small muted">Void</span></div>
                      ) : (
                        <QrImage value={t.qr_token} size={140} alt={`Ticket QR ${t.code}`} />
                      )}
                      <div>
                        <div className="row" style={{ gap: 6 }}>
                          <strong className="mono">{t.code}</strong>
                          <StatusBadge status={t.status} />
                        </div>
                        <div className="small muted mt-1">Attendee: {t.holder_name || booking.customer_name}</div>
                        <div className="small muted">Issued {formatDateTime(t.issued_at)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="card">
            <h3>Payments</h3>
            {(booking.payments ?? []).length === 0 ? (
              <p className="muted mb-0">No payment has been attempted for this booking.</p>
            ) : (
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th>Reference</th><th>Method</th><th className="num">Amount</th><th>Received</th><th>Status</th><th>Created</th><th>Confirmed</th></tr></thead>
                  <tbody>
                    {(booking.payments ?? []).map((p) => (
                      <tr key={p.id}>
                        <td className="mono small">{p.reference}</td>
                        <td>{paymentModeLabel(p.method, p.provider)}{p.test_mode ? <div><Badge tone="purple">TEST_SIMULATOR</Badge></div> : null}</td>
                        <td className="num">{formatMoney(p.amount, p.currency)}</td>
                        <td className="num">{formatMoney((p as any).received_amount ?? 0, p.currency)}</td>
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
            )}
            {(booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING') && canPay ? (
              <div className="mt-1 no-print"><Link href={`/booking/payment/${booking.id}`} className="btn btn-sm btn-primary">Go to payment</Link></div>
            ) : null}
          </div>

          {refundRows.length > 0 ? (
            <div className="card">
              <h3>Refunds</h3>
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th>Refund</th><th className="num">Amount</th><th>Status</th><th>Reason</th><th>Requested</th></tr></thead>
                  <tbody>
                    {refundRows.map((r) => (
                      <tr key={r.id}>
                        <td className="mono small">{r.id}</td>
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
              {refundRows.some((r) => r.status === 'FAILED') ? (
                <p className="note mb-0">A failed refund means the payment provider did not confirm the refund. Finance can retry with <strong>Process</strong> once the provider is available; the booking stays marked until it succeeds.</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="stack">
          <div className="card">
            <h3>Price breakdown</h3>
            {pricing && pricing.lines.length > 0 ? (
              <Breakdown breakdown={pricing} currency={booking.currency} showBalance />
            ) : (
              <div className="price-breakdown">
                {booking.total > 0 ? <div className="line total"><span>Total</span><span>{formatMoney(booking.total, booking.currency)}</span></div> : <div className="line"><span>Total</span><span>Price on request</span></div>}
              </div>
            )}
            <dl className="kv mt-1">
              <dt>Total</dt>
              <dd>{booking.total > 0 ? formatMoney(booking.total, booking.currency) : 'Price on request'}</dd>
              <dt>Deposit due</dt>
              <dd>{formatMoney(booking.deposit_due, booking.currency)}</dd>
              <dt>Amount paid</dt>
              <dd>{formatMoney(booking.amount_paid, booking.currency)}</dd>
              <dt>Balance due</dt>
              <dd><strong>{formatMoney(booking.balance_due, booking.currency)}</strong></dd>
            </dl>
            <p className="note">{depositSummary(booking)}</p>
          </div>

          <div className="card">
            <h3>Status history</h3>
            {history.length === 0 ? <p className="muted small mb-0">No history recorded.</p> : (
              <ul className="timeline">
                {history.map((h) => (
                  <li key={h.id}>
                    <div className="when">{formatDateTime(h.created_at)} · {h.actor_role ?? 'SYSTEM'}</div>
                    <div>
                      <strong>{h.to_booking_status.replace(/_/g, ' ').toLowerCase()}</strong>
                      {h.to_payment_status && h.to_payment_status !== h.from_payment_status ? ` · payment ${h.to_payment_status.replace(/_/g, ' ').toLowerCase()}` : ''}
                      {h.reason ? <div className="small muted">{h.reason}</div> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
