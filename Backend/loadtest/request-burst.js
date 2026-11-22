// Backend/loadtest/request-burst.js — ESM, zero deps (node:http / node:https only).
// POST /api/requests (+ /api/requests/bulk with a hospital bearer token) burst
// with concurrency + RPS control. Dev OTP: pre-seed an OTP via POST /api/otp/request
// (code is printed to server logs when OTP_PROVIDER=log) and pass LOADTEST_OTP_CODE.
// Reports insert throughput (201s), p50/p95/p99, status mix, error rate, 503 count.
// Env: LOADTEST_BASE_URL, LOADTEST_CONCURRENCY, LOADTEST_RPS, LOADTEST_DURATION,
//   LOADTEST_ENDPOINT (requests|bulk), LOADTEST_CONTACT, LOADTEST_OTP_CODE,
//   LOADTEST_TOKEN (bearer token for /api/requests/bulk, Hospital role),
//   LOADTEST_DISTRICT, LOADTEST_BLOOD_GROUP.
import http from 'node:http';
import https from 'node:https';

const BASE_URL = process.env.LOADTEST_BASE_URL || 'http://localhost:5000';
const CONCURRENCY = Math.max(1, Number(process.env.LOADTEST_CONCURRENCY || 100));
const RPS = Math.max(0, Number(process.env.LOADTEST_RPS || 0));
const DURATION_MS = Math.max(1000, Number(process.env.LOADTEST_DURATION || 60000));
const ENDPOINT = (process.env.LOADTEST_ENDPOINT || 'requests').toLowerCase();
const PATH = ENDPOINT === 'bulk' ? '/api/requests/bulk' : '/api/requests';
const CONTACT = process.env.LOADTEST_CONTACT || '9000000000';
const OTP_CODE = process.env.LOADTEST_OTP_CODE || '000000';
const TOKEN = process.env.LOADTEST_TOKEN || '';
const DISTRICT = process.env.LOADTEST_DISTRICT || 'chennai';
const BLOOD_GROUP = process.env.LOADTEST_BLOOD_GROUP || 'O+';

const url = new URL(BASE_URL);
const isHttps = url.protocol === 'https:';
const client = isHttps ? https : http;
const port = Number(url.port || (isHttps ? 443 : 80));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function requestBody(index) {
  const base = {
    contact: CONTACT,
    code: OTP_CODE,
    otpCode: OTP_CODE,
    districtId: DISTRICT,
    hospitalName: 'Load Test Hospital',
    hospitalAddress: 'Seed Address, Load City',
  };
  if (ENDPOINT === 'bulk') {
    return {
      ...base,
      patients: [
        {
          name: `Patient ${index}`,
          age: 30,
          gender: 'Male',
          bloodGroup: BLOOD_GROUP,
          units: 1,
          component: 'prbc',
          ward: 'General',
          diagnosis: 'Load test patient',
        },
      ],
    };
  }
  return {
    ...base,
    bloodGroup: BLOOD_GROUP,
    units: 1,
    component: 'prbc',
    hospitalName: 'Load Test Hospital',
  };
}

function request(method, path, body, headers) {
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
          ...headers,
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
  const body = JSON.stringify(requestBody(index));
  const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
  const start = process.hrtime.bigint();
  let statusCode = 0;
  let error = '';
  try {
    const res = await request('POST', PATH, body, headers);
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
    `request-burst: base=${BASE_URL} endpoint=${ENDPOINT} concurrency=${CONCURRENCY} rps=${RPS || 'unbounded'} duration=${DURATION_MS}ms district=${DISTRICT} group=${BLOOD_GROUP}`,
  );
  const start = Date.now();
  const batches = await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)));
  const results = batches.flat();
  const elapsedMs = Date.now() - start;

  const latencies = results.map((r) => r.ms).sort((a, b) => a - b);
  const statusCounts = {};
  let errors = 0;
  let count503 = 0;
  let count201 = 0;
  for (const r of results) {
    statusCounts[r.statusCode] = (statusCounts[r.statusCode] || 0) + 1;
    if (r.error) errors += 1;
    if (r.statusCode === 201) count201 += 1;
    if (r.statusCode === 503) count503 += 1;
  }

  console.log('\nrequest-burst summary:');
  console.log(`  total=${results.length} elapsedMs=${elapsedMs} throughput=${((results.length / elapsedMs) * 1000).toFixed(2)} req/s`);
  console.log(`  inserted201=${count201} insertThroughput=${((count201 / elapsedMs) * 1000).toFixed(2)} inserted/s`);
  console.log(`  p50=${percentile(latencies, 50).toFixed(1)}ms p95=${percentile(latencies, 95).toFixed(1)}ms p99=${percentile(latencies, 99).toFixed(1)}ms`);
  console.log(`  errors=${errors} (${((errors / results.length) * 100).toFixed(2)}%) 503=${count503}`);
  console.log(`  statusCodes=${JSON.stringify(statusCounts)}`);
  process.exit(0);
})();
