# SUPARMALL V2 — COMMISSIONS AND SETTLEMENTS

**Purpose:** Define the commission rules, calculation and payout workflow for agents, platform operators and eligible business partners.

---

## 1. COMMISSION RULES DEFINITION

### 1.1 Commission Configuration

Commission rules must be configurable and versioned. The following parameters define each commission rule:

| Parameter | Description | Example |
|---|---|---|
| `commission_rate` | Percentage or fixed amount | `10` (10%) or `500` (flat KES) |
| `commission_type` | `PERCENT` or `FIXED` | `PERCENT` | `FIXED` |
| `eligible_booking_types` | Which booking types generate commission | `['STAYS', 'VENUES']` |
| `eligible_verticals` | Which verticals are commissionable | `['STAYS', 'VENUES']` |
| `eligible_providers` | Which providers are commissionable | specific provider IDs or `ALL` |
| `eligible_customers` | Which customers qualify | `NEW_CUSTOMER` or `ALL` |
| `min_booking_amount` | Minimum booking value to trigger commission | `1000` (KES) |
| `max_booking_amount` | Maximum booking value for commission | `100000` (KES) |
| `calculation_basis` | `DEPOSIT` or `FULL_PAYMENT` | `DEPOSIT` (commission on deposit) or `FULL_PAYMENT` |
| `payment_timing` | When commission becomes payable | `IMMEDIATE` | `ON_PAYOUT` | `ON_NEXT_CYCLE` |
| `status` | `ACTIVE` | `INACTIVE` | `ARCHIVED` | `ACTIVE` |

### 1.2 Commission Calculation Formula

```javascript
// Calculate commission on a booking
function calculateCommission(booking, commissionRule) {
  const { commission_rate, commission_type, calculation_basis, min_booking_amount, max_booking_amount } = commissionRule;
  
  // Determine the taxable amount
  let taxableAmount;
  
  if (calculation_basis === 'DEPOSIT') {
    taxableAmount = booking.deposit_due || 0;
  } else if (calculation_basis === 'FULL_PAYMENT') {
    taxableAmount = booking.total || 0;
  }
  
  // Apply min/max boundaries
  if (min_booking_amount && taxableAmount < min_booking_amount) {
    return 0; // Below threshold, no commission
  }
  
  if (max_booking_amount && taxableAmount > max_booking_amount) {
    taxableAmount = max_booking_amount; // Cap at maximum
  }
  
  // Calculate commission
  let commission;
  if (commission_type === 'PERCENT') {
    commission = Math.round((taxableAmount * commission_rate) / 100);
  } else if (commission_type === 'FIXED') {
    commission = commission_rate;
  }
  
  // Ensure minimum commission (if configured)
  // // ... (if min_commission exists)
  
  return {
    commission,
    taxableAmount,
    calculation_basis,
    commission_type,
    commission_rate,
  };
}
```

---

## 2. COMMISSION ATTRIBUTION

### 2.1 Who Earns Commission

Commission is attributed based on the following hierarchy:

1. **Agent commission** — If the booking was created or assisted by an agent, the agent earns commission per their agent-commission rule
2. **Platform commission** — The platform may retain a percentage of the booking total (distinct from agent commission)
3. **Host/partner commission** — Eligible business partners may earn commission on bookings through their referrals

### 2.2 Commission Status Lifecycle

| Status | Description |
|---|---|
| `PENDING` | Commission calculated but not yet payable |
| `EARNED` | Commission is confirmed and payable |
| `PAID` | Commission has been paid out to the recipient |
| `REVERSED` | Commission reversed (booking cancelled/refunded) |
| `EXPIRED` | Commission period has expired (if applicable) |

### 2.3 Commission Attribution Rules

- Commission is calculated from **verified financial records**, not merely from a booking's displayed price
- Commission on `DEPOSIT` basis: calculated when deposit is received
- Commission on `FULL_PAYMENT` basis: calculated when full payment is verified
- Commission becomes `EARNED` status after payment verification
- Commission becomes `PAID` status after payout execution
- Commission becomes `REVERSED` status if booking is cancelled and refunded
- Commission disputes must be documented with evidence

---

## 3. PAYOUT TRACKING

### 3.1 Payout States

| Status | Description |
|---|---|
| `PENDING` | Payout requested, being processed |
| `ON_HOLD` | Payout on hold (e.g., refund pending, dispute) |
| `PROCESSING` | Payout being executed by gateway |
| `COMPLETED` | Payout successfully delivered to recipient |
| `FAILED` | Payout failed (insufficient funds, incorrect details) |
| `REVERSED` | Payout reversed (customer disputed, funds returned) |

### 3.2 Payout Attributes

| Attribute | Description |
|---|---|
| `payout_id` | Unique payout identifier |
| `booking_id` | Associated booking |
| `recipient_id` | Provider/agent receiving the payout |
| `recipient_type` | `PROVIDER` | `AGENT` |
| `amount` | Payout amount |
| `currency` | KES or USD |
| `method` | `MPESA` | `BANK_TRANSFER` | `CHECK` |
| `status` | Current payout status |
| `requested_at` | When payout was requested |
| `processed_at` | When payout was processed |
| `completed_at` | When payout was completed |
| `failure_reason` | If failed, reason for failure |
| `reference_number` | Provider-specific reference (M-Pesa checkout ID, bank transfer ref) |

