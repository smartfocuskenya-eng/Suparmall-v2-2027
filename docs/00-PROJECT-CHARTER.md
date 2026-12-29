# SUPARMALL V2 — PROJECT CHARTER

**Project:** Suparmall Platform V2 — 2027  
**Repository:** `smartfocuskenya-eng/Suparmall-v2-2027`  
**Owner:** `joel1-stack`  
**Sponsor:** Suparmall Management  
**Status:** Active development  

---

## 1. PURPOSE

Suparmall is a unified marketplace and business operations ecosystem. The objective is to deliver one connected platform where customers can discover products, properties, services, professionals, bookings and business opportunities, while vendors, agents, employees and administrators manage their respective operations through authorised workspaces.

This is not a collection of unrelated websites or dashboards. All modules must operate within one connected platform, sharing identity, permissions, business records, notifications, financial records and reporting where appropriate.

The developer is expected to implement the agreed platform architecture, complete outstanding functionality, test the connected workflows and prepare the codebase for controlled deployment.

---

## 2. SCOPE

### 2.1 In Scope

- **Six marketplaces:** Shop, Property, Bookings, Services, Classifieds, Hire Professionals
- **Six booking verticals:** Stays, Venues, Vehicle Hire, Appointments, Travel, Events
- **Provider workspace:** 20+ pages (listings, bookings, calendar, checkin, inventory, payouts, commissions, reports, wallet, team, inventory, departures, vehicles, services, events, tickets, packages)
- **Agent workspace:** dashboard, customers, bookings, commissions, reports
- **Admin workspace:** full administration (bookings, listings review, users, finance, payments, refunds, reconciliation, coupons, promotions, integrations, audit, settings)
- **Customer workspace:** account, bookings, payments, refunds, vouchers, messages
- **Shared booking engine:** inventory, availability, holds, pricing, booking lifecycle, payment service, refund service, commission service, notification service, review service, reporting service
- **Payment integrations:** M-Pesa (Daraja), card payments, TEST_SIMULATOR
- **Workspaces:** Customer, Provider, Agent, Marketplace Review, Super Admin, Internal Workspace
- **Business modules:** Task Manager, Payments Gateway, Commissions Tracker, Agents Monitoring, Logistics and Imports, Packages Structure, Auctions, Promotions and Offers, Freelancers, Canva Integration, Adobe Premiere Pro Integration

### 2.2 Out of Scope (Initial Release)

- Additional marketplaces beyond the six core marketplaces
- Duplicate marketplace structures
- Duplicate Travel tour creation paths
- Standalone task management system without booking integration
- Independent payment gateway without Suparmall integration
- Separate employee HR system

---

## 3. SUCCESS CRITERIA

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

## 4. CONSTRAINTS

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

## 5. ASSUMPTIONS

- Backend API contracts are as specified in the codebase (`lib/api/`)
- Payment provider credentials will be configured in environment variables
- Test accounts are available for verification
- The existing database schema is authoritative and must be preserved

---

## 6. DEPENDENCIES

- Next.js 15.5.31
- React 19.3.1
- TypeScript 5.9.3
- Vitest ^3.2.7
- Node.js >= 22.5.0

---

## 7. REPOSITORY METADATA

- **Repository name:** `suparmall-platform-frontend`
- **GitHub owner:** `joel1-stack`
- **GitHub repository:** `https://github.com/smartfocuskenya-eng/Suparmall-v2-2027`
- **Default branch:** `main`
- **Initial commit:** `Initial Suparmall platform frontend v2.0.0`
- **Current status:** Active development — not yet production ready

---

## 8. NEXT STEPS

1. Inspect all existing source files (Stage 1 — Repository assessment)
2. Confirm framework, dependencies and build configuration
3. Identify incomplete and duplicated modules
4. Review API contracts and backend dependencies
5. Produce an implementation gap report
6. Proceed to Stage 2 — Platform foundation
