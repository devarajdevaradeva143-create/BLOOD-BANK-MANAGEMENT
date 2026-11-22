# Backend/loadtest

Load-test tooling for the Blood Bank API (plan items G-19 to G-22). Zero-dependency
Node.js scripts are the primary tool; k6 scripts are optional ramp tests run via
`docker run grafana/k6`.

## Files

| File | Purpose |
| --- | --- |
| `login-burst.js` | Concurrent `POST /api/donors/login` burst (valid + invalid cred mix). Reports p50/p95/p99, status mix, error rate, 503 count. |
| `request-burst.js` | Concurrent `POST /api/requests` (+ `/api/requests/bulk` with a hospital bearer token) burst. Reports insert throughput (201s), p50/p95/p99, error rate, 503 count. |
| `login.k6.js` | k6 ramp: 1k → 10k → 100k VUs on `/api/donors/login`. |
| `requests.k6.js` | k6 ramp: 1k → 10k → 100k VUs on `/api/requests`. |
| `README.md` | This file. |

## Environment variables (Node.js scripts)

| Var | Default | Meaning |
| --- | --- | --- |
| `LOADTEST_BASE_URL` | `http://localhost:5000` | Target API base URL |
| `LOADTEST_CONCURRENCY` | `100` | Concurrent in-flight requests |
| `LOADTEST_RPS` | `0` (unbounded) | Requests-per-second throttle across all workers |
| `LOADTEST_DURATION` | `60000` | Test duration in ms |
| `LOADTEST_CREDS` | — | CSV `email:password,...` valid donor creds rotated (login-burst) |
| `LOADTEST_ENDPOINT` | `requests` | `requests` or `bulk` (request-burst) |
| `LOADTEST_CONTACT` | `9000000000` | Mobile used for request OTP |
| `LOADTEST_OTP_CODE` | `000000` | OTP code — pre-seed via `POST /api/otp/request`; visible in server logs when `OTP_PROVIDER=log` |
| `LOADTEST_TOKEN` | — | Bearer token for `/api/requests/bulk` (Hospital role) |
| `LOADTEST_DISTRICT` | `chennai` | `districtId` for requests |
| `LOADTEST_BLOOD_GROUP` | `O+` | Blood group for requests |

## How to run

### Local (API on localhost:5000)

```bash
cd Backend

# 1. Seed scale fixtures (dev only — guarded against NODE_ENV=production)
SEED_SCALE_DONORS=5000 SEED_SCALE_HOSPITALS=50000 node seed-scale.js

# 2. Donor login burst — 1k concurrent
LOADTEST_CONCURRENCY=1000 node loadtest/login-burst.js

# 3. Request burst — 1k concurrent, with a pre-seeded OTP code
LOADTEST_CONCURRENCY=1000 LOADTEST_OTP_CODE=<code from server logs> node loadtest/request-burst.js
```

### Staging / remote

```bash
LOADTEST_BASE_URL=http://<staging-host>:5000 \
  LOADTEST_CONCURRENCY=1000 LOADTEST_RPS=500 \
  LOADTEST_DURATION=120000 \
  node loadtest/login-burst.js
```

### k6 ramp (Docker)

```bash
docker run --rm -i \
  -e LOADTEST_BASE_URL=http://localhost:5000 \
  grafana/k6 run - < Backend/loadtest/login.k6.js

docker run --rm -i \
  -e LOADTEST_BASE_URL=http://localhost:5000 \
  -e LOADTEST_OTP_CODE=<code> \
  grafana/k6 run - < Backend/loadtest/requests.k6.js
```

## Reading queue stats

When the bounded auth/request queues are active, the server logs queue wait/overload
events and `GET /healthz` reports DB readiness (`{ ok, db: readyState===1, redis }`).
A `503` from the login/request endpoints means the bounded queue is full — that is
the designed backpressure (requests are smoothed, not dropped). Cross-instance queue
depths require `REDIS_URL` (shared Redis) — see Backend/SCALING.md.

## Expected M0 failure mode

On MongoDB Atlas M0 (free tier) the connection pool saturates around ~1k concurrent
logins/requests. Expect graceful `503`s once queue capacity is exhausted and
per-IP `429`s from `loginLimiter`/`requestCreateLimiter` — that is the honest M0
ceiling, not a crash. Full 1k-login / 100k-login bursts need ECS tasks + ElastiCache
+ Atlas M10+; templates live under `deploy/aws/` (plan item H, out of scope here).
