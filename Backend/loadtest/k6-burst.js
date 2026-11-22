// Backend/loadtest/k6-burst.js — k6 ramp test for the Blood Bank API.
// Run: docker run --rm -i -e LOADTEST_BASE_URL=http://localhost:5000 \
//   grafana/k6 run - < Backend/loadtest/k6-burst.js
// Env: LOADTEST_BASE_URL, LOADTEST_ENDPOINT (login|requests, default requests),
//   LOADTEST_OTP_CODE (for requests endpoint), LOADTEST_CONTACT.
// Ramps 1k -> 10k -> 100k VUs.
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
const ENDPOINT = (__ENV.LOADTEST_ENDPOINT || 'requests').toLowerCase();
const CONTACT = __ENV.LOADTEST_CONTACT || '9000000000';
const OTP_CODE = __ENV.LOADTEST_OTP_CODE || '000000';
const DISTRICT = __ENV.LOADTEST_DISTRICT || 'chennai';
const BLOOD_GROUP = __ENV.LOADTEST_BLOOD_GROUP || 'O+';

export default function () {
  const seed = __VU + __ITER;
  if (ENDPOINT === 'login') {
    const creds = seed % 2 === 0 ? { email: `valid${seed}@seed.local`, password: 'Valid@1234' } : { email: `invalid${seed}@seed.local`, password: 'wrong' };
    const res = http.post(`${BASE}/api/donors/login`, JSON.stringify(creds), {
      headers: { 'Content-Type': 'application/json' },
    });
    check(res, { 'login responded': (r) => r.status === 200 || r.status === 401 || r.status === 429 || r.status === 503 });
  } else {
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
    check(res, { 'request responded': (r) => r.status === 200 || r.status === 201 || r.status === 400 || r.status === 429 || r.status === 503 });
  }
  sleep(0.05);
}
