# Scale-ready code (no deploy required)

The code now supports a 50-lakh donor base, 1-lakh concurrent logins and
50,000 simultaneous blood requests **when the scale flags are enabled**.
Local development keeps working with zero extra services: every new component
has an in-memory fallback.

## What changed in code

| Area | Code | Local default | Scale mode |
|---|---|---|---|
| Rate limits | `src/middleware/rateLimit.js` | per-process memory | `REDIS_URL` → shared Redis counters |
| Cache | `src/lib/cache.js` | bounded Map | `REDIS_URL` → Redis |
| Redis client | `src/config/redis.js` | disabled | optional, never crashes API on outage |
| Login burst | `src/lib/queue.js` + `donors.controller.js` | 8 concurrent bcrypt checks | env-tunable, 503 on overload |
| Request burst | `src/lib/queue.js` + `requests.controller.js` | 20 concurrent DB writes | env-tunable |
| Donor list | `donors.controller.js` | `?page=` unchanged | `?cursor=<last _id>` — no deep skip |
| Hot reads | `stats.controller.js`, `donor map` | 60s memory cache | 60s Redis cache |
| CORS | `src/app.js` | localhost dev | `http://localhost` + `capacitor://localhost` always allowed |

## Env flags (see `.env.example`)

```
REDIS_URL=                    # empty = memory mode
CACHE_TTL_SECONDS=60
AUTH_QUEUE_CONCURRENCY=8
AUTH_QUEUE_MAX_WAIT_MS=15000
REQUEST_QUEUE_CONCURRENCY=20
REQUEST_QUEUE_MAX_WAIT_MS=20000
RATE_LIMIT_GLOBAL_MAX=100     # raise behind a trusted LB/CDN
RATE_LIMIT_AUTH_MAX=5
RATE_LIMIT_OTP_MAX=10
RATE_LIMIT_CHAT_MAX=40
```

## Behaviour under the target load

- 1 lakh logins → 8 bcrypt checks at a time per instance, rest wait in a
  bounded queue; excess gets `503` instead of exhausting the CPU.
- 50,000 requests → 20 DB writes at a time per instance; hospital gets the
  normal `201` response (no client changes, no polling needed).
- Carrier NAT: rate-limit keys combine IP + account identity, so users sharing
  one public IP are not blocked together.
- Cursor pagination avoids the `.skip()` scan on a 50-lakh donor collection.

## What is deliberately NOT done yet

- No deploy config changes, no server provisioning, no domain/DNS.
- No BullMQ worker processes (queues are in-process; scale by adding instances).
- No MongoDB sharding configuration (indexes + cursor paging are in place).
- OTP still uses the existing email/SMS providers; only Gmail credentials are
  needed to make email delivery work.
