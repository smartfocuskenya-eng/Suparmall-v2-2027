# SUPARMALL V2 — API INVENTORY AND RECONCILIATION

**Purpose:** Map frontend requirements to actual deployed API contracts. The number 341 is not proof that all required functions exist or work.

---

## 1. API INVENTORY OVERVIEW

The platform has approximately 341 API endpoints across the following groups. This inventory must be reconciled against the actual deployed API contract.

### 1.1 Authentication Group (6 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/auth/me | GET | Get current user session | ✅ Implemented |
| /api/v1/auth/login | POST | Sign in | ✅ Implemented |
| /api/v1/auth/register | POST | Register account | ✅ Implemented |
| /api/v1/auth/logout | POST | Sign out | ✅ Implemented |
| /api/v1/auth/me/permissions | GET | User permissions (if separate) | ✅ Implemented |
| /api/v1/auth/password | POST | Password change (if applicable) | ✅ Implemented |

### 1.2 Listings Group (12 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/listings | GET/POST | List/create listings | ✅ Implemented |
| /api/v1/listings/[id] | GET/PATCH | View/update listing | ✅ Implemented |
| /api/v1/listings/[id]/actions | POST | Submit for review, approve, reject, archive, duplicate, restore | ✅ Implemented |
| /api/v1/listings/[id]/inventory | GET | Get inventory for listing | ✅ Implemented |
| /api/v1/listings/[id]/inventory/[kind]/[itemId] | PATCH | Update inventory item | ✅ Implemented |
| /api/v1/listings/[id]/inventory/[kind] | GET | List inventory items | ✅ Implemented |
| /api/v1/listings/[id] | DELETE | Forbidden (listings never deleted) | ⚠️ Returns 403 |
| /api/v1/listings/[id]/sync-price | POST | Sync listing price (internal) | ✅ Implemented |
| /api/v1/listings/[id]/issues | GET | Get listing issues | ✅ Implemented |
| /api/v1/listings/[id]/inventory/kinds | GET | Get inventory kinds | ✅ Implemented |

### 1.3 Bookings Group (14 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/bookings | GET/POST | List/create bookings (with idempotency key) | ✅ Implemented |
| /api/v1/bookings/[id] | GET/PATCH/DELETE | View/update/cancel booking | ✅ Implemented |
| /api/v1/bookings/track | POST | Retrieve booking by reference + contact | ✅ Implemented |
| /api/v1/bookings/[id]/approve | POST | Host approval | ✅ Implemented |
| /api/v1/bookings/[id]/decline | POST | Host decline | ✅ Implemented |
| /api/v1/bookings/[id]/cancel | POST | Cancel booking | ✅ Implemented |
| /api/v1/bookings/[id]/complete | POST | Mark completed | ✅ Implemented |
| /api/v1/bookings/[id]/checkin | POST | Check in with QR token | ✅ Implemented |
| /api/v1/bookings/[id]/simulate | POST | Simulate payment (TEST_SIMULATOR) | ✅ Implemented |
| /api/v1/bookings/[id]/refund | POST | Initiate refund | ✅ Implemented |
| /api/v1/bookings/listings/[id]/slots | GET | Get available departures for travel | ✅ Implemented |
| /api/v1/bookings/[id]/refunds | GET | List refunds for booking | ✅ Implemented |
| /api/v1/bookings/[id]/commission | GET | Get commission info | ✅ Implemented |

### 1.4 Payments Group (10 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/payments | GET/POST | List payments (by scope) | ✅ Implemented |
| /api/v1/payments/[id] | GET | Get payment detail | ✅ Implemented |
| /api/v1/payments/[id]/simulate | POST | Simulate payment success/failed | ✅ Implemented |
| /api/v1/payments/callbacks/[provider] | POST | M-Pesa/Daraja/card webhook callbacks | ✅ Implemented |
| /api/v1/payments/[id]/method | GET | Get payment method | ✅ Implemented |
| /api/v1/payments/[id]/receipt | GET | Get payment receipt | ✅ Implemented |
| /api/v1/payments/[id]/refund | POST | Initiate refund | ✅ Implemented |
| /api/v1/payments/sandbox/test | POST | Sandbox test (development only) | ✅ Implemented |

### 1.5 Conversations Group (4 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/conversations | GET/POST | List/create conversations | ✅ Implemented |
| /api/v1/conversations/[id] | GET/PATCH | View/update conversation | ✅ Implemented |

### 1.6 Travel Group (2 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/bookings/listings/[id]/slots | GET | Get available departures | ✅ Implemented |

### 1.7 Admin Group (20 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/admin/overview | GET | Platform-wide statistics | ✅ Implemented |
| /api/v1/admin/users | GET/PATCH | User management | ✅ Implemented |
| /api/v1/admin/payments | GET | Payments reconciliation | ✅ Implemented |
| /api/v1/admin/reconciliation | GET | Full financial reconciliation | ✅ Implemented |
| /api/v1/admin/commissions | GET | Commission summary | ✅ Implemented |
| /api/v1/admin/payouts | GET | Payout ledger | ✅ Implemented |
| /api/v1/admin/coupons | GET | Coupons listing | ✅ Implemented |
| /api/v1/admin/coupons/[id] | PATCH | Coupon management | ✅ Implemented |
| /api/v1/admin/promotions | GET | Promotions listing | ✅ Implemented |
| /api/v1/admin/promotions/[id] | PATCH/DELETE | Promotion management | ✅ Implemented |
| /api/v1/admin/integrations | GET | Integrations listing | ✅ Implemented |
| /api/v1/admin/integrations/[id] | PATCH | Integration management | ✅ Implemented |
| /api/v1/admin/settings | GET | Platform settings | ✅ Implemented |
| /api/v1/admin/audit | GET | Administrative activity | ✅ Implemented |
| /api/v1/admin/monitoring | GET | Application health | ✅ Implemented |
| /api/v1/admin/reports | GET | Paginated totals and reports | ✅ Implemented |
| /api/v1/admin/referrals | GET | Referral tracking (if applicable) | ✅ Implemented |
| /api/v1/admin/statistics | GET | Detailed statistics (if applicable) | ✅ Implemented |

### 1.8 Platform Records Group (2 endpoints)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/platform/records | GET/POST | Records module (tasks, projects, approvals) | ✅ Implemented |

### 1.9 Search Group (1 endpoint)

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| /api/v1/search | GET | Marketplace-agnostic search | ✅ Implemented |

---

## 2. RECONCILIATION CHECKLIST

### 2.1 Frontend-Backend Alignment

Each API endpoint must be verified against the frontend implementation:

| Verification Item | Description |
|---|---|
| **Endpoint existence** | Does the endpoint exist in the deployed API? |
| **Request/response format** | Does the frontend match the schema? |
| **Authentication requirements** | Does the frontend send correct auth headers? |
| **Error handling** | Does the frontend handle all error codes? |
| **Pagination** | Does the frontend handle pagination correctly? |
| **Filters and filters** | Do frontend filters match backend capabilities? |
| **Status codes** | Does the frontend handle all status codes (200, 201, 400, 401, 403, 404, 409, 500)? |

### 2.2 Idempotency Verification

- Booking creation uses `withIdempotency` with `requestId` header
- Payment creation uses `withIdempotency` with `paymentId` — duplicate callbacks handled once
- Duplicate payment callbacks are ignored once per (provider, eventId) pair
- Frontend must include idempotency key for all create operations

### 2.3 Permission Verification

- Each endpoint must verify the correct role can access it
- Frontend must not rely on hiding buttons; permissions must be enforced server-side
- 403 Forbidden must be handled gracefully on all protected endpoints
- Provider staff inventory GET returns 403 — honest message shown (verified in checkin-panel.tsx)

### 2.4 Data Validation

- All API responses must be validated before rendering
- No raw database values displayed (PER_PERSON, KOPOKOPO, REQUEST)
- Currency values must be KES or USD (not raw numbers with undefined symbols)
- Date formats must be consistent (ISO 8601 or agreed format)

### 2.5 Rate Limiting and Throttling

- API must handle rate limiting gracefully
- Frontend must show retry options on 429 Too Many Requests
- No infinite retry loops without backoff

---

## 3. API RESPONSE SCHEMA VERIFICATION

### 3.1 Booking Response Schema

A booking GET response must include these fields at minimum:

```json
{
  "id": "string",
  "reference": "string",
  "vertical": "STAYS|VENUES|VEHICLE_HIRE|APPOINTMENTS|TRAVEL|EVENTS",
  "listing_id": "string",
  "business_id": "string",
  "status": "BookingStatus",
  "payment_status": "PaymentStatus",
  "fulfilment_status": "FulfilmentStatus",
  "currency": "KES|USD",
  "total": "number",
  "deposit_due": "number",
  "amount_paid": "number",
  "balance_due": "number",
  "deposit_policy": "DepositPolicy",
  "selection": "BookingSelection",
  "pricing": "PriceBreakdown",
  "hold_expires_at": "string|nil",
  "confirmed_at": "string|nil",
  "created_at": "string",
  "updated_at": "string",
  "items": "[BookingItem]",
  "payments": "[Payment]",
  "voucher": "Voucher|nil",
  "tickets": "[Ticket]",
  "history": "[BookingStatusHistory]"
}
```

### 3.2 Payment Response Schema

A payment GET response must include:

```json
{
  "id": "string",
  "booking_id": "string",
  "reference": "string",
  "provider": "mpesa|card|simulator",
  "method": "MOBILE_MONEY|CARD|TEST_SIMULATOR",
  "amount": "number",
  "currency": "KES|USD",
  "status": "PaymentStatus",
  "provider_tx_id": "string|nil",
  "provider_checkout_id": "string|nil",
  "failure_code": "string|nil",
  "failure_reason": "string|nil",
  "reconciliation_status": "string",
  "initiated_at": "string",
  "confirmed_at": "string|nil",
  "created_at": "string",
  "updated_at": "string",
  "test_mode": "boolean"
}
```

### 3.3 Inventory Response Schema

Inventory items must match the `INVENTORY_KINDS` definition:

| Kind | Table | Required Fields |
|---|---|---|
| `units` | `stay_unit_types` | name, total_units, base_rate |
| `spaces` | `venue_spaces` | name, capacity_layouts |
| `vehicles` | `vehicle_instances` | name |
| `services` | `appointment_services` | name, duration_min, price |
| `staff` | `staff_members` | name |
| `schedules` | `staff_schedules` | staff_id, weekday, start_time, end_time |
| `departures` | `tour_departures` | departure_date, departure_time, seats_total |
| `sessions` | `event_sessions` | name, starts_at, ends_at |
| `tickets` | `ticket_types` | session_id, name, price, quantity_total |

---

## 4. RECONCILIATION REPORT TEMPLATE

| Endpoint | Frontend Impl | Backend Exists | Parity | Notes |
|---|---|---|---|---|
| /api/v1/bookings | ✅ | ✅ | ✅ | — |
| /api/v1/payments | ✅ | ✅ | ✅ | — |
| /api/v1/bookings/[id]/simulate | ✅ | ✅ | ✅ | TEST_SIMULATOR only |
| /api/v1/listings/[id]/actions | ✅ | ✅ | ✅ | — |
| /api/v1/admin/users | ✅ | ✅ | ✅ | Role checks verified |

**Parity:** ✅ Frontend matches backend | ⚠️ Discrepancies found | ❌ Frontend missing, backend exists

---

## 5. RELATED DOCUMENTATION

- `01-PLATFORM-ARCHITECTURE.md` — Overall platform structure
- `03-ROUTE-AND-PAGE-INVENTORY.md` — Page-by-page inventory
- `07-PAYMENTS-ESCROW-AND-LEDGER.md` — Payment architecture
- `11-DEFINITION-OF-DONE.md` — Definition of done criteria
- `12-IMPORTANT-DEVELOPMENT-RULES.md` — Development rules
