# SUPARMALL V2 — PLATFORM ARCHITECTURE

**Repository:** `smartfocuskenya-eng/Suparmall-v2-2027`  
**Last updated:** Upon each significant commit  

---

## 1. CORE PRINCIPLES

### 1.1 One Connected Platform

All modules must operate within one connected platform, sharing:
- Identity and authentication
- Role-based permissions
- Business and team membership
- Marketplace and category configuration
- Shared listing management
- File and media management
- Notifications and communication
- Payment and financial records
- Audit trail
- Search and reporting
- Integration management

A user has one account and receives access to the modules and businesses they are authorised to manage. Do not create separate accounts for every department or marketplace.

### 1.2 Shared Booking Engine

The shared booking engine must support all six verticals:

1. **Stays** — hotels, apartments, villas and accommodation
2. **Venues** — halls, meeting rooms and event spaces
3. **Vehicle Hire** — cars, vans, buses and other hire vehicles
4. **Appointments** — salons, wellness, consultations and scheduled services
5. **Events** — concerts, conferences, exhibitions and ticketed experiences
6. **Travel** — tours, transport and holiday packages

Each vertical must have its own relevant fields and customer journey while using shared booking, inventory, payment, notification and reporting services.

### 1.3 Travel Architecture Decision

Travel must have one unified tour creation and management journey.

- Travel → Tours
- Travel → Transport
- Travel → Holiday Packages

Remove duplicate tour creation paths under Bookings and Events.

Existing tour records must be preserved and migrated into the correct Travel structure. Old routes must redirect appropriately.

Ordinary ticketed Events remain part of the Events marketplace.

---

## 2. PUBLIC MARKETPLACES

| Marketplace | Main responsibilities |
|---|---|
| Shop | Products, retail, groceries and wholesale |
| Property | Property sales, rentals, land, commercial property and developments |
| Bookings | Stays, venues, vehicle hire, appointments and events |
| Services | Service discovery, business services and service enquiries |
| Classifieds | Vehicles, electronics, phones and other classified adverts |
| Hire Professionals | Freelancers, specialists and professional services |

The marketplace structure must remain consistent across navigation, search, listing creation, categories, dashboards and administration. Do not create additional marketplaces or duplicate categories without approval.

---

## 3. BOOKING VERTICALS

Each vertical must have its own relevant fields and customer journey:

1. **Stays** — properties, unit types, nightly rates, occupancy, check-in/out
2. **Venues** — spaces, capacity layouts, deposit rules, hourly rates
3. **Vehicle Hire** — vehicles, pickup/return, delivery, driver options, mileage limits
4. **Appointments** — services, staff schedules, appointment slots, conflict prevention
5. **Travel** — tours, transport, holiday packages, departure schedule editor
6. **Events** — sessions, ticket types with QR codes, QR check-in

---

## 4. WORKSPACES

The platform must provide distinct, permission-controlled workspaces:

| Workspace | Purpose |
|---|---|
| Customer | Orders, bookings, payments, vouchers, messages and profile |
| Provider | Businesses, listings, inventory, bookings, staff and payouts |
| Agent | Assigned customers, bookings, commissions and performance |
| Marketplace Review | Listing review, provider verification and approval decisions |
| Super Admin | Platform-wide configuration, oversight and governance |
| Internal Workspace | Tasks, projects, approvals, calendars and operational reporting |

Each workspace must display only information the logged-in user is authorised to access.

### 4.1 Provider Workspace (20+ pages)

Provider hub, businesses, listings/new, listings/[id]/edit, bookings, bookings/calendar, bookings/[reference], checkin, customers, messages, messages/[id], staff, payouts, commissions, reports, wallet, inventory, departures, vehicles, services, events, tickets, packages, team.

### 4.2 Agent Workspace

Dashboard, customers, bookings, commissions, reports.

### 4.3 Admin Workspace

Super admin, marketplaces, categories, review/listings, review/providers, review/bookings, support, users, businesses, finance, finance/commissions, commercial/packages, settings, security, audit, monitoring, payments, transactions, refunds, reconciliation, coupons, promotions, integrations, plugins, notifications, integrations/accounts, integrations/logs, settings.

