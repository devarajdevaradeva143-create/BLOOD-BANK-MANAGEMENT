import { describe, it, expect } from 'vitest';
import { request } from '../helpers.js';

describe('GET /api/availability (public)', () => {
  it('returns availability for a district+bloodGroup', async () => {
    const res = await request().get('/api/availability?districtId=chennai&bloodGroup=O%2B&units=3');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      districtId: 'chennai',
      bloodGroup: 'O+',
      required: 3,
      isAvailable: true,
    });
    expect(typeof res.body.available).toBe('number');
  });

  it('defaults units to 1', async () => {
    const res = await request().get('/api/availability?districtId=chennai&bloodGroup=A%2B');
    expect(res.status).toBe(200);
    expect(res.body.required).toBe(1);
  });

  it('reports unavailable when required exceeds stock', async () => {
    const res = await request().get('/api/availability?districtId=chennai&bloodGroup=O%2B&units=999999');
    expect(res.status).toBe(200);
    expect(res.body.isAvailable).toBe(false);
  });

  it('rejects missing districtId with 400', async () => {
    const res = await request().get('/api/availability?bloodGroup=O%2B');
    expect(res.status).toBe(400);
  });

  it('rejects missing bloodGroup with 400', async () => {
    const res = await request().get('/api/availability?districtId=chennai');
    expect(res.status).toBe(400);
  });

  it('rejects invalid bloodGroup with 400', async () => {
    const res = await request().get('/api/availability?districtId=chennai&bloodGroup=X%2B');
    expect(res.status).toBe(400);
  });

  it('rejects invalid units with 400', async () => {
    const res = await request().get('/api/availability?districtId=chennai&bloodGroup=O%2B&units=abc');
    expect(res.status).toBe(400);
  });
});

