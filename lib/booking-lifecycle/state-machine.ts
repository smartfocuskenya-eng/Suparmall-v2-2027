import { conflict } from '../api/errors';
import type { BookingStatus, PaymentStatus, FulfilmentStatus } from '../types';

/* ---------------------------------------------------------------------------
   Booking, payment, fulfilment and inventory statuses are separate state
   machines. A pending or failed payment never makes a booking CONFIRMED.
--------------------------------------------------------------------------- */

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  DRAFT: ['PENDING_HOST', 'PENDING_PAYMENT', 'DECLINED', 'EXPIRED', 'CANCELLED'],
  PENDING_HOST: ['PENDING_PAYMENT', 'DECLINED', 'EXPIRED', 'CANCELLED'],
  PENDING_PAYMENT: ['PAYMENT_PROCESSING', 'CONFIRMED', 'EXPIRED', 'CANCELLED', 'PENDING_HOST'],
  PAYMENT_PROCESSING: ['PENDING_PAYMENT', 'CONFIRMED', 'EXPIRED', 'PENDING_HOST'],
  CONFIRMED: ['CANCEL_REQUESTED', 'CANCELLED', 'COMPLETED', 'NO_SHOW', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  DECLINED: ['CANCELLED'],
  EXPIRED: ['CANCELLED'],
  CANCEL_REQUESTED: ['CANCELLED', 'CONFIRMED'],
  CANCELLED: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'CONFIRMED', 'CANCELLED'],
  PARTIALLY_REFUNDED: ['REFUNDED'],
  REFUNDED: [],
  COMPLETED: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  NO_SHOW: ['CANCELLED'],
};

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  UNPAID: ['PENDING', 'PROCESSING', 'PAID', 'PARTIALLY_PAID', 'FAILED', 'CANCELLED', 'TIMED_OUT'],
  PENDING: ['PROCESSING', 'PAID', 'PARTIALLY_PAID', 'FAILED', 'CANCELLED', 'TIMED_OUT'],
  PROCESSING: ['PAID', 'PARTIALLY_PAID', 'FAILED', 'TIMED_OUT', 'CANCELLED'],
  PAID: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  PARTIALLY_PAID: ['PAID', 'PARTIALLY_PAID', 'FAILED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  FAILED: ['PENDING', 'PROCESSING', 'PAID', 'PARTIALLY_PAID', 'CANCELLED'],
  CANCELLED: ['PENDING', 'PROCESSING', 'PAID'],
  TIMED_OUT: ['PENDING', 'PROCESSING', 'PAID', 'FAILED'],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'PAID', 'PARTIALLY_PAID'],
  PARTIALLY_REFUNDED: ['REFUNDED', 'PARTIALLY_REFUNDED'],
  REFUNDED: [],
};

const FULFILMENT_TRANSITIONS: Record<FulfilmentStatus, FulfilmentStatus[]> = {
  NOT_STARTED: ['CHECKED_IN', 'IN_PROGRESS', 'FULFILLED', 'NO_SHOW', 'CANCELLED'],
  CHECKED_IN: ['IN_PROGRESS', 'FULFILLED', 'NO_SHOW'],
  IN_PROGRESS: ['FULFILLED', 'NO_SHOW'],
  FULFILLED: [],
  NO_SHOW: [],
  CANCELLED: [],
};

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return true;
  return (BOOKING_TRANSITIONS[from] ?? []).includes(to);
}

export function assertBookingTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransitionBooking(from, to)) {
    throw conflict(`A booking in status ${from} cannot move to ${to}.`, { from, to });
  }
}

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;
  return (PAYMENT_TRANSITIONS[from] ?? []).includes(to);
}

export function assertPaymentTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransitionPayment(from, to)) {
    throw conflict(`A payment in status ${from} cannot move to ${to}.`, { from, to });
  }
}

export function assertFulfilmentTransition(from: FulfilmentStatus, to: FulfilmentStatus): void {
  if (from === to) return;
  if (!(FULFILMENT_TRANSITIONS[from] ?? []).includes(to)) {
    throw conflict(`Fulfilment in status ${from} cannot move to ${to}.`, { from, to });
  }
}

/** Payment is only "paid" when verified money covers the full total. */
export function derivePaymentStatus(total: number, verifiedPaid: number): PaymentStatus {
  if (verifiedPaid <= 0) return 'UNPAID';
  const epsilon = 0.005;
  if (verifiedPaid + epsilon >= total) return 'PAID';
  return 'PARTIALLY_PAID';
}

export const ACTIVE_INVENTORY_BOOKING_STATUSES: BookingStatus[] = [
  'PENDING_HOST',
  'PENDING_PAYMENT',
  'PAYMENT_PROCESSING',
  'CONFIRMED',
  'CANCEL_REQUESTED',
  'COMPLETED',
];

export const LAST_STATUSES: BookingStatus[] = ['CANCELLED', 'DECLINED', 'EXPIRED', 'REFUNDED', 'NO_SHOW'];