### 4.4 Customer Workspace

Dashboard, bookings, payments, refunds, vouchers, messages.

---

## 5. IDENTITY AND AUTHENTICATION

- Each user has one account
- Roles: CUSTOMER, PROVIDER_OWNER, PROVIDER_STAFF, AGENT, REVIEWER, FINANCE, ADMIN, SUPER_ADMIN
- Permissions enforced by backend, not merely hidden in frontend
- Business membership: a user can belong to multiple businesses with different roles
- Marketplace-specific access controlled by role and business membership

---

## 6. API INVENTORY

The platform has ~341 API endpoints across the following groups:

### Authentication
- POST /api/v1/auth/me — Get current user session
- POST /api/v1/auth/login — Sign in
- POST /api/v1/auth/register — Register account
- POST /api/v1/auth/logout — Sign out

### Listings
- GET/POST /api/v1/listings — List/create listings
- GET/PATCH /api/v1/listings/[id] — View/update listing
- POST /api/v1/listings/[id]/actions — Submit for review, approve, reject, archive, duplicate, restore
- GET /api/v1/listings/[id]/inventory — Get inventory for listing
- GET/PATCH /api/v1/listings/[id]/inventory/[kind]/[itemId] — Update inventory item
- GET /api/v1/listings/[id]/inventory/[kind] — List inventory items
- DELETE /api/v1/listings/[id] — Forbidden (listings never deleted, only archived)

### Bookings
- GET/POST /api/v1/bookings — List/create bookings (with idempotency key)
- GET/PATCH/DELETE /api/v1/bookings/[id] — View/update/cancel booking
- POST /api/v1/bookings/track — Retrieve booking by reference + contact
- POST /api/v1/bookings/[id]/approve — Host approval
- POST /api/v1/bookings/[id]/decline — Host decline
- POST /api/v1/bookings/[id]/cancel — Cancel booking
- POST /api/v1/bookings/[id]/complete — Mark completed
- POST /api/v1/bookings/[id]/checkin — Check in with QR token

### Payments
- GET/POST /api/v1/payments — List payments (by scope)
- GET /api/v1/payments/[id] — Get payment detail
- POST /api/v1/payments/[id]/simulate — Simulate payment success/failed (TEST_SIMULATOR only when PAYMENTS_TEST_MODE=true)
- POST /api/v1/payments/callbacks/[provider] — M-Pesa/Daraja/card webhook callbacks

### Travel Departures Slots
- GET /api/v1/bookings/listings/[id]/slots — Get available departures for travel listing

### Conversations
- GET/POST /api/v1/conversations — List/create conversations
- GET/PATCH /api/v1/conversations/[id] — View/update conversation

### Admin Routes
- GET /api/v1/admin/overview — Platform-wide statistics
- GET /api/v1/admin/users — Users with role filter
- GET/PATCH /api/v1/admin/users/[id] — User management
- GET /api/v1/admin/payments — Payments reconciliation
- GET /api/v1/admin/reconciliation — Full financial reconciliation
- GET /api/v1/admin/commissions — Commission summary
- GET /api/v1/admin/payouts — Payout ledger
- GET /api/v1/admin/coupons — Coupons listing
- GET/PATCH /api/v1/admin/coupons/[id] — Coupon management
- GET /api/v1/admin/promotions — Promotions listing
- GET/PATCH/DELETE /api/v1/admin/promotions/[id] — Promotion management
- GET /api/v1/admin/integrations — Integrations listing
- GET/PATCH /api/v1/admin/integrations/[id] — Integration management
- GET /api/v1/admin/settings — Platform settings
- GET/POST /api/v1/platform/records — Records module (tasks, projects, approvals, etc.)

---

## 6. TECHNICAL STACK

- **Framework:** Next.js 15.5.31 (App Router)
- **Language:** TypeScript 5.9.3
- **UI:** React 19.3.1 with CSS
- **Testing:** Vitest ^3.2.7
- **Build:** Next.js production build
- **Linting:** Included in npm run check script

---

