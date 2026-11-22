# AWS-Ready + Scale + Load-Test Plan — Blood Bank Management

## Context

The system is an Express + Mongoose (MongoDB Atlas) app with three frontends
(Donor, Blood-Request, Aegis/Agents). Current deploy is **demo-grade**: `render.yaml`
plan `free`, Vercel serverless entry with `maxDuration:10`, MongoDB **M0 free**, no
graceful shutdown, no ALB-aware `trust proxy`, no structured logs, no ECS artifacts.

User goal:
1. Make the codebase **AWS-deployment-ready** (app code + ECS templates + compose + docs).
2. Add **scale primitives** for the target load (5M donors / 100k concurrent logins /
   50k simultaneous requests / 50 DistrictAdmins / 4 SuperAdmins).
3. Add **load tests** to validate.

Live AWS provisioning (VPC/ECS/ALB/ElastiCache creation) is **out of scope** — the
repo ships **templates + docs**; an operator runs them via console/CLI later.

Target scale:

| Entity | Total | Burst |
|---|---|---|
| Donors | 50 lakh (5,000,000) | 100,000 logins at once |
| Hospitals | 50,000 | 50,000 requests at once |
| DistrictAdmins | 50 (1 per district) | small |
| SuperAdmins | 4 | tiny |

## Decisions (resolved)

1. **Scope = CODE + templates only.** AWS infra provisioning deferred. No cloud resources
   created; `deploy/aws/*` are templates an operator applies later.
2. **AWS readiness gaps to fix in code** (current → target):
   - No graceful shutdown → add SIGTERM/SIGINT drain (ECS rolling deploy).
   - No `trust proxy` → behind ALB `req.ip` is the LB IP; rate-limit identityKey breaks.
     Set to a **numeric hop** (`TRUST_PROXY=1`) to satisfy express-rate-limit v7
     (`true` throws `ERR_ERL_PERMISSIVE_TRUST_PROXY`).
   - `/healthz` returns static ok → make it a **readiness** check (mongoose readyState,
     optional Redis); return 503 when not ready so ALB pulls the task out.
   - No request id / structured logs → add `x-request-id` + JSON-ish logs for CloudWatch.
   - Basic Dockerfile → hardened multi-stage + `HEALTHCHECK`.
   - No `closeRedis()` → add so graceful shutdown can quit Redis.
3. **Infra kept optional**: all new behavior must work with `REDIS_URL` empty (in-memory
   rate limit + cache + in-process queues). When `REDIS_URL` is set (AWS ElastiCache),
   it goes shared with no code path change.
4. **Rate limits tiered** for burst endpoints (login, request create) so bursts are
   smoothed by queues, not globally 429'd. Dev defaults stay low; prod env-driven.
5. **Queue rollout** to admin login, hospital login, request create + bulk.
6. **Cache rollout** on read-heavy endpoints (stats, availability, donor map, request list).
7. **No schema redesign** — existing indexes cover query patterns; add compound indexes
   only if load tests show slow sorts.
8. **Load-test tooling**: zero-dep `node` scripts (primary) + optional `k6` (Docker).
9. **Vercel entry stays demo-only** — prod path is AWS Docker; no change to `vercel.json`.

## Ordered Task List

### A. AWS app readiness (primary)
1. `Backend/src/index.js`:
   - Export `server`; keep current boot (connectDB → listen on `0.0.0.0:$PORT`).
   - Add `shutdown(signal)`: `server.close()` (stop new conns) → `closeRedis()` →
     `mongoose.disconnect()` → `process.exit(0)`, guarded by `SHUTDOWN_TIMEOUT_MS`
     (default 30000, matches ECS StopTimeout/ALB draining).
   - Register `SIGTERM`, `SIGINT`, `uncaughtException`, `unhandledRejection` handlers.
2. `Backend/src/config/redis.js`: add `closeRedis()` (quit client, reset state).
3. `Backend/src/app.js`:
   - `app.set('trust proxy', config.trustProxy)` (numeric; default 0 in dev, set 1 on AWS).
   - Add request-id middleware (`x-request-id`, echo or generate) before morgan; morgan
     logs it in prod (`combined` + `:req[x-request-id]` token).
