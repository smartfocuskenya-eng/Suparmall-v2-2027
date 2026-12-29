# Suparmall Platform V2

**Repository:** `smartfocuskenya-eng/Suparmall-v2-2027`

**Description:** Unified Suparmall marketplace and business platform frontend — six marketplaces, six booking verticals (Stays, Venues, Vehicle Hire, Appointments, Travel, Events), provider/agent/admin workspaces, payments, notifications, integrations and wider platform modules.

---

## Quick Start

```bash
npm install
npm run dev     # development server
npm run build   # production build
npm test        # run Vitest tests
npm run typecheck  # TypeScript check
```

---

## Platform Structure

### Public Marketplaces
- **Shop** — Products, groceries, wholesale categories
- **Property** — Sale, rent, land, commercial and developments
- **Bookings** — Six booking verticals (Stays, Venues, Vehicle Hire, Appointments, Travel, Events)
- **Services** — Service discovery, quote requests
- **Classifieds** — Local adverts and contact journeys
- **Professionals** — Professional profiles and proposals

### Six Booking Verticals (shared engine)

| Vertical | Description |
|----------|-------------|
| **Stays** | Hotels, apartments, villas. Property + unit types, nightly rates, occupancy, check-in/out |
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

### Workspaces
- **Provider** — 20+ pages (listings, bookings, calendar, checkin, inventory, payouts, commissions, reports, wallet, team, inventory, departures, vehicles, services, events, tickets, packages)
- **Agent** — dashboard, customers, bookings, commissions, reports
- **Admin** — full administration (bookings, listings review, users, finance, payments, refunds, reconciliation, coupons, promotions, integrations, audit, settings)
- **Customer** — account, bookings, payments, refunds, vouchers, messages

---

## Codebase Status

| Check | Status |
|-------|--------|
| **TypeScript** | ✅ `tsc --noEmit --incremental false` passes |
| **Tests** | ✅ 33 Vitest tests passing across 4 files |
| **Build** | ✅ Next.js production build succeeds |
| **Git** | ✅ Pushed to `main` branch at `https://github.com/smartfocuskenya-eng/Supremall-v2-2027` |

### Included Modules

- **6 booking verticals** with complete APIs and customer journeys
- **Payment adapters** — M-Pesa (Daraja), card, TEST_SIMULATOR
- **Inventory management** with version conflict 409 handling
- **Listing lifecycle** — create, draft autosave, submit for review, approve, archive, duplicate, restore
- **Check-in system** — QR token verification with duplicate blocking
- **Reconciliation reports** — events, payments, listings
- **Notification states** — GENERATED/QUEUED/SENT/DELIVERED/FAILED/NOT_CONFIGURED (honest, no false claims)
- **Travel slots endpoint** — `/api/v1/bookings/listings/{id}/slots`
- **Enquiry-only stays** — "Price on request", never "Free booking per night"
- **Listings never deleted** — `deleteListing` throws 403, only archive/duplicate/restore

### Key API Behaviours

- **Idempotency** — Booking/payment creation with duplicate callback handling
- **HOLD_MINUTES = 15** — 15-minute inventory holds with automatic expiry
- **Version conflict 409** — Shows currentVersion, yourVersion, lastSavedAt, current fields with reload/overwrite panel
- **Payment honesty** — `PAID` only after verified provider callback; `TEST_SIMULATOR` only when `PAYMENTS_TEST_MODE=true`
- **Notification honesty** — Never claim delivery without provider confirmation
- **Duplicate callback handling** — Once per (provider, eventId) pair

---

## Development

```bash
# Install
npm install

# Development
npm run dev          # start next dev server
npm run typecheck    # TypeScript check
npm test             # run 33 Vitest tests
npm run build        # production build

# Environment variables (.env.example provided)
# Configure M-Pesa/Daraja credentials and card gateway to enable live payments
```

---

## Repository

**Suparmall Platform V2 — 2027**

- **Owner:** `joel1-stack`
- **GitHub:** [smartfocuskenya-eng/Suparmall-v2-2027](https://github.com/smartfocuskenya-eng/Suparmall-v2-2027)
- **Branch:** `main`
- **License:** See `LICENSE`

---

## Project Status

**Active development — not yet production ready.**

- Typecheck: ✅ Passes
- Unit tests: ✅ 33/33 passing
- Production build: ✅ Succeeds
- Payment integrations: ⚠️ Unverified — require configured credentials (M-Pesa Daraja, card gateway)
- Production readiness: ❌ Not claimed

Detailed architecture, API mapping, implementation plans and acceptance tests are in the `docs/` directory.

---

## What Need Verification

Before this can be considered production-ready, the following must be configured and tested:

1. **M-Pesa Daraja credentials** (`MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`)
2. **Card gateway credentials** (`CARD_GATEWAY_SECRET_KEY`, `CARD_SECRET_KEY`, `CARD_WEBHOOK_SECRET`)
3. **End-to-end booking flows** with real payment provider callbacks
4. **Payment sandbox tests** — both mobile money and card
5. **Backend API contract verification** against all 341+ endpoints
6. **Live data migration** — existing listings, bookings, departures, tickets preserved
7. **Test accounts** — controlled buyer, host, agent, administrator accounts
8. **Security and permissions** — role-based access verified
9. **No secrets committed** to GitHub
10. **Rollback plan** — backup and production rollback available

The codebase provides the complete frontend foundation. Payment provider credentials and backend verification are required to complete the connected workflows.