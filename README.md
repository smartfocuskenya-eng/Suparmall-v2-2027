# Suparmall Platform V2

**Repository:** smartfocuskenya-eng/Suparmall-v2-2027

A complete marketplace and business platform with six marketplaces and six booking verticals.

## Quick Start

```bash
npm install
npm run dev     # development server
npm run build   # production build
npm test        # run tests
```

## Marketplaces

- **Shop** — Products, groceries, wholesale categories
- **Property** — Sale, rent, land, commercial and developments
- **Bookings** — Stays, Venues, Vehicle Hire, Appointments
- **Travel** — Tours, transport, holiday packages
- **Events** — Concerts, conferences, exhibitions, tickets
- **Services** — Service discovery and quotations
- **Classifieds** — Local adverts and contact journeys
- **Professionals** — Professional profiles and projects

## Six Booking Verticals

| Vertical | What it is |
|----------|------------|
| **Stays** | Hotels, apartments, villas. Check availability, view rates, book or enquire |
| **Venues** | Halls, meeting rooms, wedding venues. View capacity, book event spaces |
| **Vehicle Hire** | Cars, vans, buses. Select pickup/return dates and locations |
| **Appointments** | Salons, beauty, wellness. Book services with available staff |
| **Travel** | Tours and holiday packages. View departures, seats, book a tour |
| **Events** | Concerts, conferences, exhibitions. View sessions, buy tickets |

## Key Features

- **Price on request** — Enquiry-only stays show "Price on request", never "Free"
- **15-minute holds** — Inventory held for 15 minutes during checkout, then released
- **Honest payment states** — Payment statuses are always clear and truthful
- **Listings never deleted** — Only archive, duplicate, or restore (never permanent delete)
- **QR check-in** — Scan QR codes at venues, tours, and events
- **Admin workspace** — Full control over listings, bookings, payments, and users
- **Agent workspace** — Manage customers, bookings, and commissions
- **Provider workspace** — Manage listings, bookings, inventory, and payouts

## Technology

- Built with Next.js 15 and TypeScript
- 33 automated tests pass
- Production build succeeds
- TypeScript type checking passes

## Development

```bash
npm install
npm run dev      # start development server
npm run build    # create production build
npm test         # run all tests
```

Configure M-Pesa Daraja credentials and card gateway in `.env.example` to enable live payments.

## Status

- **Typecheck:** ✅ Passes
- **Tests:** ✅ 33 passing
- **Build:** ✅ Production build succeeds
- **GitHub:** [smartfocuskenya-eng/Suparmall-v2-2027](https://github.com/smartfocuskenya-eng/Suparmall-v2-2027)

Payment integrations require configured credentials. This is the complete frontend foundation — backend and payment provider setup needed for full functionality.

---
*Suparmall Platform V2 — 2027*