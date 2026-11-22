# QA Test Report — Blood Bank Management System

**Report Date:** {{DATE}}  
**Tester:** {{TESTER_NAME}}  
**Environment:** {{ENVIRONMENT}}  
**Backend Version:** {{VERSION}}  
**Database:** `bloodbank_qa_test` (disposable Atlas test DB)

---

## 1. Executive Summary

| Metric | Value |
|--------|-------|
| Total Test Cases | {{TOTAL_TEST_CASES}} |
| Passed | {{PASSED}} |
| Failed | {{FAILED}} |
| Skipped | {{SKIPPED}} |
| Pass Rate | {{PASS_RATE}}% |
| Critical Bugs | {{CRITICAL_BUGS}} |
| Major Bugs | {{MAJOR_BUGS}} |
| Minor Bugs | {{MINOR_BUGS}} |
| Trivial Bugs | {{TRIVIAL_BUGS}} |

**Overall Status:** {{PASS/FAIL}}  
**Release Recommendation:** {{READY_FOR_RELEASE / NOT_READY}}

---

## 2. Backend API Test Results (Vitest)

| Suite | Tests | Passed | Failed | Skipped | Duration |
|-------|-------|--------|--------|---------|----------|
| Health | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Auth | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| OTP | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Donors | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Hospitals | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Requests | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Units | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Donations | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| BloodBanks | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Availability | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Stats | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Messages | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Notifications | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Admins | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| RateLimit | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Chat | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Schemas (unit) | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| Utils (unit) | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| **Total** | **{{n}}** | **{{n}}** | **{{n}}** | **{{n}}** | **{{t}}** |

---

## 3. Frontend E2E Test Results (Playwright)

| Project | Tests | Passed | Failed | Skipped | Duration |
|---------|-------|--------|--------|---------|----------|
| backend-api | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| aegis-frontend | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| blood-request-frontend | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| donor-frontend | {{n}} | {{n}} | {{n}} | {{n}} | {{t}} |
| **Total** | **{{n}}** | **{{n}}** | **{{n}}** | **{{n}}** | **{{t}}** |

---

## 4. Manual Test Case Results

| TC ID | Test Case | Status | Severity | Notes |
|-------|-----------|--------|----------|-------|
| TC-001 | Backend Health Check | {{PASS/FAIL}} | — | — |
| TC-002 | DistrictAdmin Login (Backend) | {{PASS/FAIL}} | — | — |
| TC-003 | SuperAdmin Login (Backend) | {{PASS/FAIL}} | — | — |
| TC-004 | Hospital Login (Frontend) | {{PASS/FAIL}} | — | — |
| TC-005 | Donor Login (Frontend) | {{PASS/FAIL}} | — | — |
| TC-006 | Create Blood Unit (Frontend) | {{PASS/FAIL}} | — | — |
| TC-007 | Create Blood Request (Frontend) | {{PASS/FAIL}} | — | — |
| TC-008 | Donor Registration (Frontend) | {{PASS/FAIL}} | — | — |

---

## 5. Defects Logged

| Bug ID | Title | Description | Steps to Reproduce | Expected | Actual | Severity | Status | Fixed In |
|--------|-------|-------------|---------------------|----------|--------|----------|--------|----------|
| BUG-001 | {{title}} | {{description}} | {{steps}} | {{expected}} | {{actual}} | {{Critical/Major/Minor/Trivial}} | {{Open/Fixed/Closed}} | {{version}} |
| BUG-002 | {{title}} | {{description}} | {{steps}} | {{expected}} | {{actual}} | {{Critical/Major/Minor/Trivial}} | {{Open/Fixed/Closed}} | {{version}} |

---

## 6. Test Environment Details

| Component | Version/Value |
|-----------|---------------|
| Node.js | v24.22.1 |
| npm | 11.19.1 |
| Backend | Express + Mongoose ESM |
| Test DB | MongoDB Atlas `bloodbank_qa_test` |
| OTP Provider | log (console-only) |
| Browser | Chromium (Playwright) |
| OS | Windows 11 |

---

## 7. Recommendations

{{RECOMMENDATIONS}}

---

## 8. Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| QA Lead | {{NAME}} | {{SIGNATURE}} | {{DATE}} |
| Test Engineer | {{NAME}} | {{SIGNATURE}} | {{DATE}} |
| Product Owner | {{NAME}} | {{SIGNATURE}} | {{DATE}} |
