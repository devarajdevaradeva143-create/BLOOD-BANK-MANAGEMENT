import { describe, it, expect } from 'vitest';
import { request } from '../helpers.js';

describe('GET /healthz', () => {
  it('returns 200 with readiness fields when DB is connected', async () => {
    const res = await request().get('/healthz');
    expect(res.status).toBe(200);
    const body = res.body;
    expect(body.ok).toBe(true);
    expect(body.env).toBe('test');
    expect(body.db).toBe(true);
    expect(body.time).toBeDefined();
    expect(body.queues).toBeDefined();
  });

  it('includes x-request-id response header', async () => {
    const res = await request().get('/healthz');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(typeof res.headers['x-request-id']).toBe('string');
  });
});
