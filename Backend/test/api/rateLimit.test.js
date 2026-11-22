import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff } from '../helpers.js';

describe('rate limit headers', () => {
  let token;
  beforeEach(async () => {
    token = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
  });

  it('exposes standard draft-7 rate limit headers on responses', async () => {
    const res = await request().get('/api/units').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.headers['ratelimit-policy']).toBeDefined();
    expect(res.headers['ratelimit']).toBeDefined();
  });

  it('uses lenient test limit of 10000', async () => {
    const res = await request().get('/api/units').set('Authorization', `Bearer ${token}`);
    expect(res.headers['ratelimit-policy']).toContain('10000');
  });
});

describe('x-request-id and CORS', () => {
  it('echoes x-request-id header back', async () => {
    const res = await request().get('/healthz').set('x-request-id', 'my-fixed-id-123');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('my-fixed-id-123');
  });

  it('allows localhost origin (CORS)', async () => {
    const res = await request().get('/healthz').set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(200);
  });

  it('blocks disallowed origin with 403', async () => {
    const res = await request().get('/healthz').set('Origin', 'http://evil.example.com');
    expect(res.status).toBe(403);
  });
});
