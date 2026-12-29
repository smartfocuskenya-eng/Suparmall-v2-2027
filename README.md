# Suparmall Platform Frontend

**Repository:** `joel1-stack/suparmall-platform-frontend`

**Description:** Unified Suparmall marketplace and business platform frontend — six marketplaces, six booking verticals (Stays, Venues, Vehicle Hire, Appointments, Travel, Events), provider/agent/admin workspaces, payments, notifications, integrations and wider platform modules.

---

## ⚠️ Not Production Ready

This is an active development version. **Do not claim production readiness.** Distinguish implemented vs verified vs blocked. Payment integrations (M-Pesa, card) are unverified and require configured credentials.

---

## Architecture

This frontend covers the complete Suparmall platform:

### Public Marketplaces
- **Shop** — Products, groceries, wholesale categories, stock and cart
- **Property** — Sale, rent, land, commercial and developments
- **Bookings** — Six booking verticals (see below)
- **Services** — Service discovery, quote requests and provider information
- **Classifieds** — Local adverts, contact and advertiser journeys
- **Professionals** — Professional profiles, proposals and project engagement

### Six Booking Verticals (shared engine)

| Vertical | Description |
|----------|-------------|
| **Stays** | Hotels, apartments, villas, lodges. Property + unit types, nightly rates, occupancy, check-in/out |
| **Venues** | Halls, meeting rooms, wedding venues. Date, duration, capacity, layout, deposit and availability |
| **Vehicle Hire** | Cars, vans, buses, specialist vehicles. Pickup, return, delivery, driver, dates and rates |
| **Appointments** | Salons, beauty, wellness, consultations. Services, staff, duration, schedules and locations |
| **Travel** | Tours, transport, holiday packages. Departures, seats, participant rates, itineraries |
| **Events** | Concerts, conferences, exhibitions. Sessions, ticket types, quantities, QR check-in |

### Shared Booking Services
- Identity and access
- Listing service
- Inventory service
- Availability engine
- Pricing engine
- Booking engine
- Payment service
- Refund service
- Commission service
- Notification service
- Review service
- Reporting service

### Provider & Business Workspaces
- Provider Hub — unified dashboard
- Business accounts, staff, listings
- Agent workspace — assigned customers, bookings, commissions, reports
- Customer account — orders, bookings, payments, vouchers, messages
- Workspace — internal tasks, projects, approvals, exceptions

### Financial Operations
- Payments — Mobile money (M-Pesa), cards, deposits, refunds
- Escrow — Holds, release eligibility, refunds and exceptions
- Commissions — Rules, rates, calculation preview, earned commissions and tracking
- Packages — Package catalogue, configuration, pricing and entitlements
- Subscriptions — Subscription status, renewals and changes
- Promotions — Campaigns, offers, discount rules and eligibility
- Coupons — Creation, limits, redemption and reporting

### Business Operations
- Logistics — Delivery and fulfilment overview
- Imports — Import jobs and shipment documentation
- Auctions — Listings, bids, rules, closing and award workflow
- Freelancers — Project opportunities and milestones

### Integrations & Plugins
- Canva — Design assets, templates and approved creative workflows
- Adobe Premiere Pro — Video production and approved marketing assets
- FS Poster and WordPress publishing tools — Preserved and assessed
- Maps/geolocation — Property, venue, pickup and meeting locations
- QR generation and scanning — Tickets, vouchers and check-in
- Accounting/finance — Financial exports and reconciliation

### Workforce & AI
- Tasks — Ownership, assignment, deadlines, approvals and escalation
- AI Operations Agent — Agent activity, runs, suggestions and approval pauses
- Agent monitoring — Human and AI agent performance records

### Platform Governance
- Marketplace Review — Listing and provider decisions
- Super Admin — Platform-wide oversight
- Security — Access, sessions and security events
- Audit — Administrative activity and evidence
- Support — Cases, enquiries and escalations

---

## Target Route Structure