---

## 4. COMMISSION RECONCILIATION

### 4.1 Reconciliation Rules

Commission reconciliation must identify these common issues:

| Issue | Description |
|---|---|
| Commission calculated on incorrect amount | Verify taxable_amount calculation (deposit vs. full payment) |
| Commission not paid after earnings status | Check payout execution status |
| Commission reversed incorrectly | Verify booking was actually cancelled/refunded |
| Agent commission differs between platforms | Ensure consistent calculation_basis and rates |
| Payout delayed beyond terms | Investigate processing times, hold periods |
| Missing commission records | Ensure commission creation after every qualifying booking |

### 4.2 Reconciliation Process

1. Query all bookings with `payment_status: PAID` within the period
2. For each booking, calculate the expected commission using the active rule
3. Compare expected commission with actual commission records
4. Investigate and resolve discrepancies
5. Update commission statuses (PENDING → EARNED → PAID or REVERSED)
6. Generate commission statements for the period
7. Archive completed commissions per retention policy

---

## 5. COMMISSION SPECIFICATION BY BOOKING VERTICAL

### 5.1 Stays Commission

- **Eligibility:** Bookings with `payment_status: PAID` and `fulfilment_status: COMPLETED`
- **Rate:** Configurable per provider (e.g., 10% of deposit, 5% of total)
- **Calculation basis:** `DEPOSIT` (most common) or `FULL_PAYMENT`
- **Payout timing:** `ON_NEXT_CYCLE` (paid on next payout cycle)
- **Examples:**
  - Booking total: KES 10,000, deposit: KES 3,000 (30%)
  - Commission on deposit: KES 300 (10% of 3,000)
  - Commission on total: KES 1,000 (10% of 10,000)

### 5.2 Venues Commission

- **Eligibility:** Bookings with verified payment and completed event
- **Rate:** Configurable (typically higher than stays, e.g., 15%)
- **Calculation basis:** `FULL_PAYMENT` (venues often paid in full)
- **Payout timing:** `ON_NEXT_CYCLE`

### 5.3 Vehicle Hire Commission

- **Eligibility:** Bookings with verified payment and completed hire period
- **Rate:** Configurable (e.g., 12%)
- **Calculation basis:** `DEPOSIT` or `FULL_PAYMENT` (depends on provider policy)
- **Payout timing:** `ON_NEXT_CYCLE`

### 5.4 Appointments Commission

- **Eligibility:** Bookings with verified payment and attended service
- **Rate:** Configurable (e.g., 15%)
- **Calculation basis:** `DEPOSIT` (deposit often taken at booking)
- **Payout timing:** `ON_IMMEDIATE` (paid sooner, as services are frequent)

### 5.5 Travel Commission

- **Eligibility:** Bookings with verified payment and completed tour
- **Rate:** Configurable (e.g., 10%)
- **Calculation basis:** `FULL_PAYMENT` (travel often paid in full)
- **Payout timing:** `ON_NEXT_CYCLE`

### 5.6 Events Commission

- **Eligibility:** Bookings with verified payment and event attended/check-in
- **Rate:** Configurable (e.g., 10%)
- **Calculation basis:** `FULL_PAYMENT`
- **Payout timing:** `ON_NEXT_CYCLE`

---

## 5. COMMISSION REPORTING

Commission reports must include:

- Total commissions earned (period)
- Commissions pending payment
- Commissions paid out (period)
- Commissions reversed (period)
- Commission rate per provider/agent
- Commissionable booking count
- Total booking value commissionable
- Payout summary (amounts, methods, statuses)
- Discrepancy report (expected vs. actual commission)

**Reports must be filtered by:** date range, provider, agent, booking type, commission status, currency.

---

## 6. COMMISSION DISPUTES

### 6.1 Dispute Process

1. Agent/provider submits dispute with reason (min 10 characters)
2. System records dispute with timestamp and actor
3. Finance team reviews within 48 hours
4. Decision: uphold commission, reduce commission, or reverse commission
5. Decision communicated to agent/provider with explanation
6. Commission status updated accordingly
7. Dispute recorded in audit trail

### 6.2 Dispute Evidence

- Booking reference and details
- Payment records showing amounts
- Commission calculation steps
- Communication history with customer
- Cancellation/refund records (if applicable)

---

## 7. COMMISSION SPECIFICATION CHECKLIST

| Item | Status |
|---|---|
| Commission rules configurable and versioned | ✅ Implemented in backend |
| Commission calculation (percent/fixed) | ✅ Implemented |
| Eligible booking types/verticals filtering | ✅ Implemented |
| Calculation basis (DEPOSIT/FULL_PAYMENT) | ✅ Implemented in booking service |
| Commission status lifecycle (PENDING/EARNED/PAID/REVERSED) | ✅ Implemented |
| Payout tracking and statuses | ✅ Implemented |
| Commission reconciliation process | ✅ Documented |
| Commission by vertical (Stays/Venues/Travel/Events) | ✅ Documented |
| Commission dispute process | ✅ Documented |
| Commission reporting (filtered reports) | ✅ Documented |
| Commission integration with booking/payment services | ✅ Connected |
