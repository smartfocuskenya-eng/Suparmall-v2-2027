# SUPARMALL V2 — PAYMENTS, ESCROW AND LEDGER

**Purpose:** Define the payment architecture, ensuring no false payment-success states and honest status handling.

---

## 1. PAYMENT INTEGRATION STATUS

| Provider | Status | Required Credentials | Test Mode |
|---|---|---|---|
| **M-Pesa (Daraja)** | `NOT_CONFIGURED` / `BLOCKED BY PROVIDER` | MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY, MPESA_SHORTCODE | Only `TEST_SIMULATOR` when `PAYMENTS_TEST_MODE=true` |
| **Card Gateway** | `NOT_CONFIGURED` / `BLOCKED BY PROVIDER` | CARD_GATEWAY_SECRET_KEY, CARD_SECRET_KEY, CARD_WEBHOOK_SECRET | N/A (hosted checkout) |
| **TEST_SIMULATOR** | Enabled when `PAYMENTS_TEST_MODE=true` | None (internal only) | Always labelled `TEST_SIMULATOR` — never claims to be real M-Pesa or card charge |

**Labelling Rule:** `TEST_SIMULATOR` is only displayed when `PAYMENTS_TEST_MODE=true` in non-production environments. It must never claim to be M-Pesa or a card charge.

---

## 2. PAYMENT METHOD STATES

Every payment must transition through honest states. The frontend must never claim `DELIVERED` or `PAID` without provider verification.

| State | Description | Frontend Behaviour |
|---|---|---|
| `GENERATED` | Message generated, not yet sent | Show "Payment request generated" |
| `QUEUED` | Queued for delivery | Show "Payment queued" |
| `SENT` | Sent to provider | Show "Payment sending..." (temporary) |
| `DELIVERED` | Provider confirmed delivery **only** with verified callback | Never display as auto-status; only after verified webhook |
| `FAILED` | Delivery failed | Show "Payment failed — retry available" |
| `NOT_CONFIGURED` | Provider not configured in this environment | Show "Payment provider not configured" |

**Non-negotiable:** A pending or failed payment must never be represented as `PAID`. An unpaid booking must not become `CONFIRMED` unless an explicit, approved pay-later or invoice policy applies—and that outstanding obligation must remain visible.

---

## 3. PAYMENT CALCULATION ENGINE

Every booking must use a consistent, server-authoritative price calculation.

### 3.1 Price Breakdown Structure

```json
{
  "currency": "KES" | "USD",
  "lines": [
    { "label": "Base booking price", "amount": 1000 },
    { "label": "2 nights × Unit A", "quantity": 2, "unitPrice": 500, "amount": 1000 },
    { "label": "Booking fee", "amount": 200 },
    { "label": "Tax (16%)", "amount": 192 },
    { "label": "Discount (coupon)", "amount": -200 },
    { "label": "Total payable now", "amount": 2192 }
  ],
  "subtotal": 2000,
  "fees": 200,
  "taxes": 192,
  "discount": 200,
  "total": 2192,
  "depositDue": 1000,
  "depositPolicy": "PERCENT",
  "depositPercent": 30,
  "balanceDue": 1192,
  "outstandingAtBooking": 1192,
  "coupon": { "code": "SAVE20", "amount": 200 },
  "policyNote": "30% deposit required at booking. Balance due 24 hours before check-in.",
  "summary": "2 nights, Unit A, KES 2,192 total"
}
```

### 3.2 Currency Rules

- Store the original transaction currency and amount
- Display KES and USD correctly where those currencies are enabled
- Do not silently convert one currency into another
- If conversion is supported, record the rate, rate source, timestamp and converted amount
- Reconcile payment-provider settlement currency separately from the customer's booking currency

### 3.3 Deposit Policies

Support the following configurable policies (per listing/booking):

1. **Full payment required at booking** — `deposit_policy: FULL`, `deposit_value: 0`
2. **Fixed deposit required at booking** — `deposit_policy: FIXED`, `deposit_value: >0`
3. **Percentage deposit required at booking** — `deposit_policy: PERCENT`, `deposit_value: 1–100`
4. **Deposit based on base price** — configured per listing
5. **Deposit based on total including selected extras, fees and taxes** — configured per listing
6. **Approved invoice/pay-later arrangement** — `deposit_policy: PAY_LATER`, `deposit_value: 0`
7. **Enquiry first, payment after provider quotation** — `deposit_policy: ENQUIRY`, `booking_mode: ENQUIRY`

