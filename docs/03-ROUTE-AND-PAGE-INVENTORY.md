# SUPARMALL V2 — ROUTE AND PAGE INVENTORY

**Purpose:** Complete inventory of every page, form, state and action in the repository. Documentation must describe actual implementation status, not merely planned functionality.

---

## 1. PUBLIC WEBSITE PAGES

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Homepage | `/` | Explain Suparmall, show six marketplaces, discovery and featured listings | ✅ Implemented |
| Marketplace directory | `/markets` | Display all six marketplaces | ✅ Implemented |
| Shop | `/markets/shop` | Products, categories, stock and cart | ✅ Implemented |
| Property | `/markets/property` | Sale, rent, land, commercial and developments | ✅ Implemented |
| Services | `/markets/services` | Service discovery and provider information | ✅ Implemented |
| Classifieds | `/markets/classifieds` | Local adverts and contact journeys | ✅ Implemented |
| Professionals | `/markets/professionals` | Professional profiles and proposals | ✅ Implemented |
| Search | `/search` | Marketplace-specific results, filters and sorting | ✅ Implemented |
| Listing detail | `/listing/[id]` | Type-specific listing information and actions | ✅ Implemented |
| Sign in | `/signin` | Unified account access | ✅ Implemented |
| Account recovery | `/account/recovery` | Account recovery and verification | ✅ Implemented |
| Terms | `/terms` | Terms of service | ✅ Implemented |
| Privacy | `/privacy` | Privacy information | ✅ Implemented |
| Help | `/help` | Customer and provider assistance | ✅ Implemented |

---

## 2. BOOKINGS — SIX VERTICALS

| Page | Route | Required functionality | Status |
|------|-------|----------------------|--------|
| Bookings hub | `/bookings` | Six booking types and their discovery | ✅ Implemented |
| Stays | `/bookings/stays` | Accommodation search and results | ✅ Implemented |
| Stay detail | `/bookings/stays/[id]` | Property, gallery, unit types, rates and host | ✅ Implemented |
| Stay availability | `/bookings/stays/[id]/availability` | Date and unit-specific inventory | ✅ Implemented |
| Venues | `/bookings/venues` | Venue search and listing details | ✅ Implemented |
| Vehicle hire | `/bookings/vehicle-hire` | Vehicle, pickup, return and hire period | ✅ Implemented |
| Events | `/bookings/events` | Events, ticket types, sessions and attendee journeys | ✅ Implemented |
| Travel | `/bookings/travel` | Tours, departures, seats and traveller details | ✅ Implemented |
| Appointments | `/bookings/appointments` | Services, staff, schedules and available slots | ✅ Implemented |
| Booking confirmation | `/bookings/confirmation/[reference]` | Reference, booking status and payment status | ✅ Implemented |
| Booking retrieval | `/booking/track` | Retrieve bookings and orders using reference details | ✅ Implemented |

---

## 3. CUSTOMER ACCOUNT

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Buyer dashboard | `/account` | Orders, bookings, enquiries and profile | ✅ Implemented |
| Buyer bookings | `/account/bookings` | Booking history and retrieval | ✅ Implemented |
| Buyer payments | `/account/payments` | Purchases and payment status | ✅ Implemented |
| Buyer refunds | `/account/refunds` | Refund requests and status | ✅ Implemented |
| Buyer vouchers | `/account/vouchers` | Booking confirmations and vouchers | ✅ Implemented |
| Buyer messages | `/account/messages` | Customer conversations | ✅ Implemented |

---

