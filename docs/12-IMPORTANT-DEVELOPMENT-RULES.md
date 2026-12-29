# SUPARMALL V2 — IMPORTANT DEVELOPMENT RULES

**The following rules must be observed by all developers working on this repository. Violation of these rules will block merge and may require rollback.**

---

## 1. DO NOT DELETE EXISTING BUSINESS RECORDS

- `deleteListing` throws 403 — listings are never deleted, only archived
- `deleteBooking` is not implemented — bookings are never deleted, only cancelled
- Customer orders, payments, vouchers and messages must not be deleted
- Business records must be preserved during development or migration
- If removal is absolutely required, it must have documented approval and a backup plan

**Evidence required:** Backup of deleted data, approval chain, migration plan

---

## 2. DO NOT INTRODUCE DUPLICATE MARKETPLACE STRUCTURES

- Do not create additional marketplaces beyond the six core marketplaces (Shop, Property, Bookings, Services, Classifieds, Hire Professionals)
- Do not duplicate categories without approval
- Marketplace structure must remain consistent across navigation, search, listing creation, categories, dashboards and administration
- If a new marketplace is needed, it must be approved by management and documented in the Issue Register

**Evidence required:** Management approval, Issue Register entry, marketplace map showing new addition

---

## 3. DO NOT CREATE DUPLICATE TRAVEL TOUR CREATION PATHS

- Travel must have one unified tour creation and management journey
- Travel → Tours, Travel → Transport, Travel → Holiday Packages
- Remove duplicate tour creation paths under Bookings and Events
- Existing tour records must be preserved and migrated into the correct Travel structure
- Old routes must redirect appropriately

**Evidence required:** Migration plan, route redirect verification, route test results

---

## 4. DO NOT EXPOSE INTERNAL DATABASE VALUES IN CUSTOMER-FACING PAGES

- No raw database values such as `PER_PERSON`, `KOPOKOPO` or `REQUEST`
- No internal approval labels on public pages (e.g. do not show `status: PENDING_HOST` to customers)
- No missing price displayed as zero or free — "Price on request" only
- No generic accommodation fields inside Travel
- No generic Travel departure fields inside Stays

**Evidence required:** Page source code review, customer-facing view test, data boundary verification

---

## 5. DO NOT CLAIM PAYMENT SUCCESS WITHOUT VERIFICATION

- `PAID` status must only be shown after verified provider callback
- Pending or failed payments must never be represented as paid
- `TEST_SIMULATOR` only when `PAYMENTS_TEST_MODE=true`
- Never claim delivery without provider confirmation
- Payment status honesty: GENERATED → QUEUED → SENT → DELIVERED → FAILED

**Evidence required:** Payment callback test results, provider verification logs, TEST_SIMULATOR condition test

---

## 6. DO NOT EXPOSE CREDENTIALS OR SECRETS IN GITHUB

- No MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY, MPESA_SHORTCODE in Git
- No CARD_GATEWAY_SECRET_KEY, CARD_SECRET_KEY, CARD_WEBHOOK_SECRET in Git
- No JWT secrets, encryption keys or tokens in Git
- .env files excluded by .gitignore (except .env.example)
- CI/CD pipeline does not inject secrets into source code

**Evidence required:** .gitignore verification, Git secret scan, environment variable check

---

## 7. DO NOT BYPASS SERVER-SIDE PERMISSIONS

- Permissions must be enforced by the backend, not merely hidden in the frontend
- Any route handler can check permissions — never assume frontend protection is sufficient
- Role-based access control: CUSTOMER, PROVIDER_OWNER, PROVIDER_STAFF, AGENT, REVIEWER, FINANCE, ADMIN, SUPER_ADMIN
- Business membership must be verified before allowing actions
- Provider staff inventory GET returns 403 — show honest message, don't silently hide

**Evidence required:** Permission test results, 403 test logs, role verification logs

---

## 8. DO NOT REPLACE EXISTING INTEGRATIONS WITHOUT ASSESSMENT AND APPROVAL

- Every existing module, plugin and external service must receive one of these classifications:
  - RETAIN: Keep the existing working integration
  - IMPROVE: Keep and improve its functionality
  - MERGE: Consolidate duplicated capabilities
  - REPLACE: Replace with an approved alternative (requires documentation)
  - REMOVE: Remove only after documented approval
  - BLOCKED: Cannot proceed because access or dependencies are missing

**Evidence required:** Module classification document, approval chain, integration assessment report

---

## 9. DO NOT MARK UNTESTED FEATURES AS PRODUCTION-READY

- A module is complete only when Definition of Done criteria are met (see docs/11-DEFINITION-OF-DONE.md)
- Automated tests must pass (Vitest: 33 tests passing benchmark)
- End-to-end tests must pass where applicable
- Manual test steps must be completed and signed off
- Evidence must be provided for the completed work

**Evidence required:** Definition of Done checklist completion, test report, evidence package

---

## 10. DO NOT MODIFY THE LIVE PRODUCTION SYSTEM WITHOUT EXPLICIT RELEASE APPROVAL

- No direct database modifications without release approval
- No API endpoint modifications without testing in staging first
- No configuration changes without environment backup
- Rollback plan must be available before any production modification
- Production modifications must follow the Release and Rollback Plan (docs/18-RELEASE-AND-ROLLBACK-PLAN.md)

**Evidence required:** Release approval documentation, staging test results, rollback plan verification, production modification log
