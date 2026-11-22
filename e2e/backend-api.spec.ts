import { test, expect } from '@playwright/test';

// Override project-level baseURL so API calls always hit the backend on 5001.
test.use({ baseURL: 'http://localhost:5001' });

test.describe('Backend API smoke tests', () => {
  test('GET /healthz returns 200 and healthy status', async ({ request }) => {
    const res = await request.get('/healthz');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  test('GET /api/stats returns 200', async ({ request }) => {
    const res = await request.get('/api/stats');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty('availableUnits');
  });

  test('POST /api/auth/login rejects missing staffId with 400', async ({ request }) => {
    const res = await request.post('/api/auth/login', { data: { pin: '1234' } });
    expect(res.status()).toBe(400);
  });

  test('POST /api/auth/login rejects unknown staffId with 401', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { staffId: 'DOES-NOT-EXIST-QA', pin: '1234' },
    });
    expect(res.status()).toBe(401);
  });

  test('POST /api/auth/login succeeds for DistrictAdmin DIST-QA', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { staffId: 'DIST-QA', pin: 'Qa@1234' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.accessToken).toBeDefined();
    expect(body.user.staffId).toBe('DIST-QA');
  });

  test('POST /api/auth/login succeeds for SuperAdmin SUPER-QA', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { staffId: 'SUPER-QA', pin: 'Admin@123' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.user.role).toBe('SuperAdmin');
  });
});