**For each deposit policy, the frontend must show:**
- The amount due now
- The total booking price
- The outstanding balance
- When the balance is due
- Record each payment separately
- Send reminders before the due date
- Prevent check-in or fulfilment if the applicable payment policy prohibits it

---

## 4. ESCROW AND HOLD RULES

### 4.1 Inventory Holds

- Create a temporary hold when the customer enters a reservable checkout flow
- Use the platform's approved hold duration: `HOLD_MINUTES = 15`
- The hold must be linked to a specific unit, date, departure, vehicle, appointment slot or ticket allocation
- Expired holds release inventory automatically (via `releaseExpiredHolds()`)
- Failed payments release inventory according to the retry policy
- Successful payment converts the hold into a booking allocation exactly once
- Use concurrency protection so two customers cannot buy the same final seat or unit
- Record every inventory change in an audit log

### 4.2 Hold States

| Status | Action |
|---|---|
| `HELD` | Inventory reserved during checkout |
| `CONSUMED` | Allocation confirmed after verified payment |
| `RELEASED` | Hold expired or payment failed, inventory released |

### 4.3 Hold Expiry

- 15-minute hold: `hold_expires_at = new Date(Date.now() + 15 * 60 * 1000).toISOString()`
- After 15 minutes without verified payment, status changes to `EXPIRED`
- Inventory is released automatically
- Pending payment requests must not remain actionable after hold expiry
- Payments with status `PENDING` or `PROCESSING` for the expired booking must be marked `TIMED_OUT`

---

## 5. REFUND WORKFLOW

### 5.1 Refund States

| Status | Description |
|---|---|
| `REQUESTED` | Customer/cancel/request refund initiated |
| `APPROVED` | Host/admin approved the refund |
| `PROCESSING` | Refund being processed by gateway |
| `COMPLETED` | Refund completed |
| `REJECTED` | Refund rejected (reason required) |
| `FAILED` | Refund failed (gateway error) |

### 5.2 Refund Rules

- Refund must be connected to the original transaction (not create an unrelated payment record)
- Partial refunds supported where configured
- Full refunds supported where configured
- Refund rejection must include a reason (min 5 characters)
- Refund processing must update the original payment's status
- Multiple verified payments for one booking: refund split across those payments so no single payment is ever refunded for more than it actually received

### 5.4 Refund Calculation

For bookings with multiple verified payments:

```javascript
// Calculate remaining refund amount
let paid = 0;
const paidPayments = all payments WHERE booking_id = ? AND status = 'PAID';
const existingRefund = one SELECT SUM(amount) FROM refunds WHERE booking_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING','COMPLETED');

let remainingRefund = Math.max(0, totalPaid - existingRefund.total);

for (const paidPayment of paidPayments) {
  const alreadyRefunded = one SELECT SUM(amount) FROM refunds WHERE payment_id = ? AND status IN ('REQUESTED','APPROVED','PROCESSING','COMPLETED');
  const available = Math.max(0, payment.amount - alreadyRefunded.total);
  const chunk = Math.min(remainingRefund, available);
  
  if (chunk > 0.005) {
    // Create refund record
    // Update payment status to REFUND_PENDING
    remainingRefund = Math.round((remainingRefund - chunk) * 100) / 100;
  }
  
  if (remainingRefund <= 0.005) break;
}
```

---

## 5. LEDGER ENTRIES

Every financial transaction must produce a ledger entry:

| Field | Description |
|---|---|
| `id` | Unique ledger entry ID |
| `booking_id` | Associated booking |
| `payment_id` | Associated payment |
| `amount` | Refund/reconciliation amount |
| `currency` | Transaction currency |
| `type` | `PAYMENT`, `REFUND`, `COMMISSION`, `PAYOUT` |
| `status` | `POSTED`, `PENDING`, `REVERSED` |
| `actor_id` | User who initiated |
| `actor_role` | Role of actor |
| `created_at` | Timestamp |
| `description` | Human-readable description |
| `related_entity_type` | `booking`, `payment`, `commission`, `payout` |
| `related_entity_id` | ID of the related entity |

---

## 6. RECONCILIATION

