# SUPARMALL V2 — DEFINITION OF DONE

**Purpose:** A module is complete only when all criteria below are met with evidence. A page or interface existing is not sufficient.

---

## 1. AGREED FUNCTIONALITY IMPLEMENTED

- The module's core features are coded and connected to the correct backend services
- Forms validate and save correctly (submission, autosave, conflict detection)
- The module behaves correctly in all intended contexts (customer, provider, agent, admin)
- Connected modules (payments, notifications, inventory) behave correctly when this module is used

**Evidence required:**
- Working form submissions with backend verification
- API response verification (not just status 200, but correct data)
- Test report showing passed tests for the module's functionality

---

## 2. FRONTEND CONNECTED TO CORRECT BACKEND SERVICES

- The frontend fetches from the authoritative API, not mock data or localStorage
- API responses are validated before rendering
- Error states are handled correctly (network errors, 403, 404, 409, 500)
- Loading states are shown during API calls
- Data appears correctly in relevant workspaces

**Evidence required:**
- API response verification screenshots or test logs
- Page rendering with real data (not demo data)
- Test results showing API integration passes

---

## 3. FORMS VALIDATE AND SAVE CORRECTLY

- Required fields are enforced (frontend + backend)
- Input format validation (dates, numbers, emails, phone numbers)
- Autosave with version conflict detection (409 VERSION_CONFLICT)
- Debounced autosave (1.4s after last change)
- Save displays status (saved/saving/offline/error)
- Conflict panel shows: currentVersion, yourVersion, lastSavedAt, current:{title,summary,price_from,updated_at}
- Buttons: "Reload latest (discard mine)" + "Overwrite with my changes"

**Evidence required:**
- Form submission test results
- 409 version conflict test logs
- Autosave timing verification

---

## 4. PERMISSIONS ENFORCED

- Roles are tested (CUSTOMER, PROVIDER_OWNER, PROVIDER_STAFF, AGENT, REVIEWER, FINANCE, ADMIN, SUPER_ADMIN)
- Buttons/links visible only for authorised roles
- API routes return 403 for unauthorised actors
- Business membership checked before allowing actions
- Provider staff inventory GET returns 403 — honest message shown

**Evidence required:**
- Role-based access test results
- 403 forbidden test logs
- Permission matrix verification

---

## 5. LOADING, ERROR AND EMPTY STATES WORK

- Loading state shown during API calls
- Empty state explains how to proceed (no data message)
- Error state gives a useful next action
- Retry mechanism for failed API calls
- No raw database values displayed (PER_PERSON, KOPOKOPO, REQUEST)
- No internal approval labels on public pages

**Evidence required:**
- Page state tests (loading/empty/error)
- Error message verification
- Retry mechanism test results

---

## 6. DATA APPEARS CORRECTLY IN RELEVANT WORKSPACES

- Data is consistent across workspaces (customer, provider, admin)
- No discrepancies between what a user sees and what the backend stores
- Workspace-specific filtering and pagination works correctly
- totals and summaries are accurate

**Evidence required:**
- Cross-workspace data consistency tests
- Summary/total verification logs
- Pagination and filtering test results

---

## 7. CONNECTED MODULES BEHAVE CORRECTLY

- Payment module integrates correctly with booking module
- Notification module triggers correctly on booking events
- Inventory module correctly holds/releases capacity
- Refund module connects to original transaction
- Commission module calculates from verified financial records

**Evidence required:**
- End-to-end flow test results
- Integration test logs
- Payment/booking flow verification

---

## 8. AUTOMATED AND MANUAL TESTS PASS

- Vitest unit tests pass for the module
- End-to-end tests pass (if applicable)
- Manual test steps completed and signed off
- No critical bugs outstanding

**Evidence required:**
- Vitest test report (33 tests passing benchmark)
- E2E test results (if applicable)
- Manual test sign-off

---

## 9. OUTSTANDING ISSUES ARE DOCUMENTED

- All open issues for the module are listed in the Issue Register
- Each issue has: owner, status, root cause, change made, test account, test scenario, evidence, regression check, deployment, retest result
- No hidden or undocumented issues

**Evidence required:**
- Issue Register excerpt for the module
- Link to issue tracking system

---

## 10. EVIDENCE IS PROVIDED FOR THE COMPLETED WORK

- Screenshots of working functionality
- API response logs or test reports
- Test execution results
- Commit references showing the implementation
- Deployment instructions for the module

**Evidence required:**
- Module-specific evidence package
- Commit history referencing the completed work
- Deployment or test execution proof

---

## 14. A MODULE MUST NOT BE MARKED COMPLETE

- Simply because its page or interface exists
- Without frontend connected to correct backend services
- Without forms validating and saving correctly
- Without permissions being enforced
- Without loading, error and empty states working
- Without data appearing correctly in relevant workspaces
- Without connected modules behaving correctly
- Without automated and manual tests passing
- Without outstanding issues being documented
- Without evidence being provided for the completed work
