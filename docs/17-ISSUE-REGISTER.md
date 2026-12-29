# SUPARMALL V2 — ISSUE REGISTER

**Purpose:** Track all outstanding, fixed and blocked items. Every issue must be reported in the format below. A developer must not report "fixed" simply because a change has been committed.

| Field | Required evidence |
|-------|-------------------|
| Issue number | Original audit or implementation requirement |
| Owner | Named responsible developer |
| Status | FIXED, PENDING or BLOCKED |
| Root cause | What caused the issue |
| Change made | Frontend, backend, database, provider or configuration |
| Test account | Which controlled account was used |
| Test scenario | Exact action performed |
| Evidence | Screenshot, API result, transaction reference or test log |
| Regression | What other functionality was checked |
| Deployment | Environment and version |
| Retest result | Passed or failed, with reason |

**Payment tests:** Provide provider transaction references and reconciliation evidence. Do not place secret credentials or full card details in the report.

---

## Outstanding Issues (Initial State)

| # | Issue | Owner | Status | Root Cause |
|---|-------|-------|--------|------------|
| 1 | All Bookings does not show all bookings | — | PENDING | Category aggregation, pagination, filters |
| 2 | Stays show "Free booking per night" | — | PENDING | Missing/enquiry price display |
| 3 | Salon and Appointments disconnected | — | PENDING | One appointment engine needed |
| 4 | Seller drafts do not sync | — | PENDING | Backend autosave + version conflict |
| 5 | Admin access limited; Coupons missing | — | PENDING | Authorised navigation restoration |
| 6 | Events catalogue 39, public 13 | — | PENDING | Reconcile all records |
| 7 | Shop dashboard shows zero products | — | PENDING | Provider/dashboard query |
| 8 | Approved listings differ from public | — | PENDING | Record-by-record comparison |
| 9 | Bonfire message links to removed listing | — | PENDING | Archived conversation |
| 10 | Full booking process untested | — | PENDING | Test accounts + procedures |

**Fixed Issues:** (to be populated as issues are resolved)

| # | Issue | Owner | Status | Retest Result |
|---|-------|-------|--------|---------------|

**Blocked Issues:** (to be populated as issues become blocked)

| # | Issue | Owner | Status | Blocking Reason |
|---|-------|-------|--------|-----------------|

---

## How to Report a Fixed Issue

1. Change the status from `PENDING` to `FIXED`
2. Fill in the **Root cause** field — what actually caused the issue
3. Fill in the **Change made** field — frontend, backend, database, provider or configuration
4. Fill in the **Test account** field — which controlled account was used
5. Fill in the **Test scenario** field — exact action performed
6. Fill in the **Evidence** field — screenshot, API result, transaction reference or test log
7. Fill in the **Regression** field — what other functionality was checked
8. Fill in the **Deployment** field — environment and version
9. Fill in the **Retest result** field — Passed or failed, with reason
10. Move the issue to the **Fixed Issues** table

---

## How to Report a Blocked Issue

1. Change the status from `PENDING` to `BLOCKED`
2. Fill in the **Blocking Reason** field — why the issue is blocked
3. Fill in all other required fields as above
4. Escalate to management if the blocking issue cannot be resolved within the sprint