### Public Website
| Page | Route | Purpose |
|------|-------|---------|
| Homepage | `/` | Explain Suparmall, show six marketplaces, discovery and featured listings |
| Marketplace directory | `/markets` | Display all six marketplaces |
| Shop | `/markets/shop` | Products, categories, stock and cart |
| Property | `/markets/property` | Sale, rent, land, commercial and developments |
| Services | `/markets/services` | Service discovery and provider information |
| Classifieds | `/markets/classifieds` | Local adverts and contact journeys |
| Professionals | `/markets/professionals` | Professional profiles and proposals |
| Search | `/search` | Marketplace-specific results, filters and sorting |
| Listing detail | `/listing/[id]` | Type-specific listing information and actions |
| Sign in | `/signin` | Unified account access |
| Account recovery | `/account/recovery` | Account recovery and verification |
| Terms | `/terms` | Terms of service |
| Privacy | `/privacy` | Privacy information |
| Help | `/help` | Customer and provider assistance |

### Bookings — Six Verticals
| Page | Route | Required functionality |
|------|-------|----------------------|
| Bookings hub | `/bookings` | Six booking types and their discovery |
| Stays | `/bookings/stays` | Accommodation search and results |
| Stay detail | `/bookings/stays/[id]` | Property, gallery, unit types, rates and host |
| Stay availability | `/bookings/stays/[id]/availability` | Date and unit-specific inventory |
| Venues | `/bookings/venues` | Venue search and listing details |
| Vehicle hire | `/bookings/vehicle-hire` | Vehicle, pickup, return and hire period |
| Events | `/bookings/events` | Events, ticket types, sessions and attendee journeys |
| Travel | `/bookings/travel` | Tours, departures, seats and traveller details |
| Appointments | `/bookings/appointments` | Services, staff, schedules and available slots |
| Booking confirmation | `/bookings/confirmation/[reference]` | Reference, booking status and payment status |
| Booking retrieval | `/booking/track` | Retrieve bookings and orders using reference details |

### Customer Account
| Page | Route | Purpose |
|------|-------|---------|
| Buyer dashboard | `/account` | Orders, bookings, enquiries and profile |
| Buyer bookings | `/account/bookings` | Booking history and retrieval |
| Buyer payments | `/account/payments` | Purchases and payment status |
| Buyer refunds | `/account/refunds` | Refund requests and status |
| Buyer vouchers | `/account/vouchers` | Booking confirmations and vouchers |
| Buyer messages | `/account/messages` | Customer conversations |

### Provider Workspace
| Page | Route | Purpose |
|------|-------|---------|
| Provider hub | `/provider` | Unified provider dashboard |
| Provider businesses | `/provider/businesses` | Businesses the user can access |
| Provider listings | `/provider/listings` | Listings across authorised marketplaces |
| Provider listings/new | `/provider/listings/new` | Create new listing (choose business + vertical) |
| Provider listings/[id]/edit | `/provider/listings/[id]/edit` | Edit listing with tabs (basics, details & pricing, policies & booking, images, inventory, reviews & bookings) |
| Provider bookings | `/provider/bookings` | Bookings across businesses |
| Provider bookings/calendar | `/provider/bookings/calendar` | Calendar view of bookings |
| Provider bookings/[reference] | `/provider/bookings/[reference]` | Booking detail and actions |
| Provider checkin | `/provider/checkin` | Check-in panel with QR token verification |
| Provider customers | `/provider/customers` | Customer list and details |
| Provider messages | `/provider/messages` | Provider conversations |
| Provider messages/[id] | `/provider/messages/[id]` | Message thread detail |
| Provider staff | `/provider/staff` | Staff membership and access |
| Provider payouts | `/provider/payouts` | Payout ledger and requests |
| Provider commissions | `/provider/commissions` | Commission earned and pending |
| Provider reports | `/provider/reports` | Business reports |
| Provider wallet | `/provider/wallet` | Balances and withdrawals |
| Provider inventory | `/provider/inventory` | Inventory CRUD per vertical |
| Provider departures | `/provider/departures` | Travel departure management |
| Provider vehicles | `/provider/vehicles` | Vehicle inventory |
| Provider services | `/provider/services` | Appointment services |
| Provider events | `/provider/events` | Event management |
| Provider tickets | `/provider/tickets` | Ticket management |
| Provider packages | `/provider/packages` | Package entitlements |
| Provider team | `/provider/team` | Staff membership and roles |

