import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff } from '../helpers.js';

describe('GET /api/blood-banks (DistrictAdmin/SuperAdmin)', () => {
  let distToken;
  beforeEach(async () => {
    distToken = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
  });

  it('lists blood banks', async () => {
    const res = await request().get('/api/blood-banks').set('Authorization', `Bearer ${distToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('returns 401 without token', async () => {
    expect((await request().get('/api/blood-banks')).status).toBe(401);
  });
});

describe('POST /api/blood-banks (SuperAdmin)', () => {
  let superToken;
  beforeEach(async () => {
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
  });

  it('creates a blood bank and returns 201', async () => {
    const res = await request().post('/api/blood-banks').set('Authorization', `Bearer ${superToken}`).send({
      name: 'QA Blood Bank',
      district: 'Chennai',
      districtId: 'chennai',
      contact: '9000000050',
      address: '1 Bank Street, Chennai',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Blood bank created');
    expect(res.body.bank.bankId).toMatch(/^BB-/);
  });

  it('rejects missing name with 400', async () => {
    const res = await request().post('/api/blood-banks').set('Authorization', `Bearer ${superToken}`).send({});
    expect(res.status).toBe(400);
  });

  it('rejects duplicate bankId with 409', async () => {
    await request().post('/api/blood-banks').set('Authorization', `Bearer ${superToken}`).send({ name: 'Bank A', bankId: 'BB-QADUP', district: 'Chennai' });
    const res = await request().post('/api/blood-banks').set('Authorization', `Bearer ${superToken}`).send({ name: 'Bank B', bankId: 'BB-QADUP', district: 'Coimbatore' });
    expect(res.status).toBe(409);
  });
});

describe('PATCH /api/blood-banks/:id (SuperAdmin)', () => {
  let superToken, bankId;
  beforeEach(async () => {
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
    const res = await request().post('/api/blood-banks').set('Authorization', `Bearer ${superToken}`).send({ name: 'Bank To Update', district: 'Chennai' });
    bankId = res.body.bank.bankId;
  });

  it('updates a blood bank', async () => {
    const res = await request().patch(`/api/blood-banks/${bankId}`).set('Authorization', `Bearer ${superToken}`).send({ name: 'Updated Bank', status: 'Inactive' });
    expect(res.status).toBe(200);
    expect(res.body.bank.name).toBe('Updated Bank');
    expect(res.body.bank.status).toBe('Inactive');
  });

  it('rejects invalid status with 400', async () => {
    const res = await request().patch(`/api/blood-banks/${bankId}`).set('Authorization', `Bearer ${superToken}`).send({ status: 'Closed' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown bank', async () => {
    const res = await request().patch('/api/blood-banks/000000000000000000000000').set('Authorization', `Bearer ${superToken}`).send({ name: 'x' });
    expect(res.status).toBe(404);
  });
});