4. `Backend/src/app.js` `/healthz`: report readiness — `{ ok, db: readyState===1, redis }`,
   status 200 if DB ready else 503. Keep fast (no heavy queries).
5. `Backend/src/config/env.js`: add `trustProxy` (Number, default 0), `logLevel`
   (default `info`), `shutdownTimeoutMs` (default 30000), `bodyLimit` (default `50kb`).
   Keep required-vars fast-fail.

### B. Rate-limit tiering (bursts smoothed, not 429'd)
6. `Backend/src/config/env.js`: add `RATE_LIMIT_LOGIN_MAX` (default 20/min),
   `RATE_LIMIT_REQUEST_MAX` (default 30/min); bump `RATE_LIMIT_GLOBAL_MAX` default only
   in prod path via env (dev keeps 100).
7. `Backend/src/middleware/rateLimit.js`: add `loginLimiter` (key: IP+account, lenient)
   and `requestCreateLimiter` (key: IP+contact, lenient). Keep `authLimiter`/`otpLimiter`
   strict (brute-force). Ensure `identityKey` still prevents NAT collateral; hash
   IP+account to bound Redis key size.
8. Wire limiters in `Backend/src/routes/{donors,requests,auth,hospitals}.routes.js`.

### C. Queue rollout (bounded concurrency for CPU/DB-heavy work)
9. `Backend/src/lib/queue.js`: optional `registry` so `/healthz`/stats can report queue
   depths. Keep API.
10. `Backend/src/controllers/auth.controller.js`: wrap `comparePin` in bounded `authQueue`
    (mirror donors.controller lines 47–51).
11. `Backend/src/controllers/hospitals.controller.js`: wrap `comparePassword` in `authQueue`.
12. `Backend/src/controllers/requests.controller.js`: wrap `createRequest` (OTP verify +
    insert) in bounded `requestQueue`; for `createBulkRequests` add `ordered:false`, guard
    per-patient BSON size, cap `patients.length` (validate against `request.schema.js`).
13. `Backend/src/middleware/error.js`: map `QueueBusyError` (status 503) → JSON with
    `Retry-After`; confirm `asyncHandler` surfaces it.

### D. Cache rollout (read-heavy endpoints)
14. Wrap `GET /api/stats`, `/api/availability`, `/api/donors/map`, `GET /api/requests`
    (per-district) with `cacheGetOrSet` (TTL 15–60s).
15. Invalidate via `cacheDelete(prefix)` on writes: request create/approve
    (`requests:`), unit status (`availability:`), donor create (`donors:map:`), stats.

### E. DB pool / session hygiene
16. `Backend/src/config/db.js`: add `maxPoolSize` (env `MONGO_MAX_POOL_SIZE`, default
    10/instance; raise for AWS tasks), `serverSelectionTimeoutMS`, `socketTimeoutMS`.
    Keep serverless-safe reuse guard. Keep inline `refreshTokens[]` (capped 5) — acceptable.

### F. Seed / scale fixtures
17. `Backend/seed-scale.js` (new): bulk-generate via `insertMany` batches — synthetic
    donors (5k/50k/1L), hospitals (50k), 50 DistrictAdmins, 4 SuperAdmins. Guard with
    `NODE_ENV!=='production'`.
18. `Backend/seed.js`: add optional 50-DistrictAdmin + 4-SuperAdmin seeding from a
    districts list (env-driven) for agents-app parity.

### G. Load tests
19. `Backend/loadtest/login-burst.js` (new, zero-dep `node`+`http`): N concurrent
    `POST /api/donors/login` (valid+invalid mix), p50/p95/p99, error rate, 503 count.
    Env: `LOADTEST_BASE_URL`, `LOADTEST_CONCURRENCY`, `LOADTEST_RPS`, `LOADTEST_DURATION`.
20. `Backend/loadtest/request-burst.js` (new): fire `POST /api/requests` + bulk with dev
    OTP log; measure insert throughput + 503.