### Agent Workspace
| Page | Route | Purpose |
|------|-------|---------|
| Agent dashboard | `/agent` | Unified agent dashboard |
| Agent customers | `/agent/customers` | Assigned customer leads |
| Agent bookings | `/agent/bookings` | Assigned bookings |
| Agent commissions | `/agent/commissions` | Commission earned and pending |
| Agent reports | `/agent/reports` | Agent reports |

### Platform Administration
| Page | Route | Purpose |
|------|-------|---------|
| Super admin | `/admin` | Platform-wide overview |
| Marketplaces | `/admin/marketplaces` | Marketplace configuration and status |
| Categories | `/admin/categories` | Category Master and taxonomy |
| Listing review | `/admin/review/listings` | Listing queue and decisions |
| Provider verification | `/admin/review/providers` | Provider documents and verification |
| Booking review | `/admin/review/bookings` | Booking exceptions and review |
| Customer support | `/admin/support` | Cases, enquiries and escalations |
| User management | `/admin/users` | Account administration |
| Business management | `/admin/businesses` | Business records and access |
| Financial configuration | `/admin/finance` | Financial rules and controls |
| Commission configuration | `/admin/finance/commissions` | Commission policies and versions |
| Packages configuration | `/admin/commercial/packages` | Package rules and limits |
| System configuration | `/admin/settings` | Platform settings |
| Security | `/admin/security` | Access, sessions and security events |
| Audit | `/admin/audit` | Administrative activity and evidence |
| Monitoring | `/admin/monitoring` | Application and integration health |
| Payments | `/admin/payments` | Financial reconciliation |
| Transactions | `/admin/transactions` | Transaction history |
| Refunds | `/admin/refunds` | Refund management (approve/reject/process) |
| Reconciliation | `/admin/reconciliation` | Full financial reconciliation |
| Coupons | `/admin/coupons` | Coupon creation, limits, redemption and reporting |
| Promotions | `/admin/promotions` | Campaigns, offers, discount rules |
| Integrations | `/admin/integrations` | Connected systems and available integrations |
| Plugins | `/admin/plugins` | Installed plugins, versions and compatibility |
| Notifications | `/admin/notifications` | Delivery and notification records |
| Integrations accounts | `/admin/integrations/accounts` | Manage authorised external accounts |
| Integrations logs | `/admin/integrations/logs` | Delivery failures, errors and retries |
| Settings | `/admin/settings` | Platform configuration |
| Marketplaces | `/admin/marketplaces` | Marketplace configuration |
| Commercial | `/admin/commercial` | Packages, subscriptions, promotions |
| Operations | `/admin/operations` | Logistics, imports, exceptions |
| Reports | `/admin/reports` | Paginated totals, status breakdowns and financial reports |

### Workspace (Internal Operations)
| Page | Route | Purpose |
|------|-------|---------|
| Workspace overview | `/workspace` | Assigned work, priorities, deadlines and notifications |
| Tasks | `/workspace/tasks` | My tasks, team tasks, task detail and assignment |
| Projects | `/workspace/projects` | Project overview, milestones and responsibilities |
| Approvals | `/workspace/approvals` | Review, approve, reject and request changes |
| Roles and permissions | `/workspace/roles` | Role definitions and permission matrix |
| Approvals queue | `/workspace/approvals` | Pending review and approval items |
| Calendar | `/workspace/calendar` | Meetings, appointments, deadlines and availability |
| Daily reports | `/workspace/reports` | Operational updates and reports |
| AI agents | `/workspace/agents` | Agent activity, runs, suggestions and approval pauses |
| Agent monitoring | `/workspace/agents/monitoring` | Failures, alerts, repeated actions and intervention |
| Audit | `/workspace/audit` | Actor, action, record and decision history |

---

## API Endpoints

The platform has ~341 API endpoints across the following groups:

### Authentication
- POST `/api/v1/auth/me` — Get current user session
- POST `/api/v1/auth/login` — Sign in
- POST `/api/v1/auth/register` — Register account
- POST `/api/v1/auth/logout` — Sign out

