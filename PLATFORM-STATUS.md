# Suparmall Platform V2 — Current Status

**Last Updated:** December 31, 2026  
**Repository:** `smartfocuskenya-eng/Suparmall-v2-2027`  
**App:** Next.js 15 App Router (frontend + API routes) + local SQLite database

## Verified in this build

- `npx tsc --noEmit --incremental false` passes.
- `npx vitest run` passes: **33 / 33 tests** across core, pricing, booking flow, and flows.
- `npm run build` completes successfully with Next.js 15.5.31.
- `node scripts/route-audit.mjs` reports **0 missing internal links**.
- `node scripts/smoke-http.mjs` passed against a running production server on `http://localhost:3000`:
  - all public, provider, agent, admin, workspace, listing and booking-type pages returned HTTP 200 HTML;
  - public listing APIs and dynamic `/listing/[id]` pages loaded;
  - customer, provider-host and administrator sign-in worked;
  - admin, provider, booking, refund, coupon and platform-record APIs returned 200 for authorised roles.

## What is wired and working

### Booking flow (real SQLite-backed, server-authoritative)
- `/bookings` and `/bookings/[type]` describe the six booking verticals and list real published inventory.
- Storefronts: `/bookings/stays`, `/bookings/venues`, `/bookings/vehicle-hire`, `/bookings/appointments`, `/bookings/appointments/services`, `/travel`, `/travel/tours`, `/travel/transport`, `/travel/packages`, `/events`, `/events/tickets`.
- `/listing/[id]` shows real listing data and embeds the server-priced `BookingWidget` for bookable verticals.
- Booking flow pages: `/booking/checkout/[id]`, `/booking/payment/[id]`, `/booking/confirmation/[reference]`, `/booking/track`, `/track`.
- Payment providers that are not configured fail honestly with `PROVIDER_NOT_CONFIGURED`; the local test simulator is only used when `PAYMENTS_TEST_MODE=true`.
- Real booking, payment, ledger, refund, commission, voucher/ticket and check-in logic is covered by the 33 automated tests.

### Customer account
- `/account` and `/account/bookings`, `/account/bookings/[reference]`, `/account/payments`, `/account/refunds`, `/account/vouchers`, `/account/messages`, `/account/messages/[id]`, `/account/orders`.

### Provider workspace
- `/provider` overview, businesses, listings, listing editor, inventory chooser pages, bookings, booking detail, calendar, check-in, customers, messages, payouts, wallet, commissions, transactions, reports, staff/team, and honest not-enabled pages for packages/projects/skills.

### Agent workspace
- `/agent`, `/agent/dashboard`, `/agent/bookings`, `/agent/customers`, `/agent/commissions`, `/agent/reports`.

### Admin console
- `/admin` live overview.
- `/admin/listings`, `/admin/listings/review` (approve, request changes, reject, publish, suspend, archive, restore), `/admin/review/listings`, `/admin/review/bookings`.
- `/admin/bookings`, `/admin/customers`, `/admin/users`.
- `/admin/payments`, `/admin/transactions`, `/admin/refunds`, `/admin/reconciliation`, `/admin/commissions`, `/admin/payouts`, `/admin/coupons`, `/admin/promotions`, `/admin/finance`.
- `/admin/events`, `/admin/listings-reconciliation`, `/admin/notifications`, `/admin/integrations`, `/admin/audit`, `/admin/settings`.
- `/admin/commercial/*`, `/admin/operations/*`, `/admin/support` use the real `platform_records` API.
- Sections without a dedicated backend (monitoring, reports builder, plugins, security, provider/business CRM, scan, tickets, departures, marketplace/category editor, integration logs) show honest "not implemented in this build" pages with links to the working alternatives.

### Personal workspace
- `/workspace` overview and `/workspace/tasks`, `/workspace/projects`, `/workspace/approvals`, `/workspace/exceptions`, `/workspace/packages`, `/workspace/subscriptions`, `/workspace/auctions` backed by `/api/v1/platform/records`.
- `/workspace/reports` and `/workspace/notifications` state clearly what is and is not available.

## Known honest limitations

- Real M-Pesa/card/WhatsApp/email/SMS providers require environment credentials; without them the UI/API reports `NOT_CONFIGURED` and never claims a message or payment succeeded.
- Payment simulator is development/test only.
- Promotions are merchandising records, not price-changing discounts; coupons are the discount mechanism.
- Packages/subscriptions/auctions/imports/shipments are lightweight `platform_records`, not full commercial or logistics engines.
- Dedicated pages listed above as "not implemented in this build" are intentional honest placeholders rather than fake management screens.

## Useful commands

```powershell
npx tsc --noEmit --incremental false
npx vitest run
npm run build
node scripts\route-audit.mjs
# with the server running on port 3000:
node scripts\smoke-http.mjs
```

Demo accounts are listed on `/signin` (seeded test-only accounts).
