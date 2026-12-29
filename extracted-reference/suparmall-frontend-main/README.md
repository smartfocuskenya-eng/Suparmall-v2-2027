# New Suparmall Frontend 1

**Suparmall** is a Kenya-focused unified marketplace concept. This repository contains the **real Next.js frontend** (App Router) for the Suparmall prototype: a guest-first public experience with **6 clear marketplaces**, each with its own categories, search intent, filters and transaction journey.

> **Prototype notice (important):** This is a working product-validation frontend. **No real payments, escrow settlement, KYC, OTP/SMS, ticket issuance, or payouts are processed.** Payment and escrow behavior is simulated in the UI. Guest actions collect details where needed for the demo, without forcing account creation just to browse.

## What’s implemented

### Public / guest experience
- **Browse without sign-in** — guests can discover listings across the platform.
- **6 public marketplaces** (not generic repeated flows):
  1. **Shop** — physical products/groceries (cart/checkout/order tracking journey where supported).
  2. **Property** — sale, rent, land, commercial, short-term/new developments (enquiry/contact agent/arrange viewing; **not** product checkout).
  3. **Bookings** — **one marketplace with 6 booking types inside it** (never separate top-level marketplaces):
     - **Stays** (destination, check-in/out, guests, rooms/units)
     - **Venues** (location, event date/time, guests/capacity, venue/setup)
     - **Vehicle Hire** (pickup/return, dates, vehicle type, driver option)
     - **Events** (event/date/tickets)
     - **Travel** (destination, departure, participants/seats)
     - **Appointments** (service, provider, location, date/time)
  4. **Services** — requested work (find service → describe need → request quote/book → track fulfilment).
  5. **Classifieds** — local adverts/direct contact (browse → contact advertiser → agree → arrange collection/delivery).
  6. **Hire Professionals** — expertise/projects (view profile → request proposal → agree → track delivery).
- **Bookings nesting & breadcrumbs:** `Home → Bookings → [Type]` (e.g., `/bookings/events` stays inside Bookings).
- **Marketplace-specific landing pages** with context-aware search fields, category browsing, filters, state guidance, and guest action panels.
- **Type-aware listing details & actions** (`Published ≠ Available ≠ Bookable`): cart/checkout for Shop items; enquiry/viewing for Property; quote/request for Services; contact advertiser for Classifieds; proposal/contact for Hire Professionals; booking-type-specific reservation/ticket/availability flows for Bookings.
- **Guest retrieval/tracking** flows and simulated checkout/request confirmations.
- **Animations & UI behavior preserved** (hero carousel, transitions/reveals, guided/tour-style elements where present).

### App areas (prototype)
- Public marketplace/browsing pages
- Search
- Listing details
- Cart/checkout (simulated)
- Track/reference retrieval
- Sign-in (demo)
- Sell/provider info
- Role dashboards (demo data)
- Terms/Privacy/Testing pages

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) |
| UI | React 19 (`.jsx` components) |
| Styling | `app/globals.css` (prototype stylesheet) + `app/custom.css` (additive layer) |
| Data | Local modules in `lib/` (markets, booking types, listings, flows, categories, etc.) |
| State | React context + `localStorage` (demo cart/orders/user state) |
| Assets | Original CDN/Unsplash image URLs and Google Fonts (Inter, Baloo 2) |

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000

### Production build

```bash
npm run build
npm run start
```

## Key routes

- `/` — Home (guest-first, 6 marketplaces)
- `/markets` — Marketplaces index
- `/markets/shop` — Shop
- `/markets/property` — Property
- `/markets/services` — Services
- `/markets/classifieds` — Classifieds
- `/markets/professionals` — Hire Professionals
- `/bookings` — Bookings hub (6 booking types inside)
- `/bookings/stays` — Stays
- `/bookings/venues` — Venues
- `/bookings/vehicle-hire` — Vehicle Hire
- `/bookings/events` — Events
- `/bookings/travel` — Travel
- `/bookings/appointments` — Appointments
- `/search` — Search (market/booking-type scoped)
- `/listing/[id]` — Listing details (type-aware actions)
- `/checkout` — Cart checkout (simulated)
- `/track` — Track booking/order/reference (demo retrieval)
- `/sell` — Sell/provider information
- `/signin` — Demo sign-in
- `/dashboard/[role]` — Demo dashboards
- `/terms`, `/privacy`, `/testing`

Old/legacy paths are redirected in `next.config.mjs` (e.g., `/markets/food` → `/markets/shop`, `/markets/book` → `/bookings`, `/markets/estate` → `/markets/property`, etc.).

## Project structure (high level)

```text
app/                 # App Router pages/layouts
  bookings/          # Bookings hub + [type] pages
  markets/           # Marketplaces index + [market] pages
  listing/[id]/      # Listing detail route
components/          # UI components (Header/Footer, landing, browser, listing detail, etc.)
lib/                 # Taxonomy, data, flows, state helpers
  markets.js         # 6 public marketplaces
  booking-types.js   # 6 booking types inside Bookings
  flows.js           # per-type transaction flows / money rules
  listings.js        # normalized demo listings + listingState()
  category-master.js # consolidated taxonomy export (demo)
docs/                # Architecture/flow/category/API docs
  CATEGORY-MASTER.md # full Category Master v1 (demo, no backend)
  API-INVENTORY.md   # all 341 deployed backend endpoints (method/path/auth)
  API-GATEWAY-SECURITY-AUDIT.md # live gateway status + security findings
  api-routes.json    # machine-readable endpoint list
public/              # Static assets
app/globals.css      # Base prototype styles
app/custom.css       # Additive styles
```

## Design rules reflected in the frontend
- **One platform, clear marketplaces.** Users should know where to go and what to do.
- **Bookings stays unified.** Events, Travel, Stays, Venues, Vehicle Hire and Appointments are **inside Bookings**.
- **Different transactions use different flows.** Product purchase ≠ property enquiry ≠ service quote ≠ classified contact ≠ booking reservation ≠ professional engagement.
- **Guest-first, not anonymous chaos.** Browsing is open; when fulfilment/contact details are needed, collect them clearly without forcing registration.
- **Published ≠ Available ≠ Bookable.** Visibility and actionability are treated separately.

## Known prototype limitations
- No real backend, auth, payments, escrow, refunds, disputes processing, KYC, ticket inventory holds, or notifications.
- Demo data is local/in-memory/seeded and may reset depending on storage behavior.
- Availability engines (room/unit inventory, buffers, ticket stock holds, seat counts, staff/resource slots) are represented conceptually, not fully production-implemented.
- Accessibility, security hardening, SEO/performance tuning, and production architecture need implementation before launch.

## Recommended next steps
- Connect real APIs (listings, search, availability, bookings/orders, messaging, profiles).
- Implement per-booking-type availability engines and hold/expiry logic.
- Add secure guest checkout/enquiry forms and reference retrieval.
- Integrate payments, escrow/ledger, commissions, refunds, disputes, and notifications.
- Add auth/OTP, role permissions, KYC, and provider onboarding workflows.
- Expand category schemas and listing forms per marketplace/subtype.

## License
Internal/prototype code for Suparmall product validation and frontend alignment. Confirm licensing and commercial terms before production use.