## 4. PROVIDER WORKSPACE

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Provider hub | `/provider` | Unified provider dashboard | ✅ Implemented |
| Provider businesses | `/provider/businesses` | Businesses the user can access | ✅ Implemented |
| Provider listings | `/provider/listings` | Listings across authorised marketplaces | ✅ Implemented |
| Provider listings/new | `/provider/listings/new` | Create new listing (choose business + vertical) | ✅ Implemented |
| Provider listings/[id]/edit | `/provider/listings/[id]/edit` | Edit listing with tabs (basics, details & pricing, policies & booking, images, inventory, reviews & bookings) | ✅ Implemented |
| Provider bookings | `/provider/bookings` | Bookings across businesses | ✅ Implemented |
| Provider bookings/calendar | `/provider/bookings/calendar` | Calendar view of bookings | ✅ Implemented |
| Provider bookings/[reference] | `/provider/bookings/[reference]` | Booking detail and actions | ✅ Implemented |
| Provider checkin | `/provider/checkin` | Check-in panel with QR token verification | ✅ Implemented |
| Provider customers | `/provider/customers` | Customer list and details | ✅ Implemented |
| Provider messages | `/provider/messages` | Provider conversations | ✅ Implemented |
| Provider messages/[id] | `/provider/messages/[id]` | Message thread detail | ✅ Implemented |
| Provider staff | `/provider/staff` | Staff membership and access | ✅ Implemented |
| Provider payouts | `/provider/payouts` | Payout ledger and requests | ✅ Implemented |
| Provider commissions | `/provider/commissions` | Commission earned and pending | ✅ Implemented |
| Provider reports | `/provider/reports` | Business reports | ✅ Implemented |
| Provider wallet | `/provider/wallet` | Balances and withdrawals | ✅ Implemented |
| Provider inventory | `/provider/inventory` | Inventory CRUD per vertical | ✅ Implemented |
| Provider departures | `/provider/departures` | Travel departure management | ✅ Implemented |
| Provider vehicles | `/provider/vehicles` | Vehicle inventory | ✅ Implemented |
| Provider services | `/provider/services` | Appointment services | ✅ Implemented |
| Provider events | `/provider/events` | Event management | ✅ Implemented |
| Provider tickets | `/provider/tickets` | Ticket management | ✅ Implemented |
| Provider packages | `/provider/packages` | Package entitlements | ✅ Implemented |
| Provider team | `/provider/team` | Staff membership and roles | ✅ Implemented |

---

## 5. AGENT WORKSPACE

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Agent dashboard | `/agent` | Unified agent dashboard | ✅ Implemented |
| Agent customers | `/agent/customers` | Assigned customer leads | ✅ Implemented |
| Agent bookings | `/agent/bookings` | Assigned bookings | ✅ Implemented |
| Agent commissions | `/agent/commissions` | Commission earned and pending | ✅ Implemented |
| Agent reports | `/agent/reports` | Agent reports | ✅ Implemented |

---

## 6. PLATFORM ADMINISTRATION

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Super admin | `/admin` | Platform-wide overview | ✅ Implemented |
| Marketplaces | `/admin/marketplaces` | Marketplace configuration and status | ✅ Implemented |
| Categories | `/admin/categories` | Category Master and taxonomy | ✅ Implemented |
| Listing review | `/admin/review/listings` | Listing queue and decisions | ✅ Implemented |
| Provider verification | `/admin/review/providers` | Provider documents and verification | ✅ Implemented |
| Booking review | `/admin/review/bookings` | Booking exceptions and review | ✅ Implemented |
| Customer support | `/admin/support` | Cases, enquiries and escalations | ✅ Implemented |
| User management | `/admin/users` | Account administration | ✅ Implemented |
| Business management | `/admin/businesses` | Business records and access | ✅ Implemented |
| Financial configuration | `/admin/finance` | Financial rules and controls | ✅ Implemented |
| Commission configuration | `/admin/finance/commissions` | Commission policies and versions | ✅ Implemented |
| Packages configuration | `/admin/commercial/packages` | Package rules and limits | ✅ Implemented |
| System configuration | `/admin/settings` | Platform settings | ✅ Implemented |
| Security | `/admin/security` | Access, sessions and security events | ✅ Implemented |
| Audit | `/admin/audit` | Administrative activity and evidence | ✅ Implemented |
| Monitoring | `/admin/monitoring` | Application and integration health | ✅ Implemented |
| Payments | `/admin/payments` | Financial reconciliation | ✅ Implemented |
| Transactions | `/admin/transactions` | Transaction history | ✅ Implemented |
| Refunds | `/admin/refunds` | Refund management (approve/reject/process) | ✅ Implemented |
| Reconciliation | `/admin/reconciliation` | Full financial reconciliation | ✅ Implemented |
| Coupons | `/admin/coupons` | Coupon creation, limits, redemption and reporting | ✅ Implemented |
| Promotions | `/admin/promotions` | Campaigns, offers, discount rules | ✅ Implemented |
| Integrations | `/admin/integrations` | Connected systems and available integrations | ✅ Implemented |
| Plugins | `/admin/plugins` | Installed plugins, versions and compatibility | ✅ Implemented |
| Notifications | `/admin/notifications` | Delivery and notification records | ✅ Implemented |
| Integrations accounts | `/admin/integrations/accounts` | Manage authorised external accounts | ✅ Implemented |
| Integrations logs | `/admin/integrations/logs` | Delivery failures, errors and retries | ✅ Implemented |
| Settings | `/admin/settings` | Platform configuration | ✅ Implemented |
| Marketplaces (admin) | `/admin/marketplaces` | Marketplace configuration (duplicate) | ✅ Implemented |
| Commercial | `/admin/commercial` | Packages, subscriptions, promotions | ✅ Implemented |
| Operations | `/admin/operations` | Logistics, imports, exceptions | ✅ Implemented |
| Reports (admin) | `/admin/reports` | Paginated totals, status breakdowns and financial reports | ✅ Implemented |

---

## 7. WORKSPACE (INTERNAL OPERATIONS)

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Workspace overview | `/workspace` | Assigned work, priorities, deadlines and notifications | ✅ Implemented |
| Tasks | `/workspace/tasks` | My tasks, team tasks, task detail and assignment | ✅ Implemented |
| Projects | `/workspace/projects` | Project overview, milestones and responsibilities | ✅ Implemented |
| Approvals | `/workspace/approvals` | Review, approve, reject and request changes | ✅ Implemented |
| Roles and permissions | `/workspace/roles` | Role definitions and permission matrix | ✅ Implemented |
| Approvals queue | `/workspace/approvals` | Pending review and approval items | ✅ Implemented |
| Calendar | `/workspace/calendar` | Meetings, appointments, deadlines and availability | ✅ Implemented |
| Daily reports | `/workspace/reports` | Operational updates and reports | ✅ Implemented |
| AI agents | `/workspace/agents` | Agent activity, runs, suggestions and approval pauses | ✅ Implemented |
| Agent monitoring | `/workspace/agents/monitoring` | Failures, alerts, repeated actions and intervention | ✅ Implemented |
| Audit | `/workspace/audit` | Actor, action, record and decision history | ✅ Implemented |

---

## 8. API ROUTES (SERVER-SIDE)

| Route | Method | Purpose | Status |
|-------|--------|---------|--------|
| /api/v1/auth/me | GET | Get current user session | ✅ Implemented |
| /api/v1/auth/login | POST | Sign in | ✅ Implemented |
| /api/v1/auth/register | POST | Register account | ✅ Implemented |
| /api/v1/auth/logout | POST | Sign out | ✅ Implemented |
| /api/v1/listings | GET/POST | List/create listings | ✅ Implemented |
| /api/v1/listings/[id] | GET/PATCH | View/update listing | ✅ Implemented |
| /api/v1/listings/[id]/actions | POST | Submit for review, approve, reject, archive, duplicate, restore | ✅ Implemented |
| /api/v1/listings/[id]/inventory | GET | Get inventory for listing | ✅ Implemented |
| /api/v1/listings/[id]/inventory/[kind]/[itemId] | PATCH | Update inventory item | ✅ Implemented |
| /api/v1/listings/[id]/inventory/[kind] | GET | List inventory items | ✅ Implemented |
| /api/v1/bookings | GET/POST | List/create bookings (with idempotency key) | ✅ Implemented |
| /api/v1/bookings/[id] | GET/PATCH/DELETE | View/update/cancel booking | ✅ Implemented |
| /api/v1/bookings/track | POST | Retrieve booking by reference + contact | ✅ Implemented |
| /api/v1/bookings/[id]/approve | POST | Host approval | ✅ Implemented |
| /api/v1/bookings/[id]/decline | POST | Host decline | ✅ Implemented |
| /api/v1/bookings/[id]/cancel | POST | Cancel booking | ✅ Implemented |
| /api/v1/bookings/[id]/complete | POST | Mark completed | ✅ Implemented |
| /api/v1/bookings/[id]/checkin | POST | Check in with QR token | ✅ Implemented |
| /api/v1/payments | GET/POST | List payments (by scope) | ✅ Implemented |
| /api/v1/payments/[id] | GET | Get payment detail | ✅ Implemented |
| /api/v1/payments/[id]/simulate | POST | Simulate payment success/failed (TEST_SIMULATOR) | ✅ Implemented |
| /api/v1/payments/callbacks/[provider] | POST | M-Pesa/Daraja/card webhook callbacks | ✅ Implemented |
| /api/v1/bookings/listings/[id]/slots | GET | Get available departures for travel listing | ✅ Implemented |
| /api/v1/conversations | GET/POST | List/create conversations | ✅ Implemented |
| /api/v1/conversations/[id] | GET/PATCH | View/update conversation | ✅ Implemented |
| /api/v1/admin/overview | GET | Platform-wide statistics | ✅ Implemented |
| /api/v1/admin/users | GET | Users with role filter | ✅ Implemented |
| /api/v1/admin/users/[id] | PATCH | User management | ✅ Implemented |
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
| /api/v1/platform/records | GET/POST | Records module (tasks, projects, approvals, etc.) | ✅ Implemented |

---

## 8. STATE MANAGEMENT

### 8.1 Booking Statuses (6 verticals shared)

| Status | Meaning |
|---|---|
| DRAFT | Customer or provider has not submitted the booking |
| PENDING_HOST | Waiting for provider approval |
| PENDING_PAYMENT | Payment is required |
| PAYMENT_PROCESSING | Payment provider is processing the transaction |
| CONFIRMED | All configured confirmation conditions have been satisfied |
| DECLINED | Host or platform declined the request |
| EXPIRED | Request or inventory hold expired |
| CANCEL_REQUESTED | Cancellation has been requested |
| CANCELLED | Cancellation has been completed |
| REFUND_PENDING | Refund is awaiting processing |
| PARTIALLY_REFUNDED | Some money has been refunded |
| REFUNDED | Required refund completed |
| COMPLETED | Service has been delivered |
| NO_SHOW | Customer did not attend |

### 8.2 Payment Statuses

| Status | Meaning |
|---|---|
| UNPAID | No successful payment |
| PENDING | Payment request initiated |
| PROCESSING | Provider processing |
| PAID | Verified successful payment |
| PARTIALLY_PAID | Required partial amount received |
| FAILED | Payment failed |
| CANCELLED | Payment request cancelled |
| REFUND_PENDING | Refund requested |
| PARTIALLY_REFUNDED | Partial refund completed |
| REFUNDED | Refund completed |

### 8.3 Notification States

| State | Description |
|---|---|
| GENERATED | Message generated, not yet sent |
| QUEUED | Queued for delivery |
| SENT | Sent to provider |
| DELIVERED | Provider confirmed delivery |
| FAILED | Delivery failed |
| NOT_CONFIGURED | Provider not configured |

### 8.4 Listing Statuses

| Status | Meaning |
|---|---|
| DRAFT | Draft version, not submitted for review |
| PENDING_REVIEW | Submitted for marketplace review |
| CHANGES_REQUESTED | Changes requested by reviewer |
| APPROVED | Approved by reviewer (not yet published) |
| LIVE | Published and visible to public |
| REJECTED | Rejected by reviewer |
| SUSPENDED | Temporarily suspended |
| ARCHIVED | Archived (preserves history, not deletable) |

### 8.5 Hold Duration

- `HOLD_MINUTES = 15` — 15-minute inventory holds
- Expired holds release inventory automatically
- Failed payments release inventory according to retry policy

### 8.5 Enquiry-Only Stays

- Display **Price on request**, never "Free booking per night"
- Missing price stays `null` (Price on request)
- Do not treat a missing price as zero
- Do not show an enquiry-only listing as instantly bookable

---

## 9. ERROR HANDLING STATES

Every page must have defined states:

| State | Description |
|---|---|
| Loading | Data is being fetched from API |
| Empty | No data available (explain how to proceed) |
| Error | API call failed (give useful next action) |
| Success | Operation completed successfully |
| Retry | Network error, offer retry option |

---

## 10. RESPONSIVE BREAKPOINTS

- Mobile: < 640px (sm)
- Tablet: 640px – 1024px (md)
- Desktop: 1024px – 1536px (lg)
- Large: > 1536px (xl)

All forms and interfaces must be responsive and tested on mobile devices.

---

## 11. COMPONENT INVENTORY

| Component | Purpose | Status |
|---|---|---|
| CheckInPanel | QR token scanner/check-in panel | ✅ Implemented |
| CheckInHistoryTable | Paginated check-in register | ✅ Implemented |
| PriceBreakdown | Price breakdown display | ✅ Implemented |
| BookingWidgets | Booking-related UI widgets | ✅ Implemented |
| ListingCard | Listing card for search results | ✅ Implemented |
| ListingDetail | Detailed listing view | ✅ Implemented |
| Nav | Navigation component | ✅ Implemented |
| QRImage | QR code generation/display | ✅ Implemented |
| SiteHeader | Site header component | ✅ Implemented |
| SiteFooter | Site footer component | ✅ Implemented |
| UI | UI utility components | ✅ Implemented |
| Providers | Provider-related components | ✅ Implemented |
| WorkspaceShell | Workspace layout shell | ✅ Implemented |
| InventoryManager | Schema-driven inventory CRUD | ✅ Implemented |

---

## 12. FORM FIELDS BY VERTICAL

### 3.1 Stays Form Fields

- title, summary, description
- country, destination, town, address
- lat, lng (map coordinates)
- images (array of URLs)
- attrs (JSON: unit types, rates, amenities, etc.)
- currency (KES/USD)
- price_from (null for enquiry-only)
- pricing_basis (per unit per night, or null for enquiry)
- deposit_policy (FULL/PERCENT/FIXED/ENQUIRY/PAY_LATER)
- deposit_value (0 for ENQUIRY/PAY_LATER)
- cancellation_policy (textarea)
- booking_mode (INSTANT/REQUEST/ENQUIRY)

### 3.2 Venues Form Fields

- title, summary, description
- country, destination, town, address
- lat, lng
- images
- attrs (JSON: capacity layouts, hire fee, hourly rate, etc.)
- currency
- price_from (minimum hourly rate)
- pricing_basis (per hour)
- deposit_policy
- deposit_value
- cancellation_policy
- booking_mode

### 3.3 Vehicle Hire Form Fields

- title, summary, description
- country, destination, town, address
- lat, lng
- images
- attrs (JSON: vehicle details, rate, etc.)
- currency
- price_from (daily rate)
- pricing_basis (per day)
- deposit_policy
- deposit_value
- cancellation_policy
- booking_mode

### 3.4 Appointments Form Fields

- title, summary, description
- country, destination, town, address
- lat, lng
- images
- attrs (JSON: services, staff, schedules, etc.)
- currency
- price_from (minimum service price)
- pricing_basis (per service)
- deposit_policy
- deposit_value
- cancellation_policy
- booking_mode

### 3.5 Travel Form Fields

- title, summary, description
- destination, region, country
- itinerary (day-by-day plan)
- group (min/max participants)
- pricing (adult/child/private)
- inclusions, exclusions
- departure schedule (dates, times, seats, prices)
- policies (cancellation, rescheduling, deposit)
- publication status

### 3.6 Events Form Fields

- title, summary, description
- event category
- organiser, venue, location
- starts_at, ends_at
- sessions (name, starts_at, ends_at)
- ticket types (price, quantity, restrictions)
- sales opening/closing dates
- age restrictions
- terms, cancellation and refund policy
- images, promotional media

---

## 13. VALIDATION RULES

### 13.1 Required Fields (per vertical)

- **All verticals:** title (min 3 chars), summary (min 10 chars), description (min 20 chars)
- **Stays:** at least one unit type, each unit must have base_rate (or enquiry mode)
- **Venues:** at least one space, each space must have hourly_rate > 0
- **Vehicle Hire:** at least one vehicle, each vehicle must have daily_rate > 0
- **Appointments:** at least one service, each service must have price > 0
- **Travel:** at least one future OPEN departure, each departure must have price_adult > 0 and seats_total > 0
- **Events:** at least one active session, at least one ticket type, each ticket must have price > 0 and quantity_total > 0

### 13.2 Currency Validation

- Currency must be one of: KES, USD
- Invalid currency must reject form submission

### 13.3 Price Validation

- price_from must be null for enquiry-only listings (booking_mode=ENQUIRY or deposit_policy=ENQUIRY)
- price_from must be a positive number for bookable listings
- pricing_basis must be consistent with vertical (per unit per night for stays, per hour for venues, etc.)

### 13.4 Date Validation

- Travel departure dates must be valid YYYY-MM-DD format
- Event sales start must be before sales end
- Booking check-in/check-out dates must be valid and check-out > check-in

---

## 14. ACCESSIBILILITY REQUIREMENTS

- All forms must have accessible labels
- Validation errors must be announced to screen readers
- Color contrast must meet WCAG AA standards
- Keyboard navigability for all interactive elements
- Focus management for modals and error panels
- Empty states must describe how to proceed

---

## 15. MOBILE SPECIFICS

- Forms must be touch-friendly (minimum 44px touch targets)
- Navigation must work on mobile (hamburger menu, back button)
- Images must not overflow on mobile
- Text must be readable without zoom
- Forms must not require horizontal scrolling
- Error messages must be visible and tappable

---

## 16. RELATED DOCUMENTATION

- `01-PLATFORM-ARCHITECTURE.md` — Overall platform structure
- `00-PROJECT-CHARTER.md` — Project scope and boundaries
- `04-BOOKINGS-AND-STAYS-SPECIFICATION.md` — Booking vertical details
- `02-MARKETPLACE-MASTER-MAP.md` — Marketplace master map
- `IMPLEMENTATION-PLAN.md` — Planned work order
- `DEVELOPER-HANDOVER.md` — File-by-file implementation specification
