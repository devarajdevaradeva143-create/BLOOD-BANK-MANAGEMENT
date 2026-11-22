// Backend/loadtest/login-burst.js — ESM, zero deps (node:http / node:https only).
// POST /api/donors/login burst with concurrency + RPS control. Valid + invalid
// credential mix. Reports p50/p95/p99, status mix, error rate, 503 count.
// Env: LOADTEST_BASE_URL, LOADTEST_CONCURRENCY, LOADTEST_RPS, LOADTEST_DURATION,
//   LOADTEST_CREDS (CSV email:password,...) valid creds rotated; otherwise invalid mix.
import http from 'node:http';
import https from 'node:https';

const BASE_URL = process.env.LOADTEST_BASE_URL || 'http://localhost:5000';
const CONCURRENCY = Math.max(1, Number(process.env.LOADTEST_CONCURRENCY || 100));
const RPS = Math.max(0, Number(process.env.LOADTEST_RPS || 0));
const DURATION_MS = Math.max(1000, Number(process.env.LOADTEST_DURATION || 60000));
const PATH = '/api/donors/login';

const url = new URL(BASE_URL);
const isHttps = url.protocol === 'https:';
const client = isHttps ? https : http;
const port = Number(url.port || (isHttps ? 443 : 80));

const validCreds = (process.env.LOADTEST_CREDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    const sep = s.indexOf(':');
    return sep === -1 ? { email: s, password: '' } : { email: s.slice(0, sep), password: s.slice(sep + 1) };
  });

function makeCreds(index) {
  if (validCreds.length > 0) return validCreds[index % validCreds.length];
  return { email: `invalid${index}@seed.local`, password: `wrong${index}` };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const req = client.request(
      {
        hostname: url.hostname,
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        res.resume();
        resolve({ statusCode: res.statusCode || 0 });
      },
    );
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('request timeout')));
    req.write(body);
    req.end();
  });
}

async function one(index) {
  const creds = makeCreds(index);
  const body = JSON.stringify({ email: creds.email, password: creds.password });
  const start = process.hrtime.bigint();
  let statusCode = 0;
  let error = '';
  try {
    const res = await request('POST', PATH, body);
    statusCode = res.statusCode;
  } catch (err) {
    error = err.message || String(err);
  }
  const end = process.hrtime.bigint();
  return { statusCode, error, ms: Number(end - start) / 1e6 };
}

async function worker(index) {
  const results = [];
  const stopAt = Date.now() + DURATION_MS;
  // Per-worker pacing so CONCURRENCY workers together approach RPS req/s.
  const minIntervalMs = RPS > 0 ? (1000 * CONCURRENCY) / RPS : 0;
  let sent = 0;
  while (Date.now() < stopAt) {
    const t0 = Date.now();
    results.push(await one(index * 1000000 + sent));
    sent += 1;
    if (minIntervalMs > 0) {
      const target = t0 + sent * minIntervalMs;
      const delay = target - Date.now();
      if (delay > 0) await sleep(delay);
    }
  }
  return results;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(rank, sorted.length) - 1];
}

(async () => {
  console.log(
    `login-burst: base=${BASE_URL} concurrency=${CONCURRENCY} rps=${RPS || 'unbounded'} duration=${DURATION_MS}ms validCreds=${validCreds.length}`,
  );
  const start = Date.now();
  const batches = await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)));
  const results = batches.flat();
  const elapsedMs = Date.now() - start;

  const latencies = results.map((r) => r.ms).sort((a, b) => a - b);
  const statusCounts = {};
  let errors = 0;
  let count503 = 0;
  for (const r of results) {
    statusCounts[r.statusCode] = (statusCounts[r.statusCode] || 0) + 1;
    if (r.error) errors += 1;
    if (r.statusCode === 503) count503 += 1;
  }

  console.log('\nlogin-burst summary:');
  console.log(`  total=${results.length} elapsedMs=${elapsedMs} throughput=${((results.length / elapsedMs) * 1000).toFixed(2)} req/s`);
  console.log(`  p50=${percentile(latencies, 50).toFixed(1)}ms p95=${percentile(latencies, 95).toFixed(1)}ms p99=${percentile(latencies, 99).toFixed(1)}ms`);
  console.log(`  errors=${errors} (${((errors / results.length) * 100).toFixed(2)}%) 503=${count503}`);
  console.log(`  statusCodes=${JSON.stringify(statusCounts)}`);
  process.exit(0);
})();