## 7. KEY NON-FUNCTIONAL REQUIREMENTS

### 7.1 TypeScript

- `tsc --noEmit --incremental false` must pass with zero errors
- Consistent type definitions across all modules
- No `any` types where a more specific type is appropriate
- Enum and union types used for status values, payment methods, etc.

### 7.2 Responsive Design

- Mobile-first forms and interfaces
- Desktop and mobile interfaces tested
- Touch-friendly interactions where applicable
- No layout shifts or broken layouts on resize

### 7.3 Performance

- Next.js production build succeeds
- Code splitting and route-level code splitting
- Optimized images and assets
- First Load JS shared by all routes

### 7.4 Security

- Server-side permission enforcement (never rely on frontend only)
- No secrets in GitHub or client-side code
- Input validation on all API routes
- Structured logging and audit records
- CSP, XSS and CSRF protection where applicable

### 7.5 Accessibility

- Accessible labels and validation on forms
- Clear loading, success, empty and error states
- Keyboard navigability
- Screen reader friendly where applicable

---

## 7.6 Error Handling

- Consistent API error format
- Loading, empty, error and retry states on all pages
- Input validation with clear error messages
- Graceful degradation for failed API calls
- No internal stack traces exposed to customers

---

## 7.7 Data Boundaries

- Server-side data fetching (never rely on browser localStorage as permanent source of truth)
- Server-side permission enforcement
- No exposure of internal database values (IDs, raw enums, etc.) in customer-facing pages
- Audit trail for all sensitive operations
- Data validation before write operations

---

## 7.8 CI/CD

- `npm run check` — typecheck + test
- `npm run build` — production build
- CI pipeline: npm ci, typecheck, test, build
- No secrets committed to GitHub
- Environment-specific configuration via .env files

---

## 8. DOCUMENTATION TREE

The repository must include the following documentation:

```
docs/
├── 00-PROJECT-CHARTER.md — Project scope and boundaries
├── 01-PLATFORM-ARCHITECTURE.md — How the whole platform connects
├── 02-MARKETPLACE-MASTER-MAP.md — Prevents category/marketplace duplication
├── 03-ROUTE-AND-PAGE-INVENTORY.md — Every page, form, state and action
├── 04-BOOKINGS-AND-STAYS-SPECIFICATION.md — Detailed accommodation implementation
├── 05-IDENTITY-AND-PERMISSIONS.md — Individual accounts and authorised access
├── 06-PROVIDER-AND-BUSINESS-WORKSPACES.md — Businesses, staff, listings, bookings
├── 07-PAYMENTS-ESCROW-AND-LEDGER.md — Prevents false payment states
├── 08-COMMISSIONS-AND-SETTLEMENTS.md — Commercial rules
├── 09-PACKAGES-AND-PROMOTIONS.md — Package types, limits, pricing
├── 10-AUCTIONS-LOGISTICS-AND-IMPORTS.md — Whiteboard business functions
├── 11-PLUGINS-AND-INTEGRATIONS.md — Preserves existing integrations
├── 12-WORKFORCE-AND-AI-OPERATIONS.md — Operational workflows and AI boundaries
├── 13-API-INVENTORY-RECONCILIATION.md — Frontend to backend endpoint mapping
├── 14-UI-AND-DESIGN-SYSTEM.md — UI/UX specifications
├── 15-SECURITY-AND-DATA-BOUNDARIES.md — Access control and data boundaries
├── 16-QA-AND-ACCEPTANCE-TESTS.md — Verification definitions
├── 17-ISSUE-REGISTER.md — Outstanding, fixed and blocked items
├── 18-RELEASE-AND-ROLLBACK-PLAN.md — Backup, rollback and production tests
└── implementation/
    ├── IMPLEMENTATION-PLAN.md — Planned work order and milestones
    ├── ISSUE-REGISTER.md — Tracked issues from live audits
    └── DEVELOPER-HANDOVER.md — File-by-file implementation specification
```

Documentation must describe actual implementation status, not merely planned functionality.

---

## 9. CLASSIFICATION OF EXISTING MODULES

Every existing module, plugin and external service must receive one of these classifications:

