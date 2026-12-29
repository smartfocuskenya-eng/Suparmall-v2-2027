import { randomUUID, randomBytes } from 'node:crypto';
import { all, nowIso, one, run, withTransaction } from '../db';
import { HttpError, conflict, forbidden, notFound, unprocessable } from '../api/errors';
import type { BookingStatus, Payment, PaymentStatus, RefundStatus, SessionUser } from '../types';
import { recordAudit } from '../audit';
import { consumeAllocationsForBooking, releaseExpiredHolds } from '../inventory';
import {
  bookingRow,
  getBookingFull,
  issueVoucherAndTickets,
  mapPaymentRow,
  notifyBooking,
} from '../bookings/service';
import { derivePaymentStatus } from '../booking-lifecycle/state-machine';
import {
  adapterConfigured,
  initiateWithProvider,
  paymentMethods,
  providerForMethod,
  simulateAllowed,
  type AdapterInitResult,
  type PaymentMethodKey,
  type PaymentProviderKey,
} from './adapters';
import { businessIdsForUser } from '../auth/session';
import { round2 } from '../time';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const PLATFORM_COMMISSION_RATE = 8; // percent
export const AGENT_COMMISSION_RATE = 5; // percent

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
}

function payCode(): string {
  return randomBytes(5).toString('hex').toUpperCase();
}

function addHistory(bookingId: string, fromB: string | null, toB: string, fromP: string | null, toP: string | null, actor: { id?: string | null; role?: string | null } | null, reason: string): void {
  run(
    `INSERT INTO booking_status_history (id, booking_id, from_booking_status, to_booking_status, from_payment_status, to_payment_status, actor_id, actor_role, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `bsh_${randomUUID()}`, bookingId, fromB, toB, fromP, toP, actor?.id ?? null, actor?.role ?? 'SYSTEM', reason, nowIso(),
  );
}

function ledger(bookingId: string, paymentId: string | null, refundId: string | null, account: string, direction: 'DEBIT' | 'CREDIT', amount: number, currency: string, description: string): void {
  if (amount <= 0) return;
  run(
    `INSERT INTO ledger_entries (id, booking_id, payment_id, refund_id, account, direction, amount, currency, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `led_${randomUUID()}`, bookingId, paymentId, refundId, account, direction, round2(amount), currency, description, nowIso(),
  );
}

function paymentRowById(id: string): any | null {
  return one<any>('SELECT * FROM payments WHERE id = ? OR reference = ?', id, id);
}

function canPayBooking(booking: any, actor: SessionUser): boolean {
  if (actor.role === 'ADMIN' || actor.role === 'SUPER_ADMIN') return true;
  if (booking.customer_id && booking.customer_id === actor.id) return true;
  if (booking.agent_id === actor.id) return true;
  if (booking.customer_email && booking.customer_email.toLowerCase() === actor.email.toLowerCase()) return true;
  return false;
}

export interface InitiatePaymentInput {
  bookingId: string;
  method: PaymentMethodKey;
  provider?: string | null;
  phone?: string | null;
}

export interface InitiatedPayment {
  payment: Payment;
  instruction: string | null;
  redirectUrl: string | null;
  testMode: boolean;
  methodLabel: string;
  replayed: boolean;
}

/** Starts (or safely reuses) a payment request for the amount currently due on a booking. */
export async function initiatePayment(input: InitiatePaymentInput, actor: SessionUser, requestId?: string): Promise<InitiatedPayment> {
  const method = input.method;
  if (!['MOBILE_MONEY', 'CARD', 'TEST_SIMULATOR'].includes(method)) throw unprocessable('Unsupported payment method.');
  const provider: PaymentProviderKey = providerForMethod(method, input.provider);
  const info = paymentMethods().find((m) => m.provider === provider);
  if (!adapterConfigured(provider) || !info?.available) {
    throw new HttpError(503, 'PROVIDER_NOT_CONFIGURED', info?.reason ?? `${provider} is not configured in this environment (BLOCKED BY PROVIDER).`);
  }

  releaseExpiredHolds();
  const booking = bookingRow(input.bookingId);
  if (!booking) throw notFound('Booking not found.');
  if (!canPayBooking(booking, actor)) throw forbidden('You cannot pay for this booking.');
  if (booking.status === 'EXPIRED' || booking.status === 'CANCELLED' || booking.status === 'DECLINED' || booking.status === 'REFUND_PENDING' || booking.status === 'REFUNDED' || booking.status === 'COMPLETED' || booking.status === 'NO_SHOW') {
    throw conflict(`This booking cannot be paid in its current status (${booking.status}).`);
  }
  if (booking.hold_expires_at && new Date(booking.hold_expires_at).getTime() < Date.now()) {
    throw conflict('The 15-minute payment hold for this booking has expired. Please start a new booking.');
  }
  if (booking.status === 'PENDING_HOST') throw conflict('This booking is still awaiting host approval. You can pay once the host approves it.');
  if (booking.status === 'CONFIRMED' && Number(booking.balance_due) <= 0.005) throw conflict('This booking is already paid in full.');

  const amountPaid = Number(booking.amount_paid ?? 0);
  const depositDue = Number(booking.deposit_due ?? 0);
  const amountDue = round2(amountPaid + 0.005 < depositDue ? depositDue - amountPaid : Math.max(0, Number(booking.balance_due ?? 0)));
  if (amountDue <= 0) throw conflict('No payment is required for this booking.');

  // Reuse an in-flight payment for the same booking and amount instead of double-charging.
  const pending = one<any>(`SELECT * FROM payments WHERE booking_id = ? AND amount = ? AND status IN ('PENDING','PROCESSING') ORDER BY created_at DESC LIMIT 1`, booking.id, amountDue);
  if (pending) {
    return {
      payment: { ...mapPaymentRow(pending), test_mode: pending.provider === 'simulator', instruction: pending.provider === 'simulator' ? 'TEST SIMULATOR — no real money moves. Complete or fail this payment from the payment page.' : pending.provider === 'mpesa' ? 'Check your phone and enter your M-Pesa PIN. The booking confirms only after a verified callback.' : 'Complete the card payment on the hosted checkout.' },
      instruction: pending.provider === 'simulator' ? 'TEST SIMULATOR — no real money moves. Complete or fail this payment from the payment page.' : pending.provider === 'mpesa' ? 'Check your phone and enter your M-Pesa PIN. The booking confirms only after a verified callback.' : 'Complete the card payment on the hosted checkout.',
      redirectUrl: null,
      testMode: pending.provider === 'simulator',
      methodLabel: info.label,
      replayed: true,
    };
  }

  // If the user asks for the same simulator flow again after abandoning a different payment, cancel stale pending rows.
  const now = nowIso();
  const paymentId = `pay_${randomUUID()}`;
  const reference = `PAY-${payCode()}`;

  withTransaction(() => {
    // Cancel older in-flight attempts for this booking; they can never be applied once superseded.
    run(`UPDATE payments SET status = 'CANCELLED', updated_at = ?, failure_reason = 'Superseded by a newer payment attempt' WHERE booking_id = ? AND status IN ('PENDING','PROCESSING')`, now, booking.id);
    run(
      `INSERT INTO payments (id, booking_id, reference, provider, method, phone, amount, currency, status, requested_amount, reconciliation_status, initiated_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, 'UNRECONCILED', ?, ?, ?)`,
      paymentId, booking.id, reference, provider, method, input.phone ?? (provider === 'mpesa' ? booking.customer_phone : null), amountDue, booking.currency, amountDue, now, now, now,
    );
    const nextBookingStatus: BookingStatus = booking.status === 'PENDING_PAYMENT' ? 'PAYMENT_PROCESSING' : booking.status;
    const nextPaymentStatus: PaymentStatus = amountPaid <= 0 ? 'PENDING' : booking.payment_status;
    run(`UPDATE bookings SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?`, nextBookingStatus, nextPaymentStatus, now, booking.id);
    if (nextBookingStatus !== booking.status) {
      addHistory(booking.id, booking.status, nextBookingStatus, booking.payment_status, nextPaymentStatus, { id: actor.id, role: actor.role }, `${info.label} payment initiated (${provider === 'simulator' ? 'TEST_SIMULATOR' : provider})`);
    }
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'PAYMENT_INITIATED', entityType: 'payment', entityId: paymentId,
      summary: `Payment ${reference} initiated for booking ${booking.reference} (${info.label}, ${booking.currency} ${amountDue})`,
      after: { provider, method, amount: amountDue, currency: booking.currency, status: 'PENDING' }, requestId: requestId ?? null,
    });
    // Bind guest bookings to the paying account so they appear in "My bookings".
    if (!booking.customer_id) run(`UPDATE bookings SET customer_id = COALESCE(customer_id, ?) WHERE id = ?`, actor.id, booking.id);
  });

  let init: AdapterInitResult;
  try {
    init = await initiateWithProvider(provider, {
      paymentId, reference, amount: amountDue, currency: booking.currency, phone: input.phone ?? booking.customer_phone,
      description: `Suparmall ${booking.reference}`, bookingReference: booking.reference,
      callbackUrl: `${appUrl()}/api/v1/payments/callbacks/${provider}`, appUrl: appUrl(),
    });
  } catch (err) {
    // Provider refused or is unreachable: never leave the payment looking in-flight.
    const reason = err instanceof Error ? err.message : 'Provider error';
    withTransaction(() => {
      const failedAt = nowIso();
      run(`UPDATE payments SET status = 'FAILED', failure_code = 'INITIATION_FAILED', failure_reason = ?, updated_at = ? WHERE id = ?`, reason, failedAt, paymentId);
      const b = bookingRow(booking.id);
      if (b && ['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status)) {
        const ps: PaymentStatus = Number(b.amount_paid ?? 0) <= 0 ? 'FAILED' : b.payment_status;
        run(`UPDATE bookings SET status = 'PENDING_PAYMENT', payment_status = ?, updated_at = ? WHERE id = ?`, ps, failedAt, b.id);
        addHistory(b.id, b.status, 'PENDING_PAYMENT', b.payment_status, ps, { id: actor.id, role: actor.role }, `Payment initiation failed: ${reason}`);
      }
      recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'PAYMENT_INITIATION_FAILED', entityType: 'payment', entityId: paymentId, summary: `Payment ${reference} failed to start: ${reason}` });
    });
    throw err;
  }

  run(
    `UPDATE payments SET provider_checkout_id = ?, raw_summary = ?, updated_at = ? WHERE id = ?`,
    init.providerCheckoutId, JSON.stringify(init.rawSummary ?? {}), nowIso(), paymentId,
  );
  const payment = mapPaymentRow(paymentRowById(paymentId)) as Payment;
  return {
    payment: { ...payment, test_mode: provider === 'simulator', instruction: init.instruction, redirect_url: init.redirectUrl ?? null },
    instruction: init.instruction,
    redirectUrl: init.redirectUrl ?? null,
    testMode: provider === 'simulator',
    methodLabel: info.label,
    replayed: false,
  };
}

export interface NormalisedPaymentEvent {
  provider: string;
  eventId: string;
  eventType: string;
  signatureValid: boolean;
  /** Our payment reference or provider checkout id. */
  paymentReference?: string | null;
  providerCheckoutId?: string | null;
  outcome: 'SUCCESS' | 'FAILED' | 'PENDING';
  amount?: number | null;
  currency?: string | null;
  providerTxId?: string | null;
  failureReason?: string | null;
  rawSummary?: string;
}

export interface PaymentEventResult {
  result: 'PROCESSED' | 'DUPLICATE' | 'UNMATCHED' | 'MISMATCH' | 'REJECTED' | 'IGNORED';
  paymentId?: string;
  bookingId?: string;
  bookingReference?: string;
  message: string;
  paymentStatus?: string;
  bookingStatus?: string;
  notify?: { bookingId: string; template: string };
}

/**
 * Applies a provider or simulator payment event exactly once.
 * Callbacks are authenticated by the caller (signature check for card webhooks,
 * checkout-id match for Daraja); the event log enforces idempotency.
 */
export function processPaymentEvent(event: NormalisedPaymentEvent): PaymentEventResult {
  const result = withTransaction<PaymentEventResult>(() => {
    const now = nowIso();
    if (!event.signatureValid) {
      run(
        `INSERT OR IGNORE INTO payment_events (id, payment_id, provider, event_id, event_type, signature_valid, payload_summary, result, processed, created_at)
         VALUES (?, NULL, ?, ?, ?, 0, ?, 'REJECTED_SIGNATURE', 0, ?)`,
        `pev_${randomUUID()}`, event.provider, event.eventId, event.eventType, (event.rawSummary ?? '').slice(0, 4000), now,
      );
      recordAudit({ actorRole: 'SYSTEM', action: 'PAYMENT_EVENT_REJECTED', entityType: 'payment_event', entityId: event.eventId, summary: `Rejected ${event.provider} event with invalid signature` });
      return { result: 'REJECTED', message: 'Event signature verification failed.' };
    }

    // Resolve the payment from our reference or the provider checkout id.
    let payment: any = null;
    if (event.providerCheckoutId) payment = one<any>('SELECT * FROM payments WHERE provider_checkout_id = ?', event.providerCheckoutId);
    if (!payment && event.paymentReference) payment = one<any>('SELECT * FROM payments WHERE reference = ?', event.paymentReference);
    if (!payment && event.providerCheckoutId) payment = one<any>('SELECT * FROM payments WHERE reference = ?', event.providerCheckoutId);

    if (!payment) {
      run(
        `INSERT OR IGNORE INTO payment_events (id, payment_id, provider, event_id, event_type, signature_valid, payload_summary, result, processed, created_at)
         VALUES (?, NULL, ?, ?, ?, 1, ?, 'UNMATCHED', 0, ?)`,
        `pev_${randomUUID()}`, event.provider, event.eventId, event.eventType, (event.rawSummary ?? '').slice(0, 4000), now,
      );
      recordAudit({ actorRole: 'SYSTEM', action: 'PAYMENT_EVENT_UNMATCHED', entityType: 'payment_event', entityId: event.eventId, summary: `Unmatched ${event.provider} event ${event.eventId}` });
      return { result: 'UNMATCHED', message: 'No Suparmall payment matches this provider event. Flagged for finance review.' };
    }

    const existing = one<any>('SELECT * FROM payment_events WHERE provider = ? AND event_id = ?', event.provider, event.eventId);
    if (existing) {
      run(`UPDATE payment_events SET result = 'DUPLICATE_IGNORED' WHERE id = ? AND result NOT LIKE '%MISMATCH%'`, existing.id);
      recordAudit({ actorRole: 'SYSTEM', action: 'PAYMENT_EVENT_DUPLICATE', entityType: 'payment', entityId: payment.id, summary: `Duplicate ${event.provider} event ${event.eventId} ignored for payment ${payment.reference}` });
      return { result: 'DUPLICATE', paymentId: payment.id, bookingId: payment.booking_id, message: 'Duplicate callback ignored — payment was already processed once.' };
    }

    const eventRowId = `pev_${randomUUID()}`;
    run(
      `INSERT INTO payment_events (id, payment_id, provider, event_id, event_type, signature_valid, payload_summary, result, processed, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, 'RECEIVED', 0, ?)`,
      eventRowId, payment.id, event.provider, event.eventId, event.eventType, (event.rawSummary ?? '').slice(0, 4000), now,
    );

    if (payment.provider !== event.provider) {
      run(`UPDATE payment_events SET result = 'PROVIDER_MISMATCH' WHERE id = ?`, eventRowId);
      return { result: 'REJECTED', paymentId: payment.id, message: 'Event provider does not match the payment provider.' };
    }

    const booking = bookingRow(payment.booking_id);
    if (!booking) {
      run(`UPDATE payment_events SET result = 'BOOKING_MISSING' WHERE id = ?`, eventRowId);
      return { result: 'UNMATCHED', paymentId: payment.id, message: 'Payment has no matching booking.' };
    }

    const alreadyPaid = ['PAID', 'PARTIALLY_PAID'].includes(payment.status);
    const inFinal = alreadyPaid || ['REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED'].includes(payment.status) || ['CANCELLED', 'TIMED_OUT'].includes(payment.status);

    if (event.outcome === 'PENDING') {
      run(`UPDATE payment_events SET result = 'PENDING_ACKNOWLEDGED', processed = 0 WHERE id = ?`, eventRowId);
      return { result: 'IGNORED', paymentId: payment.id, bookingId: booking.id, message: 'Provider reports the payment as pending; no state changed.' };
    }

    if (event.outcome === 'FAILED') {
      if (alreadyPaid) {
        run(`UPDATE payment_events SET result = 'IGNORED_ALREADY_PAID', processed = 1 WHERE id = ?`, eventRowId);
        return { result: 'IGNORED', paymentId: payment.id, bookingId: booking.id, message: 'Failure event ignored — payment is already verified as paid.' };
      }
      if (inFinal) {
        run(`UPDATE payment_events SET result = 'DUPLICATE_IGNORED', processed = 1 WHERE id = ?`, eventRowId);
        return { result: 'DUPLICATE', paymentId: payment.id, bookingId: booking.id, message: 'Payment is already in a final state; failure event ignored.' };
      }
      run(
        `UPDATE payments SET status = 'FAILED', failure_code = 'PROVIDER_DECLINED', failure_reason = ?, updated_at = ? WHERE id = ?`,
        event.failureReason ?? 'Payment was declined or failed at the provider', now, payment.id,
      );
      run(`UPDATE payment_events SET result = 'PROCESSED_FAILED', processed = 1 WHERE id = ?`, eventRowId);
      const paidSoFar = Number(booking.amount_paid ?? 0);
      const nextPayStatus: PaymentStatus = paidSoFar <= 0 ? 'FAILED' : (booking.payment_status as PaymentStatus);
      const nextBookingStatus: BookingStatus = booking.status === 'PAYMENT_PROCESSING' ? 'PENDING_PAYMENT' : booking.status;
      run(`UPDATE bookings SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?`, nextBookingStatus, nextPayStatus, now, booking.id);
      addHistory(booking.id, booking.status, nextBookingStatus, booking.payment_status, nextPayStatus, { id: null, role: 'SYSTEM' }, `Payment failed: ${event.failureReason ?? 'declined'}`);
      recordAudit({ actorRole: 'SYSTEM', action: 'PAYMENT_FAILED', entityType: 'payment', entityId: payment.id, summary: `Payment ${payment.reference} failed for booking ${booking.reference}: ${event.failureReason ?? 'declined'}`, after: { status: 'FAILED' } });
      return { result: 'PROCESSED', paymentId: payment.id, bookingId: booking.id, bookingReference: booking.reference, paymentStatus: 'FAILED', bookingStatus: nextBookingStatus, message: 'Payment failed. The booking is not confirmed; inventory is held only until the hold expires.', notify: { bookingId: booking.id, template: 'payment_failed' } };
    }

    // outcome === SUCCESS
    if (alreadyPaid) {
      run(`UPDATE payment_events SET result = 'DUPLICATE_IGNORED', processed = 1 WHERE id = ?`, eventRowId);
      recordAudit({ actorRole: 'SYSTEM', action: 'PAYMENT_EVENT_DUPLICATE', entityType: 'payment', entityId: payment.id, summary: `Duplicate success event ${event.eventId} for already-paid payment ${payment.reference}` });
      return { result: 'DUPLICATE', paymentId: payment.id, bookingId: booking.id, message: 'Duplicate success callback ignored — payment was already applied once.' };
    }
    if (inFinal) {
      run(`UPDATE payment_events SET result = 'IGNORED_FINAL_STATE', processed = 1 WHERE id = ?`, eventRowId);
      return { result: 'IGNORED', paymentId: payment.id, bookingId: booking.id, message: `Payment is in final state ${payment.status}; success event ignored.` };
    }

    // Amount + currency must match exactly what we asked the provider to collect.
    const received = event.amount === null || event.amount === undefined ? NaN : Number(event.amount);
    if (!Number.isFinite(received) || Math.abs(received - Number(payment.amount)) > 0.005 || (event.currency && event.currency.toUpperCase() !== String(payment.currency).toUpperCase())) {
      run(`UPDATE payment_events SET result = 'AMOUNT_CURRENCY_MISMATCH' WHERE id = ?`, eventRowId);
      run(`UPDATE payments SET reconciliation_status = 'MISMATCH', failure_reason = ?, updated_at = ? WHERE id = ?`,
        `Callback amount/currency mismatch: expected ${payment.currency} ${payment.amount}, received ${event.currency ?? '?'} ${event.amount ?? '?'}`, now, payment.id);
      recordAudit({
        actorRole: 'SYSTEM', action: 'PAYMENT_MISMATCH', entityType: 'payment', entityId: payment.id,
        summary: `Amount/currency mismatch on ${payment.reference}: expected ${payment.currency} ${payment.amount}, got ${event.currency} ${event.amount}`,
        after: { result: 'MISMATCH' },
      });
      return { result: 'MISMATCH', paymentId: payment.id, bookingId: booking.id, message: 'Callback amount or currency does not match the payment request. Flagged for finance review; booking was not changed.' };
    }

    const confirmedAt = now;
    const txId = event.providerTxId || `TX-${payCode()}`;
    run(
      `UPDATE payments SET status = 'PAID', received_amount = ?, provider_tx_id = ?, confirmed_at = ?, reconciliation_status = 'RECONCILED', failure_code = NULL, failure_reason = NULL, updated_at = ? WHERE id = ? AND status NOT IN ('PAID','PARTIALLY_PAID','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED')`,
      received, txId, confirmedAt, now, payment.id,
    );
    run(`UPDATE payment_events SET result = 'PROCESSED_SUCCESS', processed = 1 WHERE id = ?`, eventRowId);

    const amount = round2(received);
    const currency = String(payment.currency);
    const platformCommission = round2((amount * PLATFORM_COMMISSION_RATE) / 100);
    const agentCommission = booking.agent_id ? round2((amount * AGENT_COMMISSION_RATE) / 100) : 0;
    const providerShare = round2(amount - platformCommission - agentCommission);

    // Ledger: money received from the gateway, split into payable buckets.
    ledger(booking.id, payment.id, null, 'GATEWAY_CLEARING', 'CREDIT', amount, currency, `Verified ${event.provider === 'simulator' ? 'TEST_SIMULATOR' : event.provider} payment ${payment.reference}`);
    ledger(booking.id, payment.id, null, 'PROVIDER_PAYABLE', 'DEBIT', providerShare, currency, 'Amount payable to provider (after commissions)');
    ledger(booking.id, payment.id, null, 'PLATFORM_REVENUE', 'DEBIT', platformCommission, currency, `Platform commission (${PLATFORM_COMMISSION_RATE}%)`);
    if (agentCommission > 0) ledger(booking.id, payment.id, null, 'AGENT_PAYABLE', 'DEBIT', agentCommission, currency, `Agent commission (${AGENT_COMMISSION_RATE}%)`);

    run(
      `INSERT INTO commissions (id, booking_id, owner_type, owner_id, base_amount, rate, amount, currency, status, created_at, updated_at) VALUES (?, ?, 'PLATFORM', 'platform', ?, ?, ?, ?, 'PENDING', ?, ?)`,
      `com_${randomUUID()}`, booking.id, amount, PLATFORM_COMMISSION_RATE, platformCommission, currency, now, now,
    );
    if (agentCommission > 0 && booking.agent_id) {
      run(
        `INSERT INTO commissions (id, booking_id, owner_type, owner_id, base_amount, rate, amount, currency, status, created_at, updated_at) VALUES (?, ?, 'AGENT', ?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
        `com_${randomUUID()}`, booking.id, booking.agent_id, amount, AGENT_COMMISSION_RATE, agentCommission, currency, now, now,
      );
    }

    const amountPaid = round2(Number(booking.amount_paid ?? 0) + amount);
    const total = Number(booking.total ?? 0);
    const balanceDue = round2(Math.max(0, total - amountPaid));
    const paymentStatus = derivePaymentStatus(total, amountPaid);
    const depositDue = Number(booking.deposit_due ?? 0);

    let nextStatus: BookingStatus = booking.status;
    let confirmedAtValue: string | null = booking.confirmed_at;
    let holdExpiresAt: string | null = booking.hold_expires_at;
    let notifyTemplate: string | undefined;

    if (booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING') {
      if (amountPaid + 0.005 >= depositDue) {
        nextStatus = 'CONFIRMED';
        confirmedAtValue = confirmedAt;
        holdExpiresAt = null;
        notifyTemplate = 'booking_confirmation';
      } else {
        nextStatus = 'PENDING_PAYMENT'; // partial payment received; hold remains until it expires
        notifyTemplate = 'payment_received';
      }
    } else if (booking.status === 'CONFIRMED') {
      notifyTemplate = 'payment_received';
    }

    run(
      `UPDATE bookings SET status = ?, payment_status = ?, amount_paid = ?, balance_due = ?, confirmed_at = ?, hold_expires_at = ?, updated_at = ? WHERE id = ?`,
      nextStatus, paymentStatus, amountPaid, balanceDue, confirmedAtValue, holdExpiresAt, now, booking.id,
    );

    if (nextStatus === 'CONFIRMED' && (booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING')) {
      consumeAllocationsForBooking(booking.id);
      issueVoucherAndTickets(booking.id);
    }

    addHistory(
      booking.id, booking.status, nextStatus, booking.payment_status, paymentStatus, { id: null, role: 'SYSTEM' },
      event.provider === 'simulator'
        ? `TEST_SIMULATOR payment verified (${currency} ${amount})`
        : `Verified ${event.provider} payment ${txId} (${currency} ${amount})`,
    );
    recordAudit({
      actorRole: 'SYSTEM', action: 'PAYMENT_CONFIRMED', entityType: 'payment', entityId: payment.id,
      summary: `Payment ${payment.reference} verified as paid (${currency} ${amount}, tx ${txId})`,
      before: { paymentStatus: payment.status, bookingStatus: booking.status }, after: { paymentStatus: 'PAID', bookingStatus: nextStatus, amountPaid, balanceDue },
    });

    return {
      result: 'PROCESSED', paymentId: payment.id, bookingId: booking.id, bookingReference: booking.reference,
      paymentStatus, bookingStatus: nextStatus,
      message: nextStatus === 'CONFIRMED' && notifyTemplate === 'booking_confirmation'
        ? 'Payment verified. The booking is confirmed and the voucher/tickets have been issued.'
        : 'Payment verified and recorded against the booking.',
      notify: notifyTemplate ? { bookingId: booking.id, template: notifyTemplate } : undefined,
    };
  });

  return result;
}

/** Runs a payment event and sends any resulting customer notification after commit. */
export async function processPaymentEventAndNotify(event: NormalisedPaymentEvent): Promise<PaymentEventResult> {
  const res = processPaymentEvent(event);
  if (res.notify) await notifyBooking(res.notify.bookingId, res.notify.template);
  return res;
}

/** TEST_SIMULATOR completion/failure. Refuses to run when test mode is off or the payment is not a simulator payment. */
export async function simulatePayment(paymentId: string, outcome: 'SUCCESS' | 'FAILED', actor: SessionUser): Promise<PaymentEventResult> {
  if (!simulateAllowed()) throw forbidden('The test simulator is disabled in this environment.');
  const payment = paymentRowById(paymentId);
  if (!payment) throw notFound('Payment not found.');
  if (payment.provider !== 'simulator') throw unprocessable('Only TEST_SIMULATOR payments can be simulated. Real provider payments must be confirmed by their verified callback.');
  const booking = bookingRow(payment.booking_id);
  if (!booking) throw notFound('Booking not found.');
  if (!canPayBooking(booking, actor) && !businessIdsForUser(actor.id).includes(booking.business_id) && !['ADMIN', 'SUPER_ADMIN'].includes(actor.role)) {
    throw forbidden('You cannot simulate this payment.');
  }
  const success = outcome === 'SUCCESS';
  const res = await processPaymentEventAndNotify({
    provider: 'simulator',
    eventId: `SIM-${payment.id}-${outcome}`,
    eventType: success ? 'simulator.success' : 'simulator.failed',
    signatureValid: true,
    paymentReference: payment.reference,
    providerCheckoutId: payment.provider_checkout_id,
    outcome,
    amount: success ? payment.amount : null,
    currency: success ? payment.currency : null,
    providerTxId: success ? `SIM-TX-${payCode()}` : null,
    failureReason: success ? null : 'Declined in TEST_SIMULATOR',
    rawSummary: JSON.stringify({ simulated: true, outcome, by: actor.id }),
  });
  recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'SIMULATED_PAYMENT_EVENT', entityType: 'payment', entityId: payment.id, summary: `TEST_SIMULATOR ${outcome} triggered by ${actor.email}: ${res.result}`, after: { result: res.result } });
  return res;
}

/** Fetches a payment with its booking for an authorised viewer. */
export function getPaymentForActor(paymentId: string, actor: SessionUser): { payment: Payment; booking: ReturnType<typeof getBookingFull>; methodInfo: ReturnType<typeof paymentMethods>[number] | undefined } {
  const row = paymentRowById(paymentId);
  if (!row) throw notFound('Payment not found.');
  const booking = getBookingFull(row.booking_id);
  if (!booking) throw notFound('Booking not found.');
  const allowed =
    ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'].includes(actor.role) ||
    (actor.role === 'PROVIDER_OWNER' || actor.role === 'PROVIDER_STAFF' ? businessIdsForUser(actor.id).includes(booking.business_id) : false) ||
    booking.customer_id === actor.id || booking.agent_id === actor.id || booking.customer_email.toLowerCase() === actor.email.toLowerCase();
  if (!allowed) throw forbidden('You cannot view this payment.');
  const payment = { ...mapPaymentRow(row), test_mode: row.provider === 'simulator' } as Payment;
  return { payment, booking, methodInfo: paymentMethods().find((m) => m.provider === row.provider) };
}

/* --------------------------------- Refunds -------------------------------- */

function completedRefundTotal(paymentId: string): number {
  const row = one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE payment_id = ? AND status = 'COMPLETED'`, paymentId);
  return round2(Number(row?.total ?? 0));
}

function pendingRefundTotal(paymentId: string): number {
  const row = one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE payment_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING')`, paymentId);
  return round2(Number(row?.total ?? 0));
}

function mapRefund(row: any) {
  return { ...row } as {
    id: string; payment_id: string; booking_id: string; amount: number; currency: string; reason: string; requested_by: string | null;
    approved_by: string | null; status: RefundStatus; provider_refund_id: string | null; failure_reason: string | null;
    created_at: string; updated_at: string; completed_at: string | null;
  };
}

function syncPaymentAndBookingAfterRefund(paymentId: string, bookingId: string, actor: { id?: string | null; role?: string | null } | null, reason: string): void {
  const now = nowIso();
  const payment = one<any>('SELECT * FROM payments WHERE id = ?', paymentId);
  if (!payment) return;
  const refunded = completedRefundTotal(paymentId);
  const pending = pendingRefundTotal(paymentId);
  const paymentStatus: PaymentStatus = pending > 0 ? 'REFUND_PENDING' : refunded + 0.005 >= Number(payment.amount) ? 'REFUNDED' : refunded > 0 ? 'PARTIALLY_REFUNDED' : 'PAID';
  run(`UPDATE payments SET status = ?, updated_at = ? WHERE id = ?`, paymentStatus, now, paymentId);

  const booking = bookingRow(bookingId);
  if (!booking) return;
  const paid = Number(booking.amount_paid ?? 0);
  const bookingRefunded = round2(Number(one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE booking_id = ? AND status = 'COMPLETED'`, bookingId)?.total ?? 0));
  const bookingPending = round2(Number(one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE booking_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING')`, bookingId)?.total ?? 0));
  let nextBookingStatus: BookingStatus = booking.status;
  let nextPaymentStatus: PaymentStatus = paymentStatus;
  if (bookingPending > 0) {
    nextBookingStatus = 'REFUND_PENDING';
    nextPaymentStatus = 'REFUND_PENDING';
  } else if (bookingRefunded > 0) {
    if (bookingRefunded + 0.005 >= paid) { nextBookingStatus = 'REFUNDED'; nextPaymentStatus = 'REFUNDED'; }
    else { nextBookingStatus = 'PARTIALLY_REFUNDED'; nextPaymentStatus = 'PARTIALLY_REFUNDED'; }
  } else if (booking.status === 'REFUND_PENDING') {
    nextBookingStatus = booking.cancelled_at ? 'CANCELLED' : booking.completed_at ? 'COMPLETED' : 'CONFIRMED';
    nextPaymentStatus = 'PAID';
  }
  run(`UPDATE bookings SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?`, nextBookingStatus, nextPaymentStatus, now, bookingId);
  if (nextBookingStatus !== booking.status || nextPaymentStatus !== booking.payment_status) {
    addHistory(bookingId, booking.status, nextBookingStatus, booking.payment_status, nextPaymentStatus, actor, reason);
  }
}

export function listRefunds(params: { scope: 'mine' | 'provider' | 'all'; user: SessionUser; status?: string | null; bookingId?: string | null }): any[] {
  const where: string[] = ['1=1'];
  const args: string[] = [];
  if (params.scope === 'mine') {
    where.push('b.customer_id = ?');
    args.push(params.user.id);
  } else if (params.scope === 'provider') {
    const ids = businessIdsForUser(params.user.id);
    if (ids.length === 0) return [];
    where.push(`b.business_id IN (${ids.map(() => '?').join(',')})`);
    args.push(...ids);
  }
  if (params.status) { where.push('r.status = ?'); args.push(params.status); }
  if (params.bookingId) { where.push('r.booking_id = ?'); args.push(params.bookingId); }
  const rows = all<any>(
    `SELECT r.*, b.reference AS booking_reference, b.customer_name, b.listing_id, l.title AS listing_title, p.provider AS payment_provider, p.reference AS payment_reference
     FROM refunds r JOIN bookings b ON b.id = r.booking_id JOIN listings l ON l.id = b.listing_id JOIN payments p ON p.id = r.payment_id
     WHERE ${where.join(' AND ')} ORDER BY r.created_at DESC`,
    ...args,
  );
  return rows.map(mapRefund);
}

export interface RequestRefundInput {
  bookingId: string;
  amount?: number | null;
  reason: string;
}

/** Requests a refund against verified paid transactions. Never creates a fake payment row. */
export async function requestRefund(input: RequestRefundInput, actor: SessionUser, requestId?: string): Promise<{ refunds: ReturnType<typeof mapRefund>[] }> {
  const booking = bookingRow(input.bookingId);
  if (!booking) throw notFound('Booking not found.');
  const allowed =
    ['ADMIN', 'SUPER_ADMIN', 'FINANCE'].includes(actor.role) ||
    (actor.role === 'PROVIDER_OWNER' || actor.role === 'PROVIDER_STAFF' ? businessIdsForUser(actor.id).includes(booking.business_id) : false) ||
    booking.customer_id === actor.id || booking.agent_id === actor.id || booking.customer_email.toLowerCase() === actor.email.toLowerCase();
  if (!allowed) throw forbidden('You cannot request a refund for this booking.');
  const paid = round2(Number(booking.amount_paid ?? 0));
  if (paid <= 0) throw conflict('No verified payment has been received for this booking.');
  const activeTotal = round2(Number(one<{ total: number | null }>(`SELECT SUM(amount) AS total FROM refunds WHERE booking_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING','COMPLETED')`, booking.id)?.total ?? 0));
  const refundable = round2(Math.max(0, paid - activeTotal));
  if (refundable <= 0) throw conflict('The full paid amount already has a refund requested or completed.');
  const requested = input.amount === undefined || input.amount === null ? refundable : round2(Number(input.amount));
  if (!Number.isFinite(requested) || requested <= 0) throw unprocessable('Refund amount must be greater than zero.');
  if (requested > refundable + 0.005) throw unprocessable(`Refund amount exceeds the refundable balance (${booking.currency} ${refundable.toLocaleString('en-KE')}).`);
  const reason = String(input.reason ?? '').trim();
  if (reason.length < 3) throw unprocessable('Enter a reason for the refund request.');

  const created: any[] = [];
  withTransaction(() => {
    const now = nowIso();
    const payments = all<any>(`SELECT * FROM payments WHERE booking_id = ? AND status IN ('PAID','PARTIALLY_REFUNDED') ORDER BY confirmed_at`, booking.id);
    let remaining = requested;
    for (const payment of payments) {
      if (remaining <= 0.005) break;
      const available = round2(Number(payment.amount) - completedRefundTotal(payment.id) - pendingRefundTotal(payment.id));
      if (available <= 0.005) continue;
      const chunk = round2(Math.min(remaining, available));
      const id = `rfd_${randomUUID()}`;
      run(
        `INSERT INTO refunds (id, payment_id, booking_id, amount, currency, reason, requested_by, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'REQUESTED', ?, ?)`,
        id, payment.id, booking.id, chunk, payment.currency, reason, actor.id, now, now,
      );
      run(`UPDATE payments SET status = 'REFUND_PENDING', updated_at = ? WHERE id = ? AND status IN ('PAID','PARTIALLY_REFUNDED')`, now, payment.id);
      created.push(one<any>('SELECT * FROM refunds WHERE id = ?', id));
      remaining = round2(remaining - chunk);
    }
    if (created.length === 0) throw conflict('No refundable payment was found for this booking.');
    const beforeStatus = booking.status;
    run(`UPDATE bookings SET status = 'REFUND_PENDING', payment_status = 'REFUND_PENDING', updated_at = ? WHERE id = ?`, now, booking.id);
    addHistory(booking.id, beforeStatus, 'REFUND_PENDING', booking.payment_status, 'REFUND_PENDING', { id: actor.id, role: actor.role }, `Refund requested: ${reason}`);
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'REFUND_REQUESTED', entityType: 'booking', entityId: booking.id,
      summary: `Refund of ${booking.currency} ${requested.toLocaleString('en-KE')} requested for booking ${booking.reference}: ${reason}`,
      after: { refundedRequested: requested, currency: booking.currency }, requestId: requestId ?? null,
    });
  });
  await notifyBooking(booking.id, 'refund_update');
  return { refunds: created.map(mapRefund) };
}

export async function approveRefund(refundId: string, actor: SessionUser, note?: string): Promise<ReturnType<typeof mapRefund>> {
  const row = one<any>('SELECT * FROM refunds WHERE id = ?', refundId);
  if (!row) throw notFound('Refund not found.');
  if (row.status !== 'REQUESTED') throw conflict(`Only requested refunds can be approved (current: ${row.status}).`);
  const now = nowIso();
  run(`UPDATE refunds SET status = 'APPROVED', approved_by = ?, updated_at = ? WHERE id = ? AND status = 'REQUESTED'`, actor.id, now, refundId);
  recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'REFUND_APPROVED', entityType: 'refund', entityId: refundId, summary: `Refund ${refundId} approved${note ? `: ${note}` : ''}`, before: { status: 'REQUESTED' }, after: { status: 'APPROVED' } });
  return mapRefund(one<any>('SELECT * FROM refunds WHERE id = ?', refundId));
}

export async function rejectRefund(refundId: string, actor: SessionUser, reason: string): Promise<ReturnType<typeof mapRefund>> {
  const row = one<any>('SELECT * FROM refunds WHERE id = ?', refundId);
  if (!row) throw notFound('Refund not found.');
  if (!['REQUESTED', 'APPROVED'].includes(row.status)) throw conflict(`Only requested or approved refunds can be rejected (current: ${row.status}).`);
  const now = nowIso();
  run(`UPDATE refunds SET status = 'REJECTED', failure_reason = ?, updated_at = ? WHERE id = ?`, `Rejected: ${reason || 'no reason given'}`, now, refundId);
  syncPaymentAndBookingAfterRefund(row.payment_id, row.booking_id, { id: actor.id, role: actor.role }, `Refund rejected: ${reason || 'no reason given'}`);
  recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'REFUND_REJECTED', entityType: 'refund', entityId: refundId, summary: `Refund ${refundId} rejected: ${reason || 'no reason given'}`, before: { status: row.status }, after: { status: 'REJECTED' } });
  await notifyBooking(row.booking_id, 'refund_update');
  return mapRefund(one<any>('SELECT * FROM refunds WHERE id = ?', refundId));
}

