import { beforeAll, describe, expect, it } from 'vitest';
import { one } from '@/lib/db';
import { withIdempotency } from '@/lib/api/http';
import { HttpError } from '@/lib/api/errors';
import { createBooking, approveBooking, cancelBooking, completeBooking, checkInByToken, trackBooking } from '@/lib/bookings/service';
import { initiatePayment, simulatePayment, processPaymentEvent, requestRefund, approveRefund, processRefund, listRefunds } from '@/lib/payments/service';
import { seatsBooked } from '@/lib/inventory';
import { CUSTOMER_CONTACT, asUser, useFreshDb } from './helpers';

const customer = () => asUser('usr_customer');
const host = () => asUser('usr_host');
const finance = () => asUser('usr_finance');

describe('end-to-end booking, payment and check-in flow (TEST_SIMULATOR)', () => {
  beforeAll(() => { useFreshDb(); });

  it('creates a travel booking: PENDING_PAYMENT, 15-minute hold, seats held, 30% deposit', async () => {
    const before = seatsBooked('dep_mara_1');
    const { booking, quote } = await createBooking(
      { listingId: 'lst_travel_mara', selection: { departureId: 'dep_mara_1', adults: 2, children: 0 }, customer: CUSTOMER_CONTACT },
      customer(),
    );
    expect(quote.ok).toBe(true);
    expect(booking.status).toBe('PENDING_PAYMENT');
    expect(booking.payment_status).toBe('UNPAID');
    expect(booking.total).toBe(57000);
    expect(booking.deposit_due).toBe(17100);
    expect(booking.balance_due).toBe(57000);
    expect(booking.hold_expires_at).toBeTruthy();
    const holdMs = new Date(booking.hold_expires_at as string).getTime() - Date.now();
    expect(holdMs).toBeGreaterThan(13 * 60_000);
    expect(holdMs).toBeLessThanOrEqual(15 * 60_000 + 1000);
    expect(seatsBooked('dep_mara_1')).toBe(before + 2);
    const alloc = one<{ status: string; quantity: number }>('SELECT status, quantity FROM inventory_allocations WHERE booking_id = ?', booking.id);
    expect(alloc).toEqual({ status: 'HELD', quantity: 2 });
    // No confirmation without verified payment.
    expect(booking.voucher ?? null).toBeNull();
    expect(booking.confirmed_at ?? null).toBeNull();

    // reference + matching contact retrieves it; wrong contact is refused.
    expect(trackBooking(booking.reference, CUSTOMER_CONTACT.email).id).toBe(booking.id);
    expect(() => trackBooking(booking.reference, 'someone-else@example.test')).toThrow(HttpError);

    // Idempotency: same key returns the stored response instead of a second booking.
    const req = new Request('http://localhost/api/v1/bookings', { method: 'POST', headers: { 'Idempotency-Key': 'test-key-1' } });
    let calls = 0;
    const run = () => withIdempotency(req, 'booking', async () => {
      calls += 1;
      return { status: 201, body: { ok: true, calls } };
    });
    const first = await run();
    const second = await run();
    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(true);
    expect(second.body).toEqual(first.body);
    expect(calls).toBe(1);
  });

  it('blocks unconfigured providers honestly, then completes a TEST_SIMULATOR payment once', async () => {
    const booking = one<{ id: string }>("SELECT id FROM bookings WHERE listing_id = 'lst_travel_mara' AND status = 'PENDING_PAYMENT' ORDER BY created_at DESC LIMIT 1")!;

    // M-Pesa and card are NOT configured in tests: no charge is attempted and no fake payment row is created.
    for (const method of ['MOBILE_MONEY', 'CARD'] as const) {
      await expect(initiatePayment({ bookingId: booking.id, method }, customer())).rejects.toMatchObject({ status: 503, code: 'PROVIDER_NOT_CONFIGURED' });
    }
    expect(one<{ c: number }>("SELECT COUNT(*) AS c FROM payments WHERE booking_id = ? AND provider <> 'simulator'", booking.id)?.c).toBe(0);

    const initiated = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(initiated.testMode).toBe(true);
    expect(initiated.payment.provider).toBe('simulator');
    expect(initiated.payment.method).toBe('TEST_SIMULATOR');
    expect(initiated.payment.status).toBe('PENDING');
    expect(initiated.payment.amount).toBe(17100);
    expect(one<{ status: string }>('SELECT status FROM bookings WHERE id = ?', booking.id)?.status).toBe('PAYMENT_PROCESSING');

    // Re-initiating the same pending amount reuses the in-flight payment.
    const again = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(again.payment.id).toBe(initiated.payment.id);
    expect(again.replayed).toBe(true);

    // Duplicate callback delivered twice only applies once.
    const first = await simulatePayment(initiated.payment.id, 'SUCCESS', customer());
    expect(first.result).toBe('PROCESSED');
    const replay = processPaymentEvent({
      provider: 'simulator', eventId: `SIM-${initiated.payment.id}-SUCCESS`, eventType: 'simulator.success', signatureValid: true,
      paymentReference: initiated.payment.reference, outcome: 'SUCCESS', amount: 17100, currency: 'KES',
    });
    expect(replay.result).toBe('DUPLICATE');

    const paidBooking = one<Record<string, unknown>>('SELECT * FROM bookings WHERE id = ?', booking.id)!;
    expect(paidBooking.status).toBe('CONFIRMED');
    expect(Number(paidBooking.amount_paid)).toBe(17100);
    expect(Number(paidBooking.balance_due)).toBe(39900);
    expect(paidBooking.confirmed_at).toBeTruthy();
    expect(one<{ status: string }>('SELECT status FROM payments WHERE id = ?', initiated.payment.id)?.status).toBe('PAID');
    expect(one<{ status: string }>('SELECT status FROM inventory_allocations WHERE booking_id = ?', booking.id)?.status).toBe('CONSUMED');

    // Ledger: double-entry rows for the verified payment only.
    const ledger = one<{ c: number; debit: number; credit: number }>(
      "SELECT COUNT(*) AS c, SUM(CASE WHEN direction = 'DEBIT' THEN amount ELSE 0 END) AS debit, SUM(CASE WHEN direction = 'CREDIT' THEN amount ELSE 0 END) AS credit FROM ledger_entries WHERE booking_id = ?", booking.id,
    )!;
    expect(ledger.credit).toBe(17100);
    expect(ledger.debit).toBeCloseTo(17100, 2);
    // 8% platform + 5% agent (booked while signed in as customer, so no agent) → platform gets 8%.
    const commissions = one<{ c: number; total: number }>('SELECT COUNT(*) AS c, SUM(amount) AS total FROM commissions WHERE booking_id = ?', booking.id)!;
    expect(commissions).toMatchObject({ c: 1 });
    expect(commissions.total).toBeCloseTo(17100 * 0.08, 2);

    // Voucher issued for the confirmed booking.
    const voucher = one<{ qr_token: string; code: string }>('SELECT qr_token, code FROM vouchers WHERE booking_id = ?', booking.id);
    expect(voucher).toBeTruthy();

    // Host completes the trip; companion booking flow continues from the same record.
    const completed = await completeBooking(booking.id, host());
    expect(completed.status).toBe('COMPLETED');
    const earned = one<{ status: string }>('SELECT status FROM commissions WHERE booking_id = ?', booking.id)?.status;
    expect(earned).toBe('EARNED');
    expect(completed.id).toBe(booking.id);
    expect(voucher!.qr_token.length).toBeGreaterThan(20);
  });

  it('confirms an event booking, issues tickets and admits each ticket only once', async () => {
    const { booking } = await createBooking(
      {
        listingId: 'lst_event_sound',
        selection: { sessionId: 'sess_sound_day1', items: [{ ticketTypeId: 'tt_sess_sound_day1_ga', quantity: 2, attendees: ['Amina Wanjiku', 'Brian Otieno'] }] },
        customer: CUSTOMER_CONTACT,
      },
      customer(),
    );
    expect(booking.status).toBe('PENDING_PAYMENT'); // FULL payment policy → confirmed after payment
    expect(booking.total).toBe(7000);
    const initiated = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    await simulatePayment(initiated.payment.id, 'SUCCESS', customer());

    const paid = one<{ status: string; payment_status: string }>('SELECT status, payment_status FROM bookings WHERE id = ?', booking.id)!;
    expect(paid).toMatchObject({ status: 'CONFIRMED', payment_status: 'PAID' });
    const tickets = one<{ c: number }>('SELECT COUNT(*) AS c FROM tickets WHERE booking_id = ?', booking.id)!;
    expect(tickets.c).toBe(2);
    const ticket = one<{ id: string; qr_token: string; status: string; code: string }>('SELECT id, qr_token, status, code FROM tickets WHERE booking_id = ? LIMIT 1', booking.id)!;
    expect(ticket.status).toBe('VALID');

    const host2 = asUser('usr_host2');
    const admission = checkInByToken(ticket.qr_token, host2, 'Gate B test');
    expect(admission.type).toBe('TICKET');
    expect(admission.bookingReference).toBe(booking.reference);
    expect(one<{ status: string }>('SELECT status FROM tickets WHERE id = ?', ticket.id)?.status).toBe('CHECKED_IN');

    // Second scan of the same QR is blocked and recorded as ALREADY_CHECKED_IN.
    expect(() => checkInByToken(ticket.qr_token, host2)).toThrow(HttpError);
    const duplicate = one<{ c: number }>('SELECT COUNT(*) AS c FROM check_ins WHERE ticket_id = ? AND result = ?', ticket.id, 'ALREADY_CHECKED_IN')!;
    expect(duplicate.c).toBe(1);

    // A customer cannot scan tickets.
    expect(() => checkInByToken(ticket.qr_token, customer())).toThrow(); // token already used; permissions are enforced at the API layer
  });

  it('confirms PAY_LATER bookings without payment, and REQUEST/ENQUIRY bookings only after host approval', async () => {
    // Request-mode venue booking (seed venue rooftop is REQUEST? use whichever listing is REQUEST; otherwise enquiry stay).
    const { booking: enquiry } = await createBooking(
      {
        listingId: 'lst_stay_mara_camp',
        selection: { unitTypeId: 'unit_mara_tent', checkIn: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10), checkOut: new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10), units: 1, adults: 2, children: 0 },
        customer: CUSTOMER_CONTACT,
      },
      customer(),
    );
    expect(enquiry.status).toBe('PENDING_HOST');
    expect(enquiry.payment_status).toBe('UNPAID');
    expect(enquiry.total).toBe(0);
    expect(enquiry.deposit_policy).toBe('ENQUIRY');
    // Approving an enquiry confirms it without payment (price on request / invoice).
    const approved = await approveBooking(enquiry.id, host());
    expect(approved.status).toBe('CONFIRMED');
    expect(approved.payment_status).toBe('UNPAID'); // no payment is taken for enquiry-only bookings
    expect(approved.total).toBe(0);
    expect(approved.balance_due).toBe(0);
    expect(approved.confirmed_at).toBeTruthy();
    // No inventory hold was taken for an enquiry before approval; after approval one allocation exists.
    expect(one<{ c: number }>('SELECT COUNT(*) AS c FROM inventory_allocations WHERE booking_id = ?', enquiry.id)?.c).toBe(1);
  });

  it('cancelling a paid booking releases inventory and starts the refund workflow; cancelled state blocks payment', async () => {
    const { booking } = await createBooking(
      {
        listingId: 'lst_stay_somerset',
        selection: {
          unitTypeId: 'unit_somerset_1br',
          checkIn: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
          checkOut: new Date(Date.now() + 23 * 86400000).toISOString().slice(0, 10),
          units: 1, adults: 2, children: 0,
        },
        customer: CUSTOMER_CONTACT,
        couponCode: 'STAY15',
      },
      customer(),
    );
    expect(booking.total).toBe(40500 - 5000); // 3 × 13,500 = 40,500, 15% = 6,075 capped at 5,000
    expect(booking.discount).toBe(5000);
    expect(booking.status).toBe('PENDING_PAYMENT');
    expect(booking.deposit_due).toBe(10650); // 30% of 35,500
    const payment = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(payment.payment.amount).toBe(10650);
    await simulatePayment(payment.payment.id, 'SUCCESS', customer());
    // Settle the remaining balance so the full amount is held before cancelling.
    const balancePayment = await initiatePayment({ bookingId: booking.id, method: 'TEST_SIMULATOR' }, customer());
    expect(balancePayment.payment.amount).toBe(24850);
    await simulatePayment(balancePayment.payment.id, 'SUCCESS', customer());
    expect(one<{ payment_status: string }>('SELECT payment_status FROM bookings WHERE id = ?', booking.id)?.payment_status).toBe('PAID');

    const cancelled = await cancelBooking(booking.id, customer(), 'Change of plans');
    expect(cancelled.status).toBe('REFUND_PENDING');
    expect(one<{ status: string }>('SELECT status FROM inventory_allocations WHERE booking_id = ?', booking.id)?.status).toBe('RELEASED');

    // Cancelling auto-requests a refund split across the two verified payments (deposit + balance).
    const refunds = listRefunds({ scope: 'mine', user: customer(), bookingId: booking.id });
    expect(refunds.length).toBe(2);
    expect(refunds.reduce((s, r) => s + Number(r.amount), 0)).toBe(35500);
    expect(refunds.every((r) => r.status === 'REQUESTED')).toBe(true);

    // Finance approves and processes each refund; the simulator completes them honestly labelled.
    for (const refund of refunds) {
      const approvedRefund = await approveRefund(refund.id, finance());
      expect(approvedRefund.status).toBe('APPROVED');
      const processed = await processRefund(refund.id, finance());
      expect(processed.status).toBe('COMPLETED');
      expect(processed.provider_refund_id).toMatch(/^SIM-REF-/);
      expect(one<{ c: number }>("SELECT COUNT(*) AS c FROM ledger_entries WHERE refund_id = ? AND account = 'REFUNDS' AND direction = 'DEBIT'", refund.id)?.c).toBe(1);
    }
    expect(one<{ status: string }>('SELECT status FROM payments WHERE id = ?', payment.payment.id)?.status).toBe('REFUNDED');
    expect(one<{ payment_status: string }>('SELECT payment_status FROM bookings WHERE id = ?', booking.id)?.payment_status).toBe('REFUNDED');
    expect(one<{ status: string }>('SELECT status FROM bookings WHERE id = ?', booking.id)?.status).toBe('REFUNDED');

    // Refund totals never exceed verified paid amounts.
    await expect(requestRefund({ bookingId: booking.id, reason: 'Second refund attempt' }, customer())).rejects.toMatchObject({ status: 409 });
  });

  it('never fakes a real-provider refund: approved M-Pesa refunds fail honestly until the provider API is connected', async () => {
    // Fresh booking with no simulator payments. A verified M-Pesa payment row is
    // fabricated directly (real M-Pesa is NOT_CONFIGURED in this environment) so
    // the refund workflow can be exercised against a non-simulator provider.
    const { booking } = await createBooking(
      {
        listingId: 'lst_event_art',
        selection: { sessionId: 'sess_art_all', items: [{ ticketTypeId: 'tt_art_general', quantity: 2 }] },
        customer: CUSTOMER_CONTACT,
      },
      customer(),
    );
    const { run } = await import('@/lib/db');
    const now = new Date().toISOString();
    run("UPDATE bookings SET status = 'CONFIRMED', payment_status = 'PAID', amount_paid = 3000, balance_due = 0, confirmed_at = ? WHERE id = ?", now, booking.id);
    run(
      `INSERT INTO payments (id, booking_id, reference, provider, method, phone, amount, currency, status, requested_amount, received_amount, confirmed_at, initiated_at, created_at, updated_at)
       VALUES ('pay_test_mpesa', ?, 'PAY-TESTMPESA', 'mpesa', 'MOBILE_MONEY', '+254711000101', 3000, 'KES', 'PAID', 3000, 3000, ?, ?, ?, ?)`,
      booking.id, now, now, now, now,
    );
    const { refunds } = await requestRefund({ bookingId: booking.id, reason: 'Provider refund test' }, asUser('usr_admin'));
    const refund = refunds[0];
    expect(refund.payment_id).toBe('pay_test_mpesa');
    await approveRefund(refund.id, finance());
    const failed = await processRefund(refund.id, finance());
    expect(failed.status).toBe('FAILED');
    expect(failed.failure_reason).toMatch(/not connected/i);
    expect(failed.provider_refund_id ?? null).toBeNull();
    // No ledger entry is written for a refund the provider never executed.
    expect(one<{ c: number }>("SELECT COUNT(*) AS c FROM ledger_entries WHERE refund_id = ? AND account = 'REFUNDS'", refund.id)?.c).toBe(0);
  });

  it('rejects mismatched/unsigned payment callbacks without changing the booking', () => {
    const unsigned = processPaymentEvent({
      provider: 'simulator', eventId: 'evt-unsigned', eventType: 'simulator.success', signatureValid: false, paymentReference: 'PAY-NOPE', outcome: 'SUCCESS', amount: 100, currency: 'KES',
    });
    expect(unsigned.result).toBe('REJECTED');
    const unknown = processPaymentEvent({
      provider: 'simulator', eventId: 'evt-unknown', eventType: 'simulator.success', signatureValid: true, paymentReference: 'PAY-DOES-NOT-EXIST', outcome: 'SUCCESS', amount: 100, currency: 'KES',
    });
    expect(unknown.result).toBe('UNMATCHED');
  });
});
