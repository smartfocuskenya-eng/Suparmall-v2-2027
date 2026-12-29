# SUPARMALL V2 — MARKETPLACE MASTER MAP

**Purpose:** Prevent category and marketplace duplication. This map defines the six core marketplaces and their relationships.

---

## 1. THE SIX CORE MARKETPLACES

| # | Marketplace | Description | Key Routes |
|---|---|---|---|
| 1 | **Shop** | Products, groceries, wholesale categories, stock and cart | `/markets/shop`, `/search` |
| 2 | **Property** | Sale, rent, land, commercial and developments | `/markets/property`, `/search` |
| 3 | **Bookings** | Stays, venues, vehicle hire, appointments, events, travel | `/bookings`, `/bookings/stays`, `/bookings/venues`, etc. |
| 4 | **Services** | Service discovery, quote requests and provider information | `/markets/services`, `/search` |
| 5 | **Classifieds** | Local adverts, contact and advertiser journeys | `/markets/classifieds`, `/search` |
| 6 | **Professionals** | Professional profiles, proposals and project engagement | `/markets/professionals`, `/search` |

---

## 2. MARKETPLACE HIEARARCHY

```
suparmall-platform-frontend/
├── /                           ← Homepage (all marketplaces overview)
├── /markets/                   ← Marketplace directory
│   ├── /shop/                  ← Shop marketplace
│   ├── /property/              ← Property marketplace
│   ├── /bookings/              ← Bookings marketplace (6 verticals)
│   ├── /services/              ← Services marketplace
│   ├── /classifieds/           ← Classifieds marketplace
│   └── /professionals/         ← Professionals marketplace
├── /search/                    ← Marketplace-agnostic search
├── /sell/                      ← Provider registration/publishing
├── /signin/                    ← Unified account access
├── /account/                   ← Buyer workspace
├── /provider/                  ← Provider workspace
├── /agent/                     ← Agent workspace
├── /admin/                     ← Platform administration
└── /                           ← /terms, /privacy, /help
```

---

## 2.1 Category Assignment Rules

Each listing must be assigned exactly one marketplace and one vertical:

| Vertical | Allowed Marketplaces |
|---|---|
| **STAYS** | Bookings (property list as BOOKINGS vertical) |
| **VENUES** | Bookings (venue list as BOOKINGS vertical) |
| **VEHICLE_HIRE** | Bookings (vehicle list as BOOKINGS vertical) |
| **APPOINTMENTS** | Bookings (service list as BOOKINGS vertical) |
| **TRAVEL** | Bookings (tour/listing as BOOKINGS vertical, but marketplace=TRAVEL) |
| **EVENTS** | Bookings (event list as BOOKINGS vertical, but marketplace=EVENTS) |

**Rule:** A listing's `market` field must be one of: `SHOP`, `PROPERTY`, `BOOKINGS`, `SERVICES`, `CLASSIFIEDS`, `PROFESSIONALS`.
A listing's `vertical` field must be one of: `STAYS`, `VENUES`, `VEHICLE_HIRE`, `APPOINTMENTS`, `TRAVEL`, `EVENTS`.

The function `listingMarketFor(vertical, market)` in `lib/listings/service.ts` enforces this mapping:
- TRAVEL → TRAVEL
- EVENTS → EVENTS
- All others → BOOKINGS (unless market explicitly set)

---

## 2.2 Marketplace Navigation Consistency

The main navigation must display all six marketplaces in a consistent order:

1. Shop
2. Property
3. Bookings
4. Services
5. Classifieds
6. Professionals

Do not reorder, rename, or add marketplaces without approval. Each marketplace must have its own dedicated section in:
- Main navigation
- Search filters
- Listing creation flow
- Provider dashboards
- Admin interfaces

---

## 2.3 Search Cross-Marketplace

The search endpoint `/search` must support querying across all six marketplaces. The `q` parameter searches relevant fields per marketplace:

- Shop: product title, description, category
- Property: title, summary, description, destination
- Bookings: listing title, summary, description, destination
- Services: title, summary, description
- Classifieds: title, description
- Professionals: title, summary, description

Search results must display the marketplace indicator so users know which marketplace each result belongs to.

---

## 3. MARKETPLACE-SPECIFIC REQUIREMENTS

### 3.1 Shop

- Products with stock management
- Categories and subcategories
- Price in KES or USD
- Inventory tracking
- Cart and checkout

### 3.2 Property

- Property listings with location (country, destination, town)
- Unit types (for stay-type properties)
- Nightly rates and pricing
- Floor plans or photos
- Agent/host contact rules

### 3.3 Bookings (Six Verticals)

See the Booking Verticals specification for detailed requirements.

### 3.4 Services

- Service discovery
- Quote requests
- Provider information and profiles
- Enquiry-based booking mode

### 3.5 Classifieds

- Local adverts
- Contact forms
- Price or "Price on request"
- Expiry dates for adverts

### 3.5 Professionals

- Professional profiles
- Skills and categories
- Service listings
- Project opportunities
- Applications and proposals

---

## 4. MARKETPLACE INTEGRITY CHECKS

### 4.1 No Duplicate Marketplaces

- Do not create additional marketplaces beyond the six core marketplaces
- Do not duplicate categories without approval
- Marketplace structure must remain consistent across navigation, search, listing creation, dashboards and administration

### 4.2 Category Assignment Validation

- Every listing must have exactly one `market` and one `vertical`
- Invalid combinations (e.g., vertical=TRAVEL with market=SHOP) must be rejected by the backend
- The function `listingMarketFor(vertical, market)` must be used to validate assignments

### 4.3 Search Index Consistency

- Search index must be rebuilt when marketplace structure changes
- No marketplace should have zero results if it has active listings
- Marketplace indicator must be displayed in search results

---

## 5. MIGRATION NOTES

When migrating from the old `suparmall-frontend` to `suparmall-platform-frontend`:

- Existing listings must retain their `market` and `vertical` fields
- Old routes must redirect to the correct new destination
- Records must be mapped safely, not deleted
- The function `listingMarketFor(vertical, market)` in `lib/listings/service.ts` provides the mapping logic

---

## 6. RELATED DOCUMENTATION

- `01-PLATFORM-ARCHITECTURE.md` — Overall platform structure
- `03-ROUTE-AND-PAGE-INVENTORY.md` — Page-by-page inventory
- `04-BOOKINGS-AND-STAYS-SPECIFICATION.md` — Booking vertical details
- `IMPLEMENTATION-PLAN.md` — Planned work order
- `DEVELOPER-HANDOVER.md` — File-by-file implementation specification