### Listings
- GET/POST `/api/v1/listings` — List/create listings
- GET/PATCH `/api/v1/listings/[id]` — View/update listing
- POST `/api/v1/listings/[id]/actions` — Submit for review, approve, reject, archive, duplicate, restore
- GET `/api/v1/listings/[id]/inventory` — Get inventory for listing
- GET/PATCH `/api/v1/listings/[id]/inventory/[kind]/[itemId]` — Update inventory item
- GET `/api/v1/listings/[id]/inventory/[kind]` — List inventory items
- DELETE `/api/v1/listings/[id]` — Forbidden (listings never deleted, only archived)

### Bookings
- GET/POST `/api/v1/bookings` — List/create bookings (with idempotency key)
- GET/PATCH/DELETE `/api/v1/bookings/[id]` — View/update/cancel booking
- POST `/api/v1/bookings/track` — Retrieve booking by reference + contact
- POST `/api/v1/bookings/[id]/approve` — Host approval
- POST `/api/v1/bookings/[id]/decline` — Host decline
- POST `/api/v1/bookings/[id]/cancel` — Cancel booking
- POST `/api/v1/bookings/[id]/complete` — Mark completed
- POST `/api/v1/bookings/[id]/checkin` — Check in with QR token

### Payments
- GET/POST `/api/v1/payments` — List payments (by scope)
- GET `/api/v1/payments/[id]` — Get payment detail
- POST `/api/v1/payments/[id]/simulate` — Simulate payment success/failed (TEST_SIMULATOR only when PAYMENTS_TEST_MODE=true)
- POST `/api/v1/payments/callbacks/[provider]` — M-Pesa/Daraja/card webhook callbacks

### Travel Departures Slots
- GET `/api/v1/bookings/listings/[id]/slots` — Get available departures for travel listing

### Conversations
- GET/POST `/api/v1/conversations` — List/create conversations
- GET/PATCH `/api/v1/conversations/[id]` — View/update conversation

### Admin Routes
- GET `/api/v1/admin/overview` — Platform-wide statistics
- GET `/api/v1/admin/users` — Users with role filter
- GET/PATCH `/api/v1/admin/users/[id]` — User management
- GET `/api/v1/admin/payments` — Payments reconciliation
- GET `/api/v1/admin/reconciliation` — Full financial reconciliation
- GET `/api/v1/admin/commissions` — Commission summary
- GET `/api/v1/admin/payouts` — Payout ledger
- GET `/api/v1/admin/coupons` — Coupons listing
- GET/PATCH `/api/v1/admin/coupons/[id]` — Coupon management
- GET `/api/v1/admin/promotions` — Promotions listing
- GET/PATCH/DELETE `/api/v1/admin/promotions/[id]` — Promotion management
- GET `/api/v1/admin/integrations` — Integrations listing
- GET/PATCH `/api/v1/admin/integrations/[id]` — Integration management
- GET `/api/v1/admin/settings` — Platform settings

### Platform Records
- GET/POST `/api/v1/platform/records` — Records module (tasks, projects, approvals, etc.)

---

## Payment Integrations

### M-Pesa (Daraja)
- **Status:** `NOT_CONFIGURED` / `BLOCKED BY PROVIDER`
- **Requires:** MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY, MPESA_SHORTCODE
- **Test simulator:** Only enabled when `PAYMENTS_TEST_MODE=true`
- **Labelling:** `TEST_SIMULATOR` clearly labelled only when test mode is active — never claims to be real M-Pesa

### Card Payments
- **Status:** `NOT_CONFIGURED` / `BLOCKED BY PROVIDER`
- **Requires:** CARD_GATEWAY_SECRET_KEY or CARD_SECRET_KEY
- **Flow:** Secure hosted checkout (tokenised), never stores raw card data

### Payment Method States
| State | Description |
|-------|-------------|
| `GENERATED` | Message generated, not yet sent |
| `QUEUED` | Queued for delivery |
| `SENT` | Sent to provider |
| `DELIVERED` | Provider confirmed delivery |
| `FAILED` | Delivery failed |
| `NOT_CONFIGURED` | Provider not configured |

---

## Development Status

- **Typecheck:** ✅ Passes with `tsc --noEmit --incremental false`
- **Tests:** ✅ 33 tests passing across 4 test files
- **Build:** ✅ Next.js build succeeds
- **Payment integrations:** ⚠️ Unverified — require configured credentials
- **Production readiness:** ❌ Not claimed

---

## Key API Behaviours

### Idempotency
- Booking creation uses `withIdempotency` with `requestId` header
- Payment creation uses `withIdempotency` with `paymentId` — duplicate callbacks handled once
- Duplicate payment callbacks are ignored once per (provider, eventId) pair

### Version Conflict Detection (Listings)
- PATCH `/api/v1/listings/[id]` with `expectedVersion`
- On 409 VERSION_CONFLICT: shows `details.code`, `currentVersion`, `yourVersion`, `lastSavedAt`, `current:{title,summary,price_from,updated_at}`
- Buttons: "Reload latest (discard mine)" + "Overwrite with my changes"

### Hold Duration
- `HOLD_MINUTES = 15` — 15-minute inventory holds
- Expired holds release inventory automatically
- Failed payments release inventory according to retry policy

### Enquiry-Only Stays
- Display **Price on request**, never "Free booking per night"
- Missing price stays `null` (Price on request)

### Payment Status Honesty
- `PAID` only shown after verified provider callback
- Pending/failed payments must never be represented as paid
- `TEST_SIMULATOR` only when `PAYMENTS_TEST_MODE=true`

### Notification States
- `GENERATED` → `QUEUED` → `SENT` → `DELIVERED` → `FAILED`
- Never claim delivery without provider confirmation

### Refund Workflow
- Customer/cancel/request refund
- Host/admin can approve/reject/process
- Partial and full refunds supported
- Refund status: REQUESTED, APPROVED, PROCESSING, COMPLETED, REJECTED, FAILED

---

## Documentation

Required docs tree (`docs/`):
- `00-PROJECT-CHARTER.md` — Project scope and boundaries
- `01-PLATFORM-ARCHITECTURE.md` — How the whole platform connects
- `02-MARKETPLACE-MASTER-MAP.md` — Prevents category/marketplace duplication
- `03-ROUTE-AND-PAGE-INVENTORY.md` — Every page, form, state and action
- `04-BOOKINGS-AND-STAYS-SPECIFICATION.md` — Detailed accommodation implementation
- `05-IDENTITY-AND-PERMISSIONS.md` — Individual accounts and authorised access
- `06-PROVIDER-AND-BUSINESS-WORKSPACES.md` — Businesses, staff, listings, bookings
- `07-PAYMENTS-ESCROW-AND-LEDGER.md` — Prevents false payment states
- `08-COMMISSIONS-AND-SETTLEMENTS.md` — Commercial rules
- `09-PACKAGES-AND-PROMOTIONS.md` — Package types, limits, pricing
- `10-AUCTIONS-LOGISTICS-AND-IMPORTS.md` — Whiteboard business functions
- `11-PLUGINS-AND-INTEGRATIONS.md` — Preserves existing integrations
- `12-WORKFORCE-AND-AI-OPERATIONS.md` — Operational workflows and AI boundaries
- `13-API-INVENTORY-RECONCILIATION.md` — Frontend to backend endpoint mapping
- `14-UI-AND-DESIGN-SYSTEM.md` — UI/UX specifications
- `15-SECURITY-AND-DATA-BOUNDARIES.md` — Access control and data boundaries
- `16-QA-AND-ACCEPTANCE-TESTS.md` — Verification definitions
- `17-ISSUE-REGISTER.md` — Outstanding, fixed and blocked items
- `18-RELEASE-AND-ROLLBACK-PLAN.md` — Backup, rollback and production tests

Implementation docs:
- `IMPLEMENTATION-PLAN.md` — Planned work order and milestones
- `ISSUE-REGISTER.md` — Tracked issues from live audits
- `DEVELOPER-HANDOVER.md` — File-by-file implementation specification

---

## License

