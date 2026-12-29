import { describe, expect, it } from 'vitest';
import { assertBookingTransition, canTransitionBooking, canTransitionPayment, derivePaymentStatus } from '@/lib/booking-lifecycle/state-machine';
import { permissionsForRole, roleHasPermission } from '@/lib/auth/permissions';
import { signQrToken, verifyQrToken } from '@/lib/qr';
import { HttpError } from '@/lib/api/errors';

describe('booking / payment state machines', () => {
  it('only allows legal booking transitions and throws a 409 conflict otherwise', () => {
    expect(canTransitionBooking('PENDING_PAYMENT', 'CONFIRMED')).toBe(true);
    expect(canTransitionBooking('PENDING_PAYMENT', 'COMPLETED')).toBe(false);
    expect(canTransitionBooking('PENDING_HOST', 'PENDING_PAYMENT')).toBe(true);
    expect(canTransitionBooking('COMPLETED', 'PENDING_PAYMENT')).toBe(false);
    expect(() => assertBookingTransition('CANCELLED', 'CONFIRMED')).toThrow(HttpError);
    try {
      assertBookingTransition('CANCELLED', 'CONFIRMED');
    } catch (err) {
      expect((err as HttpError).status).toBe(409);
    }
  });

  it('separates payment status transitions from booking status', () => {
    expect(canTransitionPayment('PENDING', 'PAID')).toBe(true);
    expect(canTransitionPayment('FAILED', 'PAID')).toBe(true); // retry with a new attempt
    expect(derivePaymentStatus(1000, 0)).toBe('UNPAID');
    expect(derivePaymentStatus(1000, 400)).toBe('PARTIALLY_PAID');
    expect(derivePaymentStatus(1000, 1000)).toBe('PAID');
  });
});

describe('role permissions', () => {
  it('grants customers only booking creation, own reads and refund requests', () => {
    expect(permissionsForRole('CUSTOMER').sort()).toEqual(['booking:create', 'booking:read:own', 'refund:request'].sort());
    expect(roleHasPermission('CUSTOMER', 'admin:access')).toBe(false);
    expect(roleHasPermission('CUSTOMER', 'listing:create')).toBe(false);
  });

  it('keeps review, finance and admin capabilities apart', () => {
    expect(roleHasPermission('REVIEWER', 'listing:review')).toBe(true);
    expect(roleHasPermission('REVIEWER', 'settings:manage')).toBe(false);
    expect(roleHasPermission('FINANCE', 'refund:manage')).toBe(true);
    expect(roleHasPermission('FINANCE', 'listing:review')).toBe(false);
    // Front-desk / team staff can manage bookings and check-in, but only business owners manage listings.
    expect(roleHasPermission('PROVIDER_STAFF', 'listing:manage:own')).toBe(false);
    expect(roleHasPermission('PROVIDER_STAFF', 'booking:manage:provider')).toBe(true);
    expect(roleHasPermission('PROVIDER_OWNER', 'listing:manage:own')).toBe(true);
    expect(roleHasPermission('PROVIDER_STAFF', 'listing:review')).toBe(false);
    expect(roleHasPermission('AGENT', 'agent:workspace')).toBe(true);
    expect(roleHasPermission('ADMIN', 'admin:access')).toBe(true);
    expect(roleHasPermission('SUPER_ADMIN', 'roles:manage')).toBe(true);
  });
});

describe('signed QR tokens', () => {
  it('round-trips a valid token and rejects tampered or malformed tokens', () => {
    const token = signQrToken({ typ: 'TICKET', id: 'tkt_123', booking: 'SM-EVT-ABC123' });
    const ok = verifyQrToken(token);
    expect(ok.valid).toBe(true);
    expect(ok.payload?.id).toBe('tkt_123');
    expect(ok.payload?.booking).toBe('SM-EVT-ABC123');

    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifyQrToken(tampered).valid).toBe(false);
    expect(verifyQrToken('not-a-token').valid).toBe(false);
    expect(verifyQrToken('').valid).toBe(false);
  });

  it('rejects expired tokens', () => {
    const token = signQrToken({ typ: 'VOUCHER', id: 'vch_1', booking: 'SM-STY-XYZ', exp: Math.floor(Date.now() / 1000) - 60 });
    const result = verifyQrToken(token);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/expired/i);
  });
});
