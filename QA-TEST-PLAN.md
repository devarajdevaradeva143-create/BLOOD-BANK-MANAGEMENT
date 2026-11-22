# QA Test Plan — Blood Bank Management System

## 1. Test Environment

| Component | URL | Port | Technology |
|-----------|-----|------|------------|
| Backend API | http://localhost:5000 | 5000 | Express + Mongoose (ESM) |
| Aegis Frontend (DistrictAdmin/SuperAdmin) | http://localhost:5175 | 5175 | React + Vite |
| Blood-Request Frontend (Hospital) | http://localhost:5174 | 5174 | React + Vite |
| Donor Frontend | http://localhost:5173 | 5173 | React + Vite |
| Test Database | MongoDB Atlas `bloodbank_qa_test` | — | Disposable test DB |

### Test Data (seeded in backend)
| Role | Staff ID | PIN | Notes |
|------|----------|-----|-------|
| SuperAdmin | `SUPER-QA` | `Admin@123` | Full access |
| DistrictAdmin | `DIST-QA` | `Qa@1234` | District-scoped (Chennai) |
| Hospital | various | various | Hospital login via email/password |
| Donor | various | various | Donor login via email/password |

## 2. Backend API Tests (Vitest + Supertest)

**Location:** `Backend/test/`

| Suite | File | Coverage |
|-------|------|----------|
| Health | `test/api/health.test.js` | `/healthz`, `/api/stats` |
| Auth | `test/api/auth.test.js` | Login (valid/invalid/unknown), me, forgot-password |
| OTP | `test/api/otp.test.js` | Request OTP (valid/invalid mobile/purpose), verify OTP (wrong/expired) |
| Donors | `test/api/donors.test.js` | Register-OTP, registration (valid/invalid/duplicate), login, me, map, list |
| Hospitals | `test/api/hospitals.test.js` | Register/login, status PATCH (approve/suspend), list, unknown ID |
| Requests | `test/api/requests.test.js` | Create (public OTP-gated), bulk (hospital), list, status PATCH (transitions) |
| Units | `test/api/units.test.js` | List (filters), create, status PATCH, test record, summary |
| Donations | `test/api/donations.test.js` | Create (legacy OTP), list, status PATCH (transitions), unknown ID |
| BloodBanks | `test/api/bloodbanks.test.js` | List, create, duplicate, PATCH update, unknown ID |
| Availability | `test/api/availability.test.js` | Query by district+bloodGroup+units, validation errors |
| Stats | `test/api/stats.test.js` | District stats, districts overview, reports (all/7d/30d) |
| Messages | `test/api/messages.test.js` | Send (DistrictAdmin), list, read/reply (SuperAdmin), unknown ID |
| Notifications | `test/api/notifications.test.js` | List, unread-count, read/read-all/delete, unknown ID |
| Admins | `test/api/admins.test.js` | List, create, duplicate, PATCH, reset-pin, unknown ID |
| RateLimit | `test/api/rateLimit.test.js` | Rate limit headers (draft-7), lenient test limit |
| Chat | `test/api/chat.test.js` | Fallback reply, Tamil language |
| Schemas (unit) | `test/unit/schemas/*.test.js` | Zod schema validation for auth, donor, otp, request, unit, donation, message |
| Utils (unit) | `test/unit/utils/*.test.js` | Passwords, JWT, OTP, IDs |

**Test runner:** `npx vitest run` (single fork, shared test DB connection)

**Result:** All 190 tests pass (186 passed + 4 skipped).

## 3. Frontend E2E Tests (Playwright)

**Location:** `e2e/`

| Suite | File | Coverage |
|-------|------|----------|
| Backend API | `backend-api.spec.ts` | Health, stats, auth login flows |
| Aegis Frontend | `aegis-frontend.spec.ts` | Login page load, DistrictAdmin login, SuperAdmin login, validation |
| Blood-Request Frontend | `blood-request-frontend.spec.ts` | Hospital login page load, validation, demo option |
| Donor Frontend | `donor-frontend.spec.ts` | Login page load, validation, register link |

**Test runner:** `npx playwright test`

**Prerequisites:** Backend (`npm start` in `Backend/`) and each frontend (`npm run dev` in respective frontend dir) must be running.

## 4. QA Test Cases (Manual)

### TC-001: Backend Health Check
- **Steps:** GET `http://localhost:5000/healthz`
- **Expected:** HTTP 200, `{ status: "ok" }`

### TC-002: DistrictAdmin Login (Backend)
- **Steps:** POST `/api/auth/login` with `{ staffId: "DIST-QA", pin: "Qa@1234" }`
- **Expected:** HTTP 200, `{ accessToken, user: { staffId: "DIST-QA", role: "DistrictAdmin" } }`

### TC-003: SuperAdmin Login (Backend)
- **Steps:** POST `/api/auth/login` with `{ staffId: "SUPER-QA", pin: "Admin@123" }`
- **Expected:** HTTP 200, `{ accessToken, user: { staffId: "SUPER-QA", role: "SuperAdmin" } }`

### TC-004: Hospital Login (Blood-Request Frontend)
- **Steps:** Navigate to `http://localhost:5174/hospital/login`, enter valid hospital email + password, click Sign In
- **Expected:** Redirect to `/`, toast success

### TC-005: Donor Login (Donor Frontend)
- **Steps:** Navigate to `http://localhost:5173/login`, enter valid donor email + password, click Submit
- **Expected:** Redirect to `/`, authenticated session

### TC-006: Create Blood Unit (Aegis Frontend)
- **Steps:** Login as DistrictAdmin, navigate to `/units/new`, fill unit form, submit
- **Expected:** Unit created, appears in `/units` list, toast success

### TC-007: Create Blood Request (Blood-Request Frontend)
- **Steps:** Login as hospital, navigate to `/request`, fill request form, submit
- **Expected:** Request created with OTP verification, appears in request history

### TC-008: Donor Registration (Donor Frontend)
- **Steps:** Navigate to `/register`, fill donor registration form, submit with OTP
- **Expected:** Donor registered, redirect to login

## 5. QA Report Template

See `QA-REPORT-TEMPLATE.md`.

## 6. Severity Definitions

| Severity | Definition |
|----------|------------|
| Critical | Data loss, security bypass, complete service outage |
| Major | Core feature broken, no workaround |
| Minor | Feature works with cosmetic issue or minor workaround |
| Trivial | Typo, alignment, non-functional issue |

## 7. Test Execution Commands

```bash
# Backend unit + API tests
cd Backend && npm test

# Backend tests in watch mode
cd Backend && npm run test:watch

# Playwright E2E tests (all)
npx playwright test

# Playwright E2E tests (specific project)
npx playwright test --project=backend-api
npx playwright test --project=aegis-frontend
npx playwright test --project=blood-request-frontend
npx playwright test --project=donor-frontend

# View Playwright HTML report
npx playwright show-report
```

## 8. Known Limitations

- Test database is disposable (`bloodbank_qa_test`) — never production data
- OTP provider is `log` (codes logged to console, not actually sent)
- Email OTP for donor registration may fail if Gmail credentials not configured
- Chat fallback used when Gemini API key unavailable/timeout
- Frontend E2E tests require all dev servers running manually