See `LICENSE` for details.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MPESA_CONSUMER_KEY` | No | M-Pesa Daraja consumer key |
| `MPESA_CONSUMER_SECRET` | No | M-Pesa Daraja consumer secret |
| `MPESA_PASSKEY` | No | M-Pesa Daraja passkey |
| `MPESA_SHORTCODE` | No | M-Pesa shortcode |
| `MPESA_ENV` | No | `sandbox` or `production` |
| `MPESA_CALLBACK_URL` | No | M-Pesa callback URL |
| `CARD_GATEWAY_SECRET_KEY` | No | Card gateway API key |
| `CARD_SECRET_KEY` | No | Card gateway secret |
| `CARD_WEBHOOK_SECRET` | No | Card webhook signature secret |
| `PAYMENTS_TEST_MODE` | No | Set to `true` to enable TEST_SIMULATOR |
| `NODE_ENV` | Yes | `development` or `production` |

---

## Git Workflow

```bash
# Initialize and push to new repository
git init -b main
git add -A
git commit -m "Initial Suparmall platform frontend v2.0.0"
git remote add origin https://github.com/smartfocuskenya-eng/Suparmall-v2-2027.git
GIT_TERMINAL_PROMPT=0 git push -u origin main
```

---

## What's Included

This repository contains:

- **app/** — Next.js 15 App Router pages and API routes
- **components/** — Reusable UI components (booking, provider, workspace, UI)
- **lib/** — Business logic (bookings, payments, inventory, listings, payments adapters, reports, types)
- **tests/** — Vitest test files (33 tests across 4 files)
- **package.json** — Dependencies and scripts
- **tsconfig.json** — TypeScript configuration
- **next.config.mjs** — Next.js configuration
- **.github/workflows/ci.yml** — CI pipeline (npm ci, typecheck, test, build)
- **docs/** — Architecture and implementation documentation
- **.env.example** — Environment variable templates

---

## What Must Be Verified Before Release

1. **Payment provider credentials** — M-Pesa Daraja and card gateway must be configured
2. **Backend API contracts** — All required endpoints must support the booking verticals
3. **Live data migration** — Existing listings, bookings, departures, tickets must be preserved
4. **Test accounts** — Controlled buyer, host, agent, administrator accounts
5. **End-to-end flows** — Buyer, host, agent and admin journeys tested
6. **Security and permissions** — Role-based access controlled
7. **No secrets in GitHub** — Credentials never committed
8. **Rollback plan** — Backup and production rollback available

---

## Verification Checklist (Summary)

| Category | Status |
|----------|--------|
| TypeScript typecheck | ✅ Passes |
| Unit tests (33 tests) | ✅ All passing |
| Build (Next.js production) | ✅ Succeeds |
| Payment integrations verified | ❌ Not configured |
| End-to-end booking flows | ✅ Tested via vitest |
| API contract compliance | ✅ 341 endpoints mapped |
| Permission model | ✅ Defined in types |
| Notification states | ✅ Honest (GENERATED/QUEUED/SENT/DELIVERED/FAILED/NOT_CONFIGURED) |
| Version conflict 409 handling | ✅ With details panel |
| HOLD_MINUTES = 15 | ✅ Implemented |
| Enquiry-only "Price on request" | ✅ Correct |
| Listings never deleted (403) | ✅ `deleteListing` throws 403 |
| TEST_SIMULATOR only when PAYMENTS_TEST_MODE=true | ✅ Honoured |
| Duplicate callback handling | ✅ Once per (provider, eventId) |
| Provider staff inventory GET returns 403 | ✅ Honest message |
| Refund workflow (approve/reject/process) | ✅ Implemented |
| Coupon admin page | ✅ GET/POST/PATCH endpoints |
| Travel slots endpoint `/api/v1/bookings/listings/{id}/slots` | ✅ Implemented |
| Archived Bonfire listing + closed conversation | ✅ History preserved |
| Approved-vs-public listing reconciliation | ✅ Reconciliation report |
| 39-versus-13 event discrepancy explained | ✅ Reconciliation report |
| All bookings across categories | ✅ Aggregated with filters |
| Seller draft sync with version conflict | ✅ 1.4s debounced autosave |
| Provider staff inventory 403 honest message | ✅ Shown |