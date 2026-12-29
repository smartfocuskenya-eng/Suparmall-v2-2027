# SUPARMALL V2 — RELEASE AND ROLLBACK PLAN

**Purpose:** Protect the existing live system and provide a controlled rollback mechanism if needed.

---

## 1. BACKUP PROCEDURE

### 1.1 Database Backup

- **Command:** `npx ts-node -e "const {all, run} = require('./lib/db'); console.log('Backup initiated')"` (illustrative)
- **Frequency:** Before any production modification
- **Storage:** Separate location, not in Git repository
- **Retention:** Minimum 30 days

### 1.2 Source Code Backup

- **Git tag:** Create annotated tag before production deployment
  ```bash
  git tag -a "release-vX.Y.Z-$(date +%Y%m%d)" -m "Release candidate X.Y.Z"
  ```
- **Archive:** `git archive release-vX.Y.Z | gzip > release-vX.Y.Z.tar.gz`
- **Location:** Secure backup location, not on production server

---

## 2. ROLLBACK PROCEDURE

### 2.1 When to Rollback

- Payment provider callback causes data inconsistency
- API endpoint modification introduces critical bug
- Migration rehearsal reveals data integrity issues
- Permission model breakage detected
- Any production modification without adequate testing

### 2.2 Rollback Steps

1. **Identify the commit** that introduced the issue
   ```bash
   git log --oneline --all | head -20
   git show <commit-hash> --stat
   ```

2. **Restore from backup**
   ```bash
   # Restore database from backup
   pg_restore -d suparmall_prod backup.sql
   # Or restore from git archive
   git checkout <previous-tag>
   ```

3. **Revert code changes**
   ```bash
   git revert <commit-hash>
   # Or checkout previous version
   git checkout <previous-tag>
   ```

4. **Redeploy**
   ```bash
   npm run build
   npm start
   ```

5. **Verify**
   - Run `npx tsc --noEmit --incremental false`
   - Run `npx vitest run`
   - Smoke test critical flows: booking, payment, check-in

### 2.3 Rollback Evidence

- Git reflog showing the rollback operation
- Backup restoration verification (database record counts match)
- Post-rollback test results (typecheck + tests pass)
- Incident report documenting the rollback reason and outcome

---

## 3. RELEASE PROCEDURE

### 3.1 Pre-Release Checklist

- [ ] `npx tsc --noEmit --incremental false` passes (zero errors)
- [ ] `npx vitest run` passes (33/33 tests passing)
- [ ] `npm run build` succeeds (production build)
- [ ] All Definition of Done criteria met for completed modules
- [ ] Issue Register updated (no PENDING critical issues)
- [ ] Environment configuration verified (.env files correct)
- [ ] No secrets committed to GitHub (git secrets scan)
- [ ] Rollback plan documented and tested
- [ ] Deployment instructions reviewed
- [ ] Environment configuration guide updated
- [ ] Backup verification completed

### 3.2 Release Steps

1. **Create release branch** (if not already on main)
   ```bash
   git checkout -b release/vX.Y.Z
   ```

2. **Tag the release**
   ```bash
   git tag -a "release-vX.Y.Z" -m "Release candidate X.Y.Z"
   git push origin release/vX.Y.Z --tags
   ```

3. **Run full verification**
   ```bash
   npm run check    # typecheck + test
   npm run build    # production build
   ```

4. **Deploy to staging** (if separate environment)
   - Deploy release tag to staging environment
   - Run smoke tests
   - Verify all critical flows

5. **Deploy to production**
   ```bash
   git checkout main
   git merge release/vX.Y.Z
   git push origin main
   ```

6. **Post-deployment verification**
   - Run `npx tsc --noEmit --incremental false`
   - Run `npx vitest run`
   - Smoke test: booking, payment (TEST_SIMULATOR), check-in, refund
   - Verify environment variables are correct
   - Verify no new secrets in Git

### 3.2 Release Evidence

- Git tag and commit history
- Verification test results (typecheck, vitest, build)
- Smoke test report
- Deployment log
- Post-deployment verification results
- Issue Register state post-deployment

---

## 4. ROLLBACK TESTING

- **Frequency:** Before each release
- **Test scenario:** Intentionally break a critical flow, then rollback
- **Success criteria:** System returns to previous stable state, all tests pass
- **Documentation:** Record rollback test results in the Issue Register