### 6.1 Admin Reconciliation Screen

Admin must have a financial workspace showing:

- Booking totals (by status, by vertical)
- Successful payments (count and amount)
- Pending payments (count and amount)
- Failed payments (count and amount)
- Partial payments (count and amount)
- Refunds (requested, approved, completed, failed amounts)
- Provider transaction references
- Gateway fees
- Platform fees
- Host payable amounts
- Agent commissions
- Payouts (requested, processed, completed)
- Unmatched transactions (payments not linked to any booking)
- Settlement differences (gateway settlement vs. booking total)

**Filters:** date, provider, payment method, currency, booking type, host and transaction status.

### 6.2 Reconciliation Process

Must identify these common issues:

| Issue | Description |
|---|---|
| Payment received by gateway but missing from booking | Investigate gateway settlement batch vs. booking records |
| Booking marked paid without verified provider payment | Flag for authorised review — do not auto-adjust |
| Duplicate callback | Ignore once per (provider, eventId) pair |
| Amount mismatch | Flag for review — do not silently adjust |
| Currency mismatch | Flag for review — convert at recorded rate |
| Refund missing or inconsistent | Flag for review — do not create unrelated payment |
| Settlement amount different from transaction amount | Flag for review — document difference |

**No automatic financial adjustment should silently erase a mismatch. Flag it for authorised review.**

---

## 7. PAYMENT SANDBOX TESTS

Before release, demonstrate both mobile money and card payment (not just that the option appears on screen):

### 7.1 M-Pesa Sandbox Test

1. Set `PAYMENTS_TEST_MODE=true`
2. Set `MPESA_ENV=sandbox`
3. Initiate a payment with TEST_SIMULATOR method
4. Verify the payment creates a `PENDING_PAYMENT` booking status
5. Use the simulate endpoint to mark outcome as `SUCCESS`
6. Verify the booking status changes to `CONFIRMED` (if pay-later/invoice policy) or `PENDING_PAYMENT` with deposit consumed
7. Verify the voucher/ticket is issued
8. Verify the payment status changes to `PAID` after simulated callback
9. Reset by setting `PAYMENTS_TEST_MODE=false` and restarting

### 7.2 Card Sandbox Test

1. Set `PAYMENTS_TEST_MODE=true`
2. Initiate a card payment
3. Verify the payment creates a `PENDING_PAYMENT` booking status
4. Use the simulate endpoint to mark outcome as `SUCCESS`
5. Verify the booking and payment statuses
6. Verify the voucher/ticket is issued
7. Reset by setting `PAYMENTS_TEST_MODE=false` and restarting

### 7.3 Test Requirements

- Both mobile money and card payment must work in test mode
- Test credentials must work only in test environment (`NODE_ENV !== 'production'`)
- Production credentials must not be used in test mode
- No real customer charges should occur during testing
- Refund testing must have an approved method (simulate failed/success then refund)
- Provider callbacks must reach the correct environment
- No credentials committed to GitHub

---

## 7. Payment Integration Checklist

| Item | Status |
|---|---|
| M-Pesa Daraja credentials configured | ❌ Requires `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE` |
| Card gateway credentials configured | ❌ Requires `CARD_GATEWAY_SECRET_KEY`, `CARD_SECRET_KEY`, `CARD_WEBHOOK_SECRET` |
| `PAYMENTS_TEST_MODE=true` enables TEST_SIMULATOR | ✅ Implemented in `lib/payments/adapters.ts` |
| TEST_SIMULATOR never claims to be real M-Pesa/card | ✅ Honoured in adapter labels |
| Payment status honesty (no PAID without verification) | ✅ Implemented in booking service |
| HOLD_MINUTES = 15 | ✅ Implemented |
| Inventory hold auto-expiry | ✅ Implemented |
| Refund workflow (REQUESTED/APPROVED/PROCESSING/COMPLETED/REJECTED/FAILED) | ✅ Implemented |
| Notification states (GENERATED/QUEUED/SENT/DELIVERED/FAILED/NOT_CONFIGURED) | ✅ Implemented |
| Duplicate callback handling (once per provider, eventId) | ✅ Implemented in callbacks route |
| Enquiry-only "Price on request" | ✅ Implemented |
| Listings never deleted (403) | ✅ Implemented (`deleteListing` throws 403) |
