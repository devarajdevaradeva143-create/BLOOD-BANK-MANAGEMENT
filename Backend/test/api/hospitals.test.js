import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff, makeHospital, makeUser } from '../helpers.js';

describe('GET /api/hospitals (DistrictAdmin/SuperAdmin)', () => {
  let distToken, superToken;
  beforeEach(async () => {
    distToken = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
    await makeUser({ staffId: 'SUPER-QA', role: 'SuperAdmin', districtId: '', pin: 'Admin@123' });
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
  });

  it('returns 200 for DistrictAdmin', async () => {
    const res = await request().get('/api/hospitals').set('Authorization', `Bearer ${distToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('returns 200 for SuperAdmin', async () => {
    const res = await request().get('/api/hospitals').set('Authorization', `Bearer ${superToken}`);
    expect(res.status).toBe(200);
  });

  it('returns 401 without token', async () => {
    const res = await request().get('/api/hospitals');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/hospitals/register', () => {
  const base = {
    hospitalName: 'QA Reg Hospital',
    registrationNumber: `QAREG-${Date.now()}`,
    email: `qareg${Date.now()}@test.local`,
    phone: '9000000000',
    emergencyContact: '9000000001',
    district: 'Chennai',
    districtId: 'chennai',
    address: '1 QA Reg Street, Chennai',
    pincode: '600001',
    password: 'Str0ng!Pass',
  };

  it('registers a hospital (active:false) and returns 201', async () => {
    const res = await request().post('/api/hospitals/register').send(base);
    expect(res.status).toBe(201);
    expect(res.body.message).toContain('Pending admin approval');
    expect(res.body.hospital.active).toBe(false);
    expect(res.body.hospital.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email with 409', async () => {
    await request().post('/api/hospitals/register').send(base);
    const res = await request().post('/api/hospitals/register').send({ ...base, registrationNumber: `QAREG-${Date.now() + 1}` });
    expect(res.status).toBe(409);
  });

  it('rejects weak password and bad phone with 400', async () => {
    expect((await request().post('/api/hospitals/register').send({ ...base, password: 'weak' })).status).toBe(400);
    expect((await request().post('/api/hospitals/register').send({ ...base, password: 'Str0ng!Pass', phone: '123' })).status).toBe(400);
  });
});

describe('POST /api/hospitals/login', () => {
  let email, password;
  beforeEach(async () => {
    email = `qalogin${Date.now()}@test.local`;
    password = 'Str0ng!Pass';
    await makeHospital({ email, password, active: true });
  });

  it('logs in an active hospital', async () => {
    const res = await request().post('/api/hospitals/login').send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.hospitalName).toBe('QA Hospital');
  });

  it('rejects wrong password with 401', async () => {
    const res = await request().post('/api/hospitals/login').send({ email, password: 'Wrong@1234' });
    expect(res.status).toBe(401);
  });

  it('rejects inactive hospital with 401', async () => {
    await makeHospital({ email: `inactive${Date.now()}@test.local`, password, active: false });
    const res = await request().post('/api/hospitals/login').send({ email: `inactive${Date.now()}@test.local`, password });
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/hospitals/:id/status (SuperAdmin)', () => {
  let superToken, hospital;
  beforeEach(async () => {
    superToken = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
    hospital = await makeHospital({ active: true });
  });

  it('approves a hospital', async () => {
    const res = await request().patch(`/api/hospitals/${hospital._id}/status`).set('Authorization', `Bearer ${superToken}`).send({ active: true });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Hospital approved');
  });

  it('suspends a hospital', async () => {
    const res = await request().patch(`/api/hospitals/${hospital._id}/status`).set('Authorization', `Bearer ${superToken}`).send({ active: false });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Hospital suspended');
  });

  it('rejects non-boolean active', async () => {
    const res = await request().patch(`/api/hospitals/${hospital._id}/status`).set('Authorization', `Bearer ${superToken}`).send({ active: 'yes' });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('active must be a boolean');
  });

  it('returns 404 for unknown id', async () => {
    const res = await request().patch('/api/hospitals/000000000000000000000000').set('Authorization', `Bearer ${superToken}`).send({ active: false });
    expect(res.status).toBe(404);
  });
});
