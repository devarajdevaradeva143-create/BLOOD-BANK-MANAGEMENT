// Backend/loadtest/login.k6.js — k6 ramp test for POST /api/donors/login.
// Run: docker run --rm -i grafana/k6 run - < Backend/loadtest/login.k6.js
// Env: LOADTEST_BASE_URL (default http://localhost:5000)
// Ramps 1k -> 10k -> 100k VUs. Valid+invalid credential mix.
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 1000 },
    { duration: '1m', target: 10000 },
    { duration: '1m', target: 100000 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate < 0.20'],
    http_req_duration: ['p(95) < 10000'],
  },
};

const BASE = __ENV.LOADTEST_BASE_URL || 'http://localhost:5000';

export default function () {
  const seed = __VU + __ITER;
  const creds = seed % 2 === 0 ? { email: `valid${seed}@seed.local`, password: 'Valid@1234' } : { email: `invalid${seed}@seed.local`, password: 'wrong' };
  const res = http.post(`${BASE}/api/donors/login`, JSON.stringify(creds), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, {
    'login responded': (r) => r.status === 200 || r.status === 401 || r.status === 429 || r.status === 503,
  });
  sleep(0.05);
}