21. Optional `Backend/loadtest/*.k6.js` for ramp stages (1k→10k→100k); run via
    `docker run grafana/k6`.
22. `Backend/loadtest/README.md` (new): how to run vs local/staging, read queue stats,
    expected M0 failure mode.

### H. AWS deploy templates + docs (no live provisioning)
23. `Backend/Dockerfile`: multi-stage (deps → runtime), Node 20-alpine, `USER node`,
    `ENV NODE_ENV=production`, `HEALTHCHECK` hitting `/healthz` (busybox `wget`).
24. `Backend/docker-compose.yml` (new): local AWS-parity — `api` + `mongo` + `redis`;
    env from `.env`; healthchecks; used for load tests before AWS.
25. `Backend/deploy/aws/task-definition.json` (new): ECS Fargate template —
    containerPort 5000, `healthCheck` (`/healthz`), `logConfiguration` (awslogs),
    `secrets` (SSM/Secrets Manager placeholders), `environment` (env-driven toggles),
    `ulimits`. Placeholders like `<ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com/...`.
26. `Backend/deploy/aws/README.md` (new): build→push ECR→register task def→create ECS
    service+ALB→target group health check `/healthz`→secrets via SSM→autoscaling. Note:
    live infra is operator-run, out of repo scope.
27. `Backend/.env.production.example` (new): AWS env template (MONGO_URI, REDIS_URL,
    JWT secrets, CORS_ORIGINS with ALB/CloudFront domain, TRUST_PROXY=1, LOG_LEVEL,
    MONGO_MAX_POOL_SIZE, queue/cache/rate-limit vars, seed vars).

## Validation
- `cd Backend; npm run smoke` — all files present (update `test-smoke.js` FILES list for
  new files: index unchanged; add docker-compose, deploy/aws/*, loadtest/*, seed-scale).
- `node src/index.js` boots with no Redis (in-memory fallback) and with `REDIS_URL` set.
- `docker compose up` (compose) boots api+mongo+redis; `curl /healthz` returns
  `{ ok:true, db:true, ... }`; `curl -s -o /dev/null -w "%{http_code}" /healthz` = 200.
- `docker build` image passes `HEALTHCHECK` (container reports healthy).
- Graceful shutdown: `docker compose stop` / `kill -TERM <pid>` drains and exits 0 within
  `SHUTDOWN_TIMEOUT_MS`; no dropped in-flight requests.
- Trust proxy: behind a proxy (compose) `req.ip` is client IP (rate-limit keys per client).
- `node seed-scale.js` → 50 DistrictAdmins + 4 SuperAdmins + synthetic donors/hospitals.
- `node loadtest/login-burst.js` at 1k concurrent → no global 429; 503 only on overload
  (queue smooths). `node loadtest/request-burst.js` at 1k → insert throughput; `groupId`
  grouping intact.
- Cache: second identical `GET /api/stats` within TTL → no DB hit.
- ECS task-def JSON is valid JSON (parse check); README steps reference real health path.

## Risks / open questions
- **Infra tier is the real bottleneck**: code only *smooths* load; 100k concurrency needs
  AWS ECS/EC2 + N tasks + ElastiCache + Atlas M10+. Templates/docs only — provisioning is
  operator-run later. On M0 the honest result is graceful 503/429, not full success.
- **express-rate-limit v7 + trust proxy**: must use numeric hop (`1`), not `true`, or the
  limiter throws. Call this out in code + README.
- **bcrypt cost** at 100k logins is CPU-bound; queue caps concurrency. Lowering bcrypt
  cost / argon2 is OUT OF SCOPE unless load test shows CPU saturation.
- **OTP for 50k requests**: dev `OTP_PROVIDER=log`; prod needs real SMS/email with 50k
  throughput — OUT OF SCOPE, flagged.
- **ALB health check vs `/healthz` 503**: if `/healthz` returns 503 when DB momentarily
  down, ALB may drain tasks during a blip; keep liveness distinct if needed (future).
- Out of scope: live AWS provisioning, Redis session store refactor, sharding, read
  replicas, CDN/CloudFront config, multi-region, HTTPS/TLS termination (ALB/ACM).