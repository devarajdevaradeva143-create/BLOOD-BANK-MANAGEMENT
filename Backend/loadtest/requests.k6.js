// Backend/loadtest/requests.k6.js — k6 ramp test for POST /api/requests.
// Run: docker run --rm -i grafana/k6 run - < Backend/loadtest/requests.k6.js
// Env: LOADTEST_BASE_URL (default http://localhost:5000),
//   LOADTEST_OTP_CODE (pre-seeded via /api/otp/request; visible in server logs when OTP_PROVIDER=log)
// Ramps 1k -> 10k -> 100k VUs measuring insert throughput + 503s.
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
const CONTACT = __ENV.LOADTEST_CONTACT || '9000000000';
const OTP_CODE = __ENV.LOADTEST_OTP_CODE || '000000';
const DISTRICT = __ENV.LOADTEST_DISTRICT || 'chennai';
const BLOOD_GROUP = __ENV.LOADTEST_BLOOD_GROUP || 'O+';

export default function () {
  const seed = __VU + __ITER;
  const body = JSON.stringify({
    contact: CONTACT,
    code: OTP_CODE,
    otpCode: OTP_CODE,
    bloodGroup: BLOOD_GROUP,
    units: 1,
    component: 'prbc',
    districtId: DISTRICT,
    hospitalName: 'Load Test Hospital',
    hospitalAddress: 'Load Address',
  });
  const res = http.post(`${BASE}/api/requests`, body, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, {
    'request responded': (r) => r.status === 200 || r.status === 201 || r.status === 400 || r.status === 429 || r.status === 503,
  });
  sleep(0.05);
}
