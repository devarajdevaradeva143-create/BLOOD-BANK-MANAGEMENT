import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff, makeUser } from '../helpers.js';

describe('GET /api/admins (SuperAdmin)', () => {
  let superToken;
  beforeEach(async () => {
    await makeUser({ staffId: 'SUPER-QA', role: 'SuperAdmin', districtId: '', pin: 'Admin@123' });
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
  });

  it('lists admins', async () => {
    const res = await request().get('/api/admins').set('Authorization', `Bearer ${superToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('returns 403 for DistrictAdmin', async () => {
    const distToken = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
    const res = await request().get('/api/admins').set('Authorization', `Bearer ${distToken}`);
    expect(res.status).toBe(403);
  });
});

describe('POST /api/admins (SuperAdmin)', () => {
  let superToken;
  beforeEach(async () => {
    await makeUser({ staffId: 'SUPER-QA', role: 'SuperAdmin', districtId: '', pin: 'Admin@123' });
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
  });

  it('creates an admin and returns 201', async () => {
    const res = await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({
      staffId: `DIST-NEW-${Date.now()}`,
      name: 'New Admin',
      role: 'DistrictAdmin',
      pin: 'New@1234',
      districtId: 'coimbatore',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Admin created');
    expect(res.body.user.staffId).toMatch(/^DIST-NEW-/);
  });

  it('rejects duplicate staffId with 409', async () => {
    await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: 'DIST-DUP', name: 'A', role: 'DistrictAdmin', pin: 'New@1234' });
    const res = await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: 'DIST-DUP', name: 'B', role: 'DistrictAdmin', pin: 'New@1234' });
    expect(res.status).toBe(409);
  });

  it('rejects invalid role and weak pin with 400', async () => {
    const sid = `x-${Date.now()}`;
    expect((await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: sid, name: 'x', role: 'Donor', pin: 'New@1234' })).status).toBe(400);
    expect((await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: sid, name: 'x', role: 'DistrictAdmin', pin: 'weak' })).status).toBe(400);
    expect((await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: sid, name: 'x', role: 'DistrictAdmin', pin: 'New@1234' })).status).toBe(201);
  });
});

describe('PATCH /api/admins/:id and POST /api/admins/:id/reset-pin (SuperAdmin)', () => {
  let superToken, adminId;
  beforeEach(async () => {
    await makeUser({ staffId: 'SUPER-QA', role: 'SuperAdmin', districtId: '', pin: 'Admin@123' });
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
    const res = await request().post('/api/admins').set('Authorization', `Bearer ${superToken}`).send({ staffId: `DIST-UPD-${Date.now()}`, name: 'To Update', role: 'DistrictAdmin', pin: 'Old@1234', districtId: 'salem' });
    adminId = res.body.user.id;
  });

  it('updates an admin', async () => {
    const res = await request().patch(`/api/admins/${adminId}`).set('Authorization', `Bearer ${superToken}`).send({ name: 'Updated Name', active: true });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Updated Name');
  });

  it('resets an admin pin', async () => {
    const res = await request().post(`/api/admins/${adminId}/reset-pin`).set('Authorization', `Bearer ${superToken}`).send({ newPin: 'Reset@1234' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('PIN reset successful');
  });

  it('rejects weak newPin with 400', async () => {
    const res = await request().post(`/api/admins/${adminId}/reset-pin`).set('Authorization', `Bearer ${superToken}`).send({ newPin: 'weak' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown admin', async () => {
    const res = await request().patch('/api/admins/000000000000000000000000').set('Authorization', `Bearer ${superToken}`).send({ name: 'x' });
    expect(res.status).toBe(404);
  });
});
