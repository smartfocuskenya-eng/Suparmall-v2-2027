'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { HOLD_MINUTES, formatDate, formatDateTime, formatMoney } from '@/lib/constants';
import type { Booking, Payment, PriceBreakdown } from '@/lib/types';
import { depositSummary, paymentModeLabel, selectionDetails, verticalLabel } from '@/lib/ui-format';
import { useApi, newIdempotencyKey } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { Alert, Badge, Empty, ErrorBox, Loading, SandboxNotice, StatusBadge } from '@/components/ui';
import { Breakdown, PolicyNote } from '@/components/price-breakdown';
import { QrImage } from '@/components/qr-image';

/* eslint-disable @typescript-eslint/no-explicit-any */

function dueNow(booking: Booking): number {
  const deposit = Number(booking.deposit_due ?? 0);
  const paid = Number(booking.amount_paid ?? 0);
  const balance = Number(booking.balance_due ?? 0);
  const due = paid + 0.005 < deposit ? deposit - paid : balance;
  return Math.round(Math.max(0, due) * 100) / 100;
}

function signedInCard(next: string, title: string) {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="card">
          <p className="eyebrow">Secure checkout</p>
          <h1>{title}</h1>
          <p className="muted">Sign in as the person who made this booking to see its payment status and complete payment.</p>
          <div className="row mt-2">
            <Link href={`/signin?next=${encodeURIComponent(next)}`} className="btn btn-primary">Sign in to continue</Link>
            <Link href="/booking/track" className="btn btn-outline">Track a booking instead</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function HoldCountdown({ expiresAt, onExpire }: { expiresAt: string | null; onExpire: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - now;
  if (Number.isNaN(ms)) return null;
  if (ms <= 0) {
    return (
      <Alert tone="danger" title="Hold window has elapsed">
        Your {HOLD_MINUTES}-minute inventory hold has run out. Refresh the status to see whether the booking expired and released its inventory.
        <div className="mt-1"><button type="button" className="btn btn-sm btn-outline" onClick={onExpire}>Refresh booking status</button></div>
      </Alert>
    );
  }
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const urgent = totalSeconds <= 120;
  return (
    <Alert tone={urgent ? 'danger' : 'warn'} title="Inventory is held for you">
      Complete payment within <strong>{minutes}:{String(seconds).padStart(2, '0')}</strong> (hold expires {formatDateTime(expiresAt)}). If the hold lapses, the booking expires and inventory is released automatically.
    </Alert>
  );
}

function BookingSummaryColumn({ booking }: { booking: Booking }) {
  const details = selectionDetails(booking);
  const pricing: PriceBreakdown | null = booking.pricing;
  return (
    <div className="stack">
      <div className="card">
        <div className="eyebrow">{verticalLabel(booking.vertical)}</div>
        <h3><Link href={`/listing/${booking.listing_id}`}>{booking.listing_title ?? 'Booking'}</Link></h3>
        {booking.business_name ? <div className="small muted">{booking.business_name}</div> : null}
        {details.length > 0 ? (
          <dl className="kv mt-1">
            {details.map((d) => (
              <div key={d.label} style={{ display: 'contents' }}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {(booking.items ?? []).length > 0 ? (
          <div className="mt-2">
            <span className="field-label">Included</span>
            <ul className="small" style={{ paddingLeft: 18, margin: '4px 0 0' }}>
              {(booking.items ?? []).map((item) => (
                <li key={item.id}>{item.quantity} × {item.name}{item.description ? ` — ${item.description}` : ''}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="card">
        <h3>Price breakdown</h3>
        {pricing && pricing.lines.length > 0 ? (
          <Breakdown breakdown={pricing} currency={booking.currency} showBalance />
        ) : (
          <div className="price-breakdown">
            {booking.subtotal > 0 ? (
              <div className="line"><span className="lbl">Subtotal</span><span>{formatMoney(booking.subtotal, booking.currency)}</span></div>
            ) : null}
            {booking.discount > 0 ? (
              <div className="line"><span className="lbl">Discount{booking.coupon_code ? ` (${booking.coupon_code})` : ''}</span><span>−{formatMoney(booking.discount, booking.currency)}</span></div>
            ) : null}
            {booking.total > 0 ? (
              <div className="line total"><span>Total</span><span>{formatMoney(booking.total, booking.currency)}</span></div>
            ) : (
              <div className="line"><span className="lbl">Total</span><span>Price on request</span></div>
            )}
            {Number(booking.amount_paid) > 0 ? (
              <div className="line"><span className="lbl">Paid</span><span>−{formatMoney(booking.amount_paid, booking.currency)}</span></div>
            ) : null}
            {Number(booking.balance_due) > 0 && booking.deposit_policy !== 'ENQUIRY' ? (
              <div className="line"><span className="lbl">Balance due</span><span>{formatMoney(booking.balance_due, booking.currency)}</span></div>
            ) : null}
          </div>
        )}
        {pricing ? <PolicyNote breakdown={pricing} /> : <p className="note mt-1">{depositSummary(booking)}</p>}
        <p className="note mb-0">{depositSummary(booking)}</p>
      </div>
    </div>
  );
}

/* ------------------------------- Checkout -------------------------------- */

export function CheckoutPage({ bookingId }: { bookingId: string }) {
  const { user, loading: sessionLoading } = useSession();
  const state = useApi<{ booking: Booking }>(user ? `/api/v1/bookings/${encodeURIComponent(bookingId)}` : null);
  const booking = state.data?.booking;

  if (sessionLoading) return <div className="page"><div className="container"><Loading label="Checking your session…" /></div></div>;
  if (!user) return signedInCard(`/booking/checkout/${bookingId}`, 'Sign in to continue checkout');
  if (state.loading && !booking) return <div className="page"><div className="container"><Loading label="Loading your booking…" /></div></div>;
  if (state.error && !booking) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 620 }}>
          <ErrorBox error={state.error} onRetry={state.reload} />
          <Link href="/account/bookings" className="btn btn-outline">Back to my bookings</Link>
        </div>
      </div>
    );
  }
  if (!booking) return null;

  const due = dueNow(booking);
  const isAwaitingHost = booking.status === 'PENDING_HOST';
  const needsPayment = booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING';
  const confirmed = booking.status === 'CONFIRMED' || booking.status === 'COMPLETED';
  const dead = ['CANCELLED', 'DECLINED', 'EXPIRED', 'REFUNDED', 'REFUND_PENDING'].includes(booking.status);
  const outOfHold = booking.hold_expires_at ? new Date(booking.hold_expires_at).getTime() <= Date.now() : false;
  const step = needsPayment ? 3 : confirmed ? 4 : isAwaitingHost ? 2 : 1;

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs"><Link href="/account/bookings">My bookings</Link> / Checkout</div>
        <div className="steps" aria-label="Checkout progress">
          <span className={step >= 1 ? 'done' : ''}>1. Selection</span>
          <span className={step >= 2 ? 'done' : ''}>2. {isAwaitingHost ? 'Host review' : 'Details confirmed'}</span>
          <span className={step >= 3 ? (step === 3 ? 'on' : 'done') : ''}>3. Payment</span>
          <span className={step >= 4 ? 'done' : ''}>4. Confirmation</span>
        </div>

        <div className="split" style={{ alignItems: 'start' }}>
          <div className="stack">
            <div className="card">
              <div className="row-between">
                <div>
                  <p className="eyebrow">Booking {booking.reference}</p>
                  <h1 style={{ margin: '2px 0 6px' }}>{booking.listing_title ?? 'Your booking'}</h1>
                </div>
                <div className="row">
                  <StatusBadge status={booking.status} kind="booking" />
                  <StatusBadge status={booking.payment_status} kind="payment" />
                </div>
              </div>
              <p className="muted mb-0">
                {confirmed
                  ? 'Your booking is confirmed. Keep the reference handy for check-in.'
                  : isAwaitingHost
                    ? booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER'
                      ? 'This is an enquiry / request. The provider reviews it and responds with availability and an invoice. No payment is due yet.'
                      : 'The provider is reviewing your request. You will be able to pay once they approve it.'
                    : needsPayment
                      ? `To confirm this booking, pay ${formatMoney(due, booking.currency)}. Your booking is only confirmed after payment is verified — it is not confirmed yet.`
                      : dead
                        ? `This booking is ${booking.status.toLowerCase().replace(/_/g, ' ')}. No payment is due.`
                        : 'Review your booking details below.'}
              </p>
            </div>

            {isAwaitingHost ? (
              <Alert tone="warn" title="Awaiting host approval">
                {booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER' ? (
                  <>This listing takes enquiries or pay-later requests. Once the provider approves, the booking is confirmed and the balance shows as an invoice to settle with the provider. No payment is taken online right now.</>
                ) : (
                  <>Inventory is not held until the provider approves your request. If approved, you will be prompted to pay {formatMoney(due, booking.currency)}.</>
                )}
                <div className="row mt-1">
                  <Link href={`/account/bookings/${booking.reference}`} className="btn btn-sm btn-outline">View booking details</Link>
                  <Link href="/account/messages" className="btn btn-sm btn-ghost">Message the provider</Link>
                </div>
              </Alert>
            ) : null}

            {needsPayment ? (
              <>
                {outOfHold ? (
                  <Alert tone="danger" title="Hold window may have elapsed">
                    This booking&apos;s {HOLD_MINUTES}-minute hold has passed. Refresh to check whether it expired and released inventory.
                    <div className="mt-1"><button type="button" className="btn btn-sm btn-outline" onClick={state.reload}>Refresh status</button></div>
                  </Alert>
                ) : (
                  <HoldCountdown expiresAt={booking.hold_expires_at} onExpire={state.reload} />
                )}
                <div className="card">
                  <div className="row-between">
                    <div>
                      <div className="eyebrow">Amount due now</div>
                      <div className="price-big" style={{ fontSize: '2rem', fontWeight: 800 }}>{formatMoney(due, booking.currency)}</div>
                      <div className="small muted">
                        {booking.deposit_policy === 'PERCENT' ? `${booking.deposit_policy.toLowerCase()} deposit policy` : booking.deposit_policy === 'FIXED' ? 'Fixed deposit policy' : 'Full payment'}
                        {Number(booking.balance_due) > 0 && due < Number(booking.balance_due) ? ` · balance ${formatMoney(booking.balance_due, booking.currency)} after payment` : ''}
                      </div>
                    </div>
                    <Link href={`/booking/payment/${booking.id}`} className="btn btn-accent btn-lg">Continue to payment</Link>
                  </div>
                  <p className="note mb-0 mt-1">
                    Payment is processed by the provider you choose on the next screen. M-Pesa and card require live provider credentials; if they are not configured they are shown as <strong>BLOCKED BY PROVIDER</strong> and you cannot be charged. <strong>TEST_SIMULATOR</strong> is only offered when test mode is enabled outside production.
                  </p>
                </div>
              </>
            ) : null}

            {confirmed ? (
              <div className="card">
                <Alert tone="ok" title={booking.status === 'COMPLETED' ? 'Booking completed' : 'Booking confirmed'}>
                  {booking.status === 'COMPLETED'
                    ? 'This booking has been completed. Your voucher and tickets remain available in your account.'
                    : Number(booking.balance_due) > 0.005
                      ? `Confirmed — ${formatMoney(booking.balance_due, booking.currency)} remains outstanding as the balance.`
                      : 'Everything due has been paid. Your voucher or tickets have been issued.'}
                </Alert>
                <div className="row mt-2">
                  <Link href={`/booking/confirmation/${booking.reference}`} className="btn btn-primary">View confirmation, voucher &amp; tickets</Link>
                  {Number(booking.balance_due) > 0.005 && booking.status === 'CONFIRMED' ? (
                    <Link href={`/booking/payment/${booking.id}`} className="btn btn-outline">Pay remaining {formatMoney(booking.balance_due, booking.currency)}</Link>
                  ) : null}
                </div>
                {Number(booking.balance_due) > 0.005 && booking.status === 'CONFIRMED' ? (
                  <p className="note mb-0 mt-1">The remaining balance can be paid online where the provider supports it, or settled directly with the provider as shown on your invoice.</p>
                ) : null}
              </div>
            ) : null}

            {dead ? (
              <Alert tone="warn" title={`Booking ${booking.status.toLowerCase().replace(/_/g, ' ')}`}>
                {booking.status === 'EXPIRED'
                  ? `The ${HOLD_MINUTES}-minute hold expired before payment was verified, so inventory was released and the booking closed. You can start a new booking on the listing page.`
                  : 'This booking is closed. Any eligible refund is tracked in your account.'}
                <div className="row mt-1">
                  <Link href={`/listing/${booking.listing_id}`} className="btn btn-sm btn-primary">Book again</Link>
                  <Link href={`/account/bookings/${booking.reference}`} className="btn btn-sm btn-outline">View booking</Link>
                </div>
              </Alert>
            ) : null}

            {booking.vertical === 'EVENTS' || booking.vertical === 'TRAVEL' || booking.vertical === 'STAYS' || booking.vertical === 'VENUES' || booking.vertical === 'VEHICLE_HIRE' ? (
              <div className="card">
                <h3>What happens next</h3>
                <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                  <li>Once payment is verified, a confirmation is recorded and your voucher ({booking.vertical === 'EVENTS' ? 'and individual tickets' : 'with QR check-in code'}) is issued to your account.</li>
                  <li>The provider sees the confirmed booking in their workspace and prepares for your {booking.vertical === 'EVENTS' ? 'arrival' : 'visit'}.</li>
                  <li>Notifications are recorded in the platform log. Email, SMS and WhatsApp stay in <strong>NOT CONFIGURED</strong> until their providers are connected, so keep this page and your account as the source of truth.</li>
                </ul>
              </div>
            ) : null}
          </div>

          <BookingSummaryColumn booking={booking} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Payment --------------------------------- */

interface MethodInfo {
  key: 'MOBILE_MONEY' | 'CARD' | 'TEST_SIMULATOR';
  label: string;
  provider: string;
  providerLabel: string;
  configured: boolean;
  available: boolean;
  testMode: boolean;
  reason: string | null;
  description: string;
}

interface MethodsResponse {
  methods: MethodInfo[];
  testModeAllowed: boolean;
  note: string;
}

interface InitiatedPayment {
  payment: Payment;
  instruction: string | null;
  redirectUrl: string | null;
  testMode: boolean;
  methodLabel: string;
  replayed?: boolean;
  idempotentReplay?: boolean;
}

interface SimulationResult {
  result: string;
  message: string;
  paymentStatus?: string;
  bookingStatus?: string;
}

export function PaymentPage({ bookingId }: { bookingId: string }) {
  const { user, loading: sessionLoading } = useSession();
  const { toast } = useToast();
  const bookingState = useApi<{ booking: Booking }>(user ? `/api/v1/bookings/${encodeURIComponent(bookingId)}` : null);
  const methodsState = useApi<MethodsResponse>(user ? '/api/v1/payments/methods' : null);
  const booking = bookingState.data?.booking;
  const methods = methodsState.data?.methods ?? [];

  const [methodKey, setMethodKey] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initiated, setInitiated] = useState<InitiatedPayment | null>(null);
  const [simBusy, setSimBusy] = useState<string | null>(null);
  const [simMessage, setSimMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const idemRef = useRef<{ fingerprint: string; key: string } | null>(null);

  useEffect(() => {
    if (booking && !phone) setPhone(booking.customer_phone ?? '');
  }, [booking, phone]);

  useEffect(() => {
    if (!methodKey && methods.length > 0) {
      const firstAvailable = methods.find((m) => m.available);
      if (firstAvailable) setMethodKey(firstAvailable.key);
    }
  }, [methods, methodKey]);

  const selectedMethod = useMemo(() => methods.find((m) => m.key === methodKey) ?? null, [methods, methodKey]);

  if (sessionLoading) return <div className="page"><div className="container"><Loading label="Checking your session…" /></div></div>;
  if (!user) return signedInCard(`/booking/payment/${bookingId}`, 'Sign in to continue payment');
  if ((bookingState.loading || methodsState.loading) && !booking) {
    return <div className="page"><div className="container"><Loading label="Loading payment details…" /></div></div>;
  }
  if (bookingState.error || !booking) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 620 }}>
          <ErrorBox error={bookingState.error ?? 'Booking not found.'} onRetry={bookingState.reload} />
          <Link href="/account/bookings" className="btn btn-outline">Back to my bookings</Link>
        </div>
      </div>
    );
  }

  const due = dueNow(booking);
  const payable = ['PENDING_PAYMENT', 'PAYMENT_PROCESSING', 'CONFIRMED'].includes(booking.status) && due > 0.005 && (booking.status !== 'CONFIRMED' || Number(booking.balance_due) > 0.005);
  const paidInFull = booking.status === 'CONFIRMED' && Number(booking.balance_due) <= 0.005;
  const pendingSimPayments = (booking.payments ?? []).filter(
    (p) => p.provider === 'simulator' && ['PENDING', 'PROCESSING'].includes(p.status) && Number(p.amount) > 0,
  );
  const showSimulate = Boolean(methodsState.data?.testModeAllowed) && (initiated?.payment.provider === 'simulator' || pendingSimPayments.length > 0);

  const refreshBooking = () => {
    bookingState.reload();
  };

  const startPayment = async () => {
    setError(null);
    setSimMessage(null);
    if (!selectedMethod || !selectedMethod.available) {
      setError('Choose an available payment method. Methods blocked by the provider cannot be used.');
      return;
    }
    if (selectedMethod.key === 'MOBILE_MONEY' && phone.replace(/\D/g, '').length < 9) {
      setError('Enter the M-Pesa phone number in international or local format (at least 9 digits).');
      return;
    }
    const body: Record<string, unknown> = { bookingId: booking.id, method: selectedMethod.key };
    if (selectedMethod.key === 'MOBILE_MONEY') body.phone = phone.trim();
    const fingerprint = JSON.stringify(body);
    if (!idemRef.current || idemRef.current.fingerprint !== fingerprint) {
      idemRef.current = { fingerprint, key: newIdempotencyKey('payment') };
    }
    setBusy(true);
    try {
      const res = await apiFetch<InitiatedPayment>('/api/v1/payments', {
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idemRef.current.key },
      });
      setInitiated(res);
      toast(res.replayed || res.idempotentReplay ? 'Existing payment request reused.' : `${res.methodLabel} payment request created.`, 'ok');
      refreshBooking();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const simulate = async (paymentId: string, outcome: 'SUCCESS' | 'FAILED') => {
    setSimBusy(`${paymentId}:${outcome}`);
    setError(null);
    setSimMessage(null);
    try {
      const res = await apiFetch<SimulationResult>(`/api/v1/payments/${encodeURIComponent(paymentId)}/simulate`, {
        method: 'POST',
        body: { outcome },
      });
      const ok = res.result === 'PROCESSED' || res.result === 'DUPLICATE';
      setSimMessage({ ok, text: res.message || `Simulator outcome ${outcome} recorded.` });
      toast(res.message || `Simulator outcome ${outcome} recorded.`, ok ? 'ok' : 'warn');
      if (res.result === 'DUPLICATE') setInitiated(null);
      refreshBooking();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSimBusy(null);
    }
  };

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs"><Link href={`/booking/checkout/${booking.id}`}>Checkout</Link> / Payment</div>
        <div className="split" style={{ alignItems: 'start' }}>
          <div className="stack">
            <div className="card">
              <div className="row-between">
                <div>
                  <p className="eyebrow">Payment for {booking.reference}</p>
                  <h1 style={{ margin: '2px 0 6px' }}>{paidInFull ? 'This booking is paid in full' : `Pay ${formatMoney(due, booking.currency)}`}</h1>
                </div>
                <div className="row">
                  <StatusBadge status={booking.status} kind="booking" />
                  <StatusBadge status={booking.payment_status} kind="payment" />
                </div>
              </div>
              <p className="muted mb-0">
                {paidInFull
                  ? 'Nothing further is due. Your confirmation, voucher and tickets are in your account.'
                  : booking.status === 'CONFIRMED'
                    ? `Your booking is confirmed. This payment covers the remaining balance of ${formatMoney(booking.balance_due, booking.currency)}.`
                    : 'Choose how to pay. The booking is not confirmed until the payment provider verifies the payment — a pending request is not a payment.'}
              </p>
              {paidInFull ? (
                <div className="row mt-2">
                  <Link href={`/booking/confirmation/${booking.reference}`} className="btn btn-primary">View confirmation</Link>
                  <Link href="/account/bookings" className="btn btn-outline">My bookings</Link>
                </div>
              ) : null}
            </div>

            <SandboxNotice />

            {!paidInFull && !payable ? (
              <Alert tone="warn" title="This booking cannot be paid right now">
                Current status: {booking.status.replace(/_/g, ' ').toLowerCase()}. {booking.status === 'EXPIRED' ? 'The inventory hold expired before payment was verified.' : 'Return to the booking to see what is needed.'}
                <div className="row mt-1">
                  <Link href={`/booking/checkout/${booking.id}`} className="btn btn-sm btn-outline">Back to checkout</Link>
                  <Link href={`/account/bookings/${booking.reference}`} className="btn btn-sm btn-ghost">View booking</Link>
                </div>
              </Alert>
            ) : null}

            {payable ? (
              <>
                <div className="card">
                  <h2>Choose a payment method</h2>
                  {methodsState.loading && methods.length === 0 ? <Loading label="Loading payment methods…" /> : null}
                  {methodsState.error ? <ErrorBox error={methodsState.error} onRetry={methodsState.reload} /> : null}
                  <div className="option-list">
                    {methods.map((m) => {
                      const disabled = !m.available;
                      return (
                        <label key={m.key} className={`option ${methodKey === m.key ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}>
                          <input
                            type="radio"
                            name="payment-method"
                            value={m.key}
                            checked={methodKey === m.key}
                            disabled={disabled}
                            onChange={() => { setMethodKey(m.key); setError(null); setInitiated(null); }}
                          />
                          <div className="grow">
                            <div className="row" style={{ gap: 6 }}>
                              <span className="t">{m.label}</span>
                              {m.key === 'TEST_SIMULATOR' ? <Badge tone="purple">TEST_SIMULATOR — no real money</Badge> : null}
                              {disabled ? <Badge tone="danger">BLOCKED BY PROVIDER</Badge> : <Badge tone="ok">Available</Badge>}
                            </div>
                            <div className="d">{m.providerLabel} — {m.description}</div>
                            {disabled ? <div className="d"><strong>{m.reason ?? 'Provider credentials are not configured in this environment.'}</strong></div> : null}
                            {m.key === 'TEST_SIMULATOR' && m.available ? (
                              <div className="d">Test mode only. The result is applied through the same verified callback path as a real provider, with a clearly labelled simulator record.</div>
                            ) : null}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {methods.length === 0 && !methodsState.loading && !methodsState.error ? (
                    <Alert tone="warn" title="No payment methods reported">The payments service returned no methods. Check the server configuration.</Alert>
                  ) : null}
                  {pendingSimPayments.length > 0 && !payable ? null : null}
                </div>

                {selectedMethod?.key === 'MOBILE_MONEY' && selectedMethod.available ? (
                  <div className="card">
                    <h3>M-Pesa phone number</h3>
                    <p className="note">The STK push prompt is sent to this number. It must be a Safaricom number registered for M-Pesa.</p>
                    <label className="field" style={{ maxWidth: 340 }}>
                      <span>Phone number</span>
                      <input className="input" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setInitiated(null); }} placeholder="+254 7xx xxx xxx" autoComplete="tel" />
                    </label>
                  </div>
                ) : null}

                {selectedMethod?.key === 'CARD' && selectedMethod.available ? (
                  <Alert tone="info" title="Hosted card checkout">
                    You will be redirected to the card gateway&apos;s secure hosted page. Suparmall never receives or stores raw card numbers.
                  </Alert>
                ) : null}

                {error ? <ErrorBox error={error} /> : null}

                <div className="card">
                  <div className="row-between">
                    <div>
                      <div className="small muted">Amount to pay now</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{formatMoney(due, booking.currency)}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-accent btn-lg"
                      disabled={busy || !selectedMethod || !selectedMethod.available}
                      onClick={startPayment}
                    >
                      {busy ? 'Starting payment…' : selectedMethod?.key === 'TEST_SIMULATOR' ? `Start TEST_SIMULATOR payment (${formatMoney(due, booking.currency)})` : selectedMethod?.key === 'MOBILE_MONEY' ? 'Send M-Pesa prompt' : 'Continue to secure card page'}
                    </button>
                  </div>
                  {!selectedMethod || !selectedMethod.available ? (
                    <p className="note mb-0 mt-1">No method is selected. Select an available method above — blocked methods cannot be started and no charge is attempted.</p>
                  ) : null}
                </div>

                {initiated ? (
                  <div className="card" id="payment-request">
                    <div className="row-between">
                      <h3>Payment request {initiated.payment.reference}</h3>
                      <div className="row">
                        <StatusBadge status={initiated.payment.status} kind="payment" />
                        {initiated.payment.provider === 'simulator' ? <Badge tone="purple">TEST_SIMULATOR</Badge> : null}
                      </div>
                    </div>
                    {initiated.replayed || initiated.idempotentReplay ? <p className="note">An existing pending request for the same amount was reused, so you will not be charged twice.</p> : null}
                    <dl className="kv">
                      <dt>Method</dt>
                      <dd>{initiated.methodLabel}</dd>
                      <dt>Amount</dt>
                      <dd>{formatMoney(initiated.payment.amount, initiated.payment.currency)}</dd>
                      {initiated.payment.phone ? (<><dt>Phone</dt><dd>{initiated.payment.phone}</dd></>) : null}
                    </dl>
                    {initiated.instruction ? <Alert tone="info" title="Next step">{initiated.instruction}</Alert> : null}
                    {initiated.redirectUrl ? (
                      <div className="mt-1">
                        <button type="button" className="btn btn-primary" onClick={() => { window.location.href = initiated.redirectUrl as string; }}>
                          Continue to secure card page
                        </button>
                      </div>
                    ) : null}
                    {initiated.payment.provider === 'simulator' && methodsState.data?.testModeAllowed && ['PENDING', 'PROCESSING'].includes(initiated.payment.status) ? (
                      <div className="card-soft mt-2">
                        <h4 style={{ marginTop: 0 }}>TEST_SIMULATOR controls</h4>
                        <p className="small muted">
                          This payment was created by the test simulator, not a real provider. Choose the outcome the provider callback should report. A <strong>SUCCESS</strong> result confirms the booking and issues the voucher/tickets; a <strong>FAILED</strong> result records the failure and leaves the booking unconfirmed.
                        </p>
                        <div className="row">
                          <button type="button" className="btn btn-primary" disabled={simBusy !== null} onClick={() => simulate(initiated.payment.id, 'SUCCESS')}>
                            {simBusy === `${initiated.payment.id}:SUCCESS` ? 'Simulating…' : 'Simulate SUCCESS callback'}
                          </button>
                          <button type="button" className="btn btn-outline" disabled={simBusy !== null} onClick={() => simulate(initiated.payment.id, 'FAILED')}>
                            {simBusy === `${initiated.payment.id}:FAILED` ? 'Simulating…' : 'Simulate FAILED callback'}
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {initiated.payment.provider !== 'simulator' ? (
                      <p className="note mb-0">
                        Waiting for verification from {initiated.payment.provider === 'mpesa' ? 'Safaricom Daraja (M-Pesa)' : 'the card gateway'}. The booking is confirmed only when a verified callback is received. You can refresh this page or check your booking later.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {pendingSimPayments.length > 0 && (!initiated || initiated.payment.provider !== 'simulator') ? (
                  <div className="card">
                    <h3>Pending TEST_SIMULATOR request</h3>
                    <p className="note">A test simulator payment request is already open for this booking. Complete it with a simulated provider callback.</p>
                    <div className="stack-sm">
                      {pendingSimPayments.map((p) => (
                        <div key={p.id} className="row-between card-soft" style={{ padding: 12 }}>
                          <div>
                            <strong className="mono">{p.reference}</strong>
                            <div className="small muted">{formatMoney(p.amount, p.currency)} · {paymentModeLabel(p.method, p.provider)}</div>
                          </div>
                          {methodsState.data?.testModeAllowed ? (
                            <div className="row">
                              <button type="button" className="btn btn-sm btn-primary" disabled={simBusy !== null} onClick={() => simulate(p.id, 'SUCCESS')}>
                                {simBusy === `${p.id}:SUCCESS` ? 'Simulating…' : 'Simulate SUCCESS'}
                              </button>
                              <button type="button" className="btn btn-sm btn-outline" disabled={simBusy !== null} onClick={() => simulate(p.id, 'FAILED')}>
                                Simulate FAILED
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {showSimulate && !methodsState.data?.testModeAllowed ? (
                  <Alert tone="warn" title="Simulator disabled">PAYMENTS_TEST_MODE is not enabled in this environment, so existing simulator requests cannot be completed here. Configure real provider credentials for live payments.</Alert>
                ) : null}
              </>
            ) : null}

            {simMessage ? (
              <Alert tone={simMessage.ok ? 'ok' : 'warn'} title="Simulator result">
                {simMessage.text}
                {bookingState.data?.booking?.status === 'CONFIRMED' ? (
                  <div className="row mt-1">
                    <Link href={`/booking/confirmation/${booking.reference}`} className="btn btn-sm btn-primary">Open confirmation</Link>
                  </div>
                ) : null}
              </Alert>
            ) : null}

            {booking.status === 'CONFIRMED' && !paidInFull ? (
              <Alert tone="ok" title="Payment verified — booking confirmed">
                The payment was applied and your booking is now confirmed. {Number(booking.balance_due) > 0.005 ? `${formatMoney(booking.balance_due, booking.currency)} remains as the balance.` : 'Your voucher and tickets have been issued.'}
                <div className="row mt-1">
                  <Link href={`/booking/confirmation/${booking.reference}`} className="btn btn-sm btn-primary">View confirmation &amp; voucher</Link>
                </div>
              </Alert>
            ) : null}

            {(booking.payments ?? []).length > 0 ? (
              <div className="card">
                <h3>Payment attempts for this booking</h3>
                <div className="table-wrap">
                  <table className="table table-compact">
                    <thead>
                      <tr><th>Reference</th><th>Method</th><th className="num">Amount</th><th>Status</th><th>Created</th></tr>
                    </thead>
                    <tbody>
                      {(booking.payments ?? []).map((p) => (
                        <tr key={p.id}>
                          <td className="mono small">{p.reference}</td>
                          <td>{paymentModeLabel(p.method, p.provider)}</td>
                          <td className="num">{formatMoney(p.amount, p.currency)}</td>
                          <td><StatusBadge status={p.status} kind="payment" /></td>
                          <td className="small">{formatDateTime(p.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {error ? <ErrorBox error={error} /> : null}
              </div>
            ) : null}
          </div>

          <div className="stack">
            <BookingSummaryColumn booking={booking} />
            <div className="card card-soft">
              <h3>Payment safety</h3>
              <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                <li>Only pay through this page. Never send money directly to a provider or share your M-Pesa PIN or card details in messages.</li>
                <li>Every payment attempt has its own reference. Duplicate provider callbacks are applied once only.</li>
                <li>Amounts come from the booking created by the server; the browser cannot change the amount charged.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Confirmation ------------------------------ */

export function ConfirmationPage({ reference }: { reference: string }) {
  const { user, loading: sessionLoading } = useSession();
  const state = useApi<{ booking: Booking }>(user ? `/api/v1/bookings/${encodeURIComponent(reference)}` : null);
  const booking = state.data?.booking;

  if (sessionLoading) return <div className="page"><div className="container"><Loading label="Checking your session…" /></div></div>;
  if (!user) return signedInCard(`/booking/confirmation/${reference}`, 'Sign in to view your confirmation');
  if (state.loading && !booking) return <div className="page"><div className="container"><Loading label="Loading confirmation…" /></div></div>;
  if (state.error || !booking) {
    const status = state.errorObject?.status;
    const denied = status === 403 || status === 401;
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card">
            <h1>{denied ? 'This confirmation belongs to another account' : 'Confirmation not available'}</h1>
            <p className="muted">
              {denied
                ? 'Sign in as the account that made the booking to see the voucher, tickets and QR codes. If you booked as a guest, use Track a booking with your reference and contact details.'
                : state.error ?? 'We could not load this booking.'}
            </p>
            <div className="row mt-2">
              <Link href={`/signin?next=${encodeURIComponent(`/booking/confirmation/${reference}`)}`} className="btn btn-primary">Sign in as booking owner</Link>
              <Link href="/booking/track" className="btn btn-outline">Track a booking</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const confirmed = ['CONFIRMED', 'COMPLETED'].includes(booking.status);
  const pendingPayment = ['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(booking.status);
  const awaitingHost = booking.status === 'PENDING_HOST';
  const details = selectionDetails(booking);
  const pricing = booking.pricing;
  const voucher = booking.voucher ?? null;
  const tickets = booking.tickets ?? [];
  const history = booking.history ?? [];

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs"><Link href="/account/bookings">My bookings</Link> / {booking.reference}</div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="row-between">
            <div>
              <p className="eyebrow">Booking reference <span className="mono">{booking.reference}</span></p>
              <h1 style={{ margin: '2px 0 6px' }}>
                {confirmed ? (booking.status === 'COMPLETED' ? 'Booking completed' : 'Booking confirmed') : awaitingHost ? 'Booking request received' : pendingPayment ? 'Booking not confirmed yet — payment pending' : `Booking ${booking.status.toLowerCase().replace(/_/g, ' ')}`}
              </h1>
              <p className="muted mb-0">{booking.listing_title} · {verticalLabel(booking.vertical)}{booking.business_name ? ` · ${booking.business_name}` : ''}</p>
            </div>
            <div className="row">
              <StatusBadge status={booking.status} kind="booking" />
              <StatusBadge status={booking.payment_status} kind="payment" />
            </div>
          </div>

          {pendingPayment ? (
            <Alert tone="warn" title="Payment has not been verified">
              This booking is not confirmed. Complete payment before the hold expires.
              <div className="row mt-1">
                <Link href={`/booking/payment/${booking.id}`} className="btn btn-sm btn-primary">Continue to payment</Link>
                <Link href={`/booking/checkout/${booking.id}`} className="btn btn-sm btn-outline">View checkout</Link>
              </div>
            </Alert>
          ) : null}
          {awaitingHost ? (
            <Alert tone="info" title="Waiting for the host">
              {booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER'
                ? 'Your enquiry has been sent. The provider will respond with availability and an invoice if they can host you. No payment is due online.'
                : 'The provider will review your request. If approved, you will be prompted to pay and the booking will be confirmed.'}
            </Alert>
          ) : null}
          {!confirmed && !pendingPayment && !awaitingHost ? (
            <Alert tone="warn" title={`Booking ${booking.status.toLowerCase().replace(/_/g, ' ')}`}>
              This booking is not active. No voucher or ticket is valid for a cancelled, declined or expired booking.
            </Alert>
          ) : null}

          {confirmed ? (
            <div className="row mt-2 no-print">
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / save as PDF</button>
              <Link href={`/account/bookings/${booking.reference}`} className="btn btn-outline">Manage booking</Link>
              <Link href="/booking/track" className="btn btn-ghost">Track booking</Link>
              <Link href={`/listing/${booking.listing_id}`} className="btn btn-ghost">Back to listing</Link>
            </div>
          ) : null}
        </div>

        <div className="split" style={{ alignItems: 'start' }}>
          <div className="stack">
            {confirmed && voucher ? (
              <div className="card">
                <div className="row-between">
                  <div>
                    <p className="eyebrow">Check-in voucher</p>
                    <h2 style={{ margin: '2px 0' }}>{voucher.code}</h2>
                    <div className="small muted">Issued {formatDateTime(voucher.issued_at)} · type {voucher.type.replace(/_/g, ' ').toLowerCase()}</div>
                  </div>
                  <Badge tone="ok">Valid for check-in</Badge>
                </div>
                <div className="split-even mt-2" style={{ alignItems: 'center' }}>
                  <QrImage value={voucher.qr_token} size={190} alt={`Voucher QR code ${voucher.code}`} />
                  <div>
                    <p className="small">Present this QR code at the property or hand the voucher code to staff. The provider scans or enters the code to check you in. Check-in is recorded once; scanning again is rejected.</p>
                    <p className="small muted mb-0">Keep this code private. Anyone with the QR code can attempt to redeem it.</p>
                  </div>
                </div>
              </div>
            ) : null}

            {confirmed && tickets.length > 0 ? (
              <div className="card">
                <p className="eyebrow">Event tickets</p>
                <h2 style={{ margin: '2px 0 10px' }}>{tickets.length} ticket{tickets.length === 1 ? '' : 's'} issued</h2>
                <div className="stack">
                  {tickets.map((t) => (
                    <div key={t.id} className="card-soft">
                      <div className="split-even" style={{ alignItems: 'center' }}>
                        {t.status === 'VOID' ? (
                          <div className="qr-box"><span className="small muted">Ticket void</span></div>
                        ) : (
                          <QrImage value={t.qr_token} size={160} alt={`Ticket QR code ${t.code}`} />
                        )}
                        <div>
                          <div className="row" style={{ gap: 6 }}>
                            <strong className="mono">{t.code}</strong>
                            <StatusBadge status={t.status} />
                          </div>
                          <dl className="kv mt-1">
                            <dt>Attendee</dt>
                            <dd>{t.holder_name || booking.customer_name}</dd>
                            <dt>Issued</dt>
                            <dd>{formatDateTime(t.issued_at)}</dd>
                          </dl>
                          <p className="note mb-0">Each ticket admits one person. Screenshots may not scan — open your account if you need the live QR code.</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {confirmed && !voucher && tickets.length === 0 ? (
              <Alert tone="info" title="Fulfilment document not issued yet">
                The provider or platform team will issue your check-in document for this booking. Check your account bookings for updates.
              </Alert>
            ) : null}

            <div className="card">
              <h2>Booking details</h2>
              <dl className="kv">
                {details.map((d) => (
                  <div key={d.label} style={{ display: 'contents' }}>
                    <dt>{d.label}</dt>
                    <dd>{d.value}</dd>
                  </div>
                ))}
                <dt>Lead guest</dt>
                <dd>{booking.customer_name}</dd>
                <dt>Contact</dt>
                <dd>{booking.customer_email} · {booking.customer_phone}</dd>
                {booking.confirmed_at ? (<><dt>Confirmed</dt><dd>{formatDateTime(booking.confirmed_at)}</dd></>) : null}
              </dl>
              {(booking.items ?? []).length > 0 ? (
                <>
                  <h3 className="mt-2">Items</h3>
                  <div className="table-wrap">
                    <table className="table table-compact">
                      <thead><tr><th>Item</th><th>Details</th><th className="num">Qty</th><th className="num">Total</th></tr></thead>
                      <tbody>
                        {(booking.items ?? []).map((i) => (
                          <tr key={i.id}>
                            <td>{i.name}</td>
                            <td className="small muted">{i.description}</td>
                            <td className="num">{i.quantity}</td>
                            <td className="num">{formatMoney(i.total, booking.currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </div>

            <div className="card">
              <h2>Payments</h2>
              {(booking.payments ?? []).length === 0 ? (
                <p className="muted mb-0">{booking.deposit_policy === 'ENQUIRY' || booking.deposit_policy === 'PAY_LATER' ? 'No online payment is taken for this booking. The provider will invoice the agreed amount.' : 'No payment has been recorded yet.'}</p>
              ) : (
                <div className="table-wrap">
                  <table className="table table-compact">
                    <thead><tr><th>Reference</th><th>Method</th><th className="num">Amount</th><th>Status</th><th>Confirmed</th></tr></thead>
                    <tbody>
                      {(booking.payments ?? []).map((p) => (
                        <tr key={p.id}>
                          <td className="mono small">{p.reference}</td>
                          <td>{paymentModeLabel(p.method, p.provider)}{p.test_mode ? <div><Badge tone="purple">TEST_SIMULATOR</Badge></div> : null}</td>
                          <td className="num">{formatMoney(p.amount, p.currency)}</td>
                          <td><StatusBadge status={p.status} kind="payment" /></td>
                          <td className="small">{p.confirmed_at ? formatDateTime(p.confirmed_at) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {history.length > 0 ? (
              <div className="card">
                <h2>Status history</h2>
                <ul className="timeline">
                  {history.map((h) => (
                    <li key={h.id}>
                      <div className="when">{formatDateTime(h.created_at)} · {h.actor_role ?? 'SYSTEM'}</div>
                      <div>
                        <strong>{h.to_booking_status.replace(/_/g, ' ').toLowerCase()}</strong>
                        {h.to_payment_status ? ` · payment ${h.to_payment_status.replace(/_/g, ' ').toLowerCase()}` : ''}
                        {h.reason ? <div className="small muted">{h.reason}</div> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="stack">
            <div className="card">
              <h3>Price summary</h3>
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
                <dt>Amount paid</dt>
                <dd>{formatMoney(booking.amount_paid, booking.currency)}</dd>
                <dt>Balance</dt>
                <dd><strong>{formatMoney(booking.balance_due, booking.currency)}</strong></dd>
              </dl>
              <p className="note">{depositSummary(booking)}</p>
              {booking.coupon_code ? <p className="note mb-0">Coupon applied: <strong>{booking.coupon_code}</strong>.</p> : null}
            </div>
            <div className="card card-soft">
              <h3>Need to change something?</h3>
              <p className="small muted">Cancellation terms are set by the provider and shown on the listing. If you cancel a paid booking, any refund is requested and reviewed by the finance team. Refunds are recorded honestly — non-simulator refunds only complete once the payment provider processes them.</p>
              <Link href={`/listing/${booking.listing_id}`} className="btn btn-sm btn-outline">View cancellation policy on the listing</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