/**
 * Executes an approved refund. Simulator-backed payments complete immediately
 * (still labelled TEST_SIMULATOR). Real provider payments are marked FAILED
 * with a clear reason until a provider refund API is connected.
 */
export async function processRefund(refundId: string, actor: SessionUser): Promise<ReturnType<typeof mapRefund>> {
  const row = one<any>('SELECT * FROM refunds WHERE id = ?', refundId);
  if (!row) throw notFound('Refund not found.');
  if (row.status !== 'APPROVED') throw conflict(`Only approved refunds can be processed (current: ${row.status}).`);
  const payment = one<any>('SELECT * FROM payments WHERE id = ?', row.payment_id);
  if (!payment) throw notFound('Original payment not found.');
  const now = nowIso();

  if (payment.provider !== 'simulator') {
    run(`UPDATE refunds SET status = 'FAILED', failure_reason = ?, updated_at = ? WHERE id = ? AND status = 'APPROVED'`,
      `${payment.provider === 'mpesa' ? 'M-Pesa' : 'Card'} refund API is not connected in this build — process the refund in the provider dashboard and reconcile manually.`, now, refundId);
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'REFUND_FAILED', entityType: 'refund', entityId: refundId, summary: `Refund ${refundId} could not be processed automatically — provider refund API not connected`, before: { status: 'APPROVED' }, after: { status: 'FAILED' } });
    syncPaymentAndBookingAfterRefund(row.payment_id, row.booking_id, { id: actor.id, role: actor.role }, 'Refund processing failed — provider refund API not connected');
    return mapRefund(one<any>('SELECT * FROM refunds WHERE id = ?', refundId));
  }

  withTransaction(() => {
    const refundRef = `SIM-REF-${payCode()}`;
    run(`UPDATE refunds SET status = 'COMPLETED', provider_refund_id = ?, completed_at = ?, updated_at = ? WHERE id = ? AND status = 'APPROVED'`, refundRef, now, now, refundId);
    ledger(row.booking_id, row.payment_id, refundId, 'REFUNDS', 'DEBIT', Number(row.amount), row.currency, `Refund ${refundId} (${refundRef}) — TEST_SIMULATOR`);
    ledger(row.booking_id, row.payment_id, refundId, 'GATEWAY_CLEARING', 'CREDIT', Number(row.amount), row.currency, 'Reversal of TEST_SIMULATOR payment');
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'REFUND_COMPLETED', entityType: 'refund', entityId: refundId, summary: `TEST_SIMULATOR refund ${refundRef} completed (${row.currency} ${row.amount})`, before: { status: 'APPROVED' }, after: { status: 'COMPLETED' } });
  });
  syncPaymentAndBookingAfterRefund(row.payment_id, row.booking_id, { id: actor.id, role: actor.role }, 'Refund completed (TEST_SIMULATOR)');
  await notifyBooking(row.booking_id, 'refund_update');
  return mapRefund(one<any>('SELECT * FROM refunds WHERE id = ?', refundId));
}

export { paymentMethods };