| Classification | Meaning |
|---|---|
| RETAIN | Keep the existing working integration |
| IMPROVE | Keep and improve its functionality |
| MERGE | Consolidate duplicated capabilities |
| REPLACE | Replace with an approved alternative |
| REMOVE | Remove only after documented approval |
| BLOCKED | Cannot proceed because access or dependencies are missing |

Existing listings, bookings, orders, customers, departures, payments and business records must not be deleted or overwritten during development or migration.

---

## 10. IMPLEMENTATION STAGES

The developer must work through controlled delivery stages (Stages 1-7, may overlap):

### Stage 1 — Repository assessment
- Inspect all existing source files
- Confirm framework, dependencies and build configuration
- Identify incomplete and duplicated modules
- Review API contracts and backend dependencies
- Produce an implementation gap report

### Stage 2 — Platform foundation
- Identity and permissions
- Navigation and design system
- Shared API client
- Marketplace structure
- Business membership
- Audit and notification foundations

### Stage 3 — Marketplace and booking functionality
- Public marketplace pages
- Listing creation and management
- Search and discovery
- Six booking verticals
- Travel departures and availability
- Customer and provider booking journeys

### Stage 4 — Financial and commercial modules
- Mobile money
- Card gateway
- Refunds
- Commissions
- Packages and subscriptions
- Promotions and coupons
- Reconciliation

### Stage 5 — Business operations
- Task manager
- Agent monitoring
- Logistics and imports
- Auctions
- Freelancers
- Creative integrations

### Stage 6 — Administration and governance
- Super Admin
- Marketplace Review
- Security
- Reporting
- Integrations and plugin management
- Audit trail

### Stage 7 — Verification and release
- Automated tests
- End-to-end tests
- API integration tests
- Permission tests
- Payment sandbox tests
- Mobile and desktop testing
- Migration rehearsal
- Release and rollback preparation

---

## 11. DELIVERY REPORTING FORMAT

Every module must be reported using this format:

| Field | Required information |
|---|---|
| Module | Name of the module |
| Responsible developer | Named owner |
| Status | FIXED, IN PROGRESS, PENDING or BLOCKED |
| Frontend | Implemented status |
| Backend/API | Implemented and connected status |
| Permissions | Roles tested |
| Integrations | Connected services and test results |
| Testing | Tests executed and results |
| Evidence | Screenshots, test reports, API responses or commit references |
| Outstanding work | Specific remaining items |

A module must not be marked COMPLETE simply because its page or interface exists.

---

## 12. DEFINITION OF DONE

A module is complete only when:

- Its agreed functionality is implemented
- Its frontend is connected to the correct backend services
- Its forms validate and save correctly
- Its permissions are enforced
- Its loading, error and empty states work
- Its data appears correctly in relevant workspaces
- Its connected modules behave correctly
- Its automated and manual tests pass
- Its outstanding issues are documented
- Evidence is provided for the completed work

---

## 13. IMPORTANT DEVELOPMENT RULES

1. Do not delete existing business records
2. Do not introduce duplicate marketplace structures
3. Do not create duplicate Travel tour creation paths
4. Do not expose internal database values in customer-facing pages
5. Do not claim payment success without verification
6. Do not expose credentials or secrets in GitHub
7. Do not bypass server-side permissions
8. Do not replace existing integrations without assessment and approval
9. Do not mark untested features as production-ready
10. Do not modify the live production system without explicit release approval

---

## 14. FINAL DELIVERY EXPECTATION

The final delivery must include:

- Complete source code
- Updated repository documentation
- Working marketplace journeys
- Connected customer, provider, agent and administration workspaces
- Functional booking and Travel workflows
- Verified payment integration or clearly documented provider blockers
- Implemented business operations modules
- Preserved and documented integrations
- Automated test results
- API integration and permission test evidence
- Issue register
- Deployment instructions
- Environment configuration guide
- Backup and rollback instructions
- Final developer handover report

**The objective is not simply to deliver a collection of pages. It is to deliver one coherent, connected and maintainable Suparmall platform.**

**SUPARMALL — A world of possibilities. One Suparmall.**