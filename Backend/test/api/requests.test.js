import { describe, it, expect, beforeEach } from 'vitest';
import { request, insertOtp, loginStaff, makeHospital, loginHospital } from '../helpers.js';

describe('POST /api/requests (public, OTP-gated)', () => {
  beforeEach(async () => {
    await insertOtp({ target: '9000000020', code: '777777', purpose: 'request' });
  });

  it('creates a request with valid OTP and returns 201', async () => {
    const res = await request().post('/api/requests').send({
      patientName: 'Patient One',
      patientAge: 35,
      gender: 'Female',
      bloodGroup: 'O+',
      units: 2,
      requiredDate: '2026-12-10',
      reason: 'Emergency surgery',
      districtId: 'chennai',
      hospitalName: 'City Hospital',
      hospitalAddress: '1 Hospital Road',
      contact: '9000000020',
      requestType: 'emergency',
      code: '777777',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Request submitted');
    expect(res.body.request.requestId).toMatch(/^REQ-/);
    expect(res.body.request.contactVerified).toBe(true);
  });

  it('rejects missing contact with 400', async () => {
    const res = await request().post('/api/requests').send({ code: '777777' });
    expect(res.status).toBe(400);
  });

  it('rejects wrong OTP with 400', async () => {
    const res = await request().post('/api/requests').send({
      patientName: 'P', patientAge: 5, gender: 'Male', bloodGroup: 'O+', units: 1,
      requiredDate: '2026-12-10', reason: 'x', districtId: 'chennai',
      hospitalName: 'H', hospitalAddress: 'addr', contact: '9000000020', requestType: 'normal', code: '000000',
    });
    expect(res.status).toBe(400);
  });

  it('rejects validation failures (short patientName, bad bloodGroup)', async () => {
    expect(
      (await request().post('/api/requests').send({ ...{ patientName: 'Al', patientAge: 5, gender: 'Male', bloodGroup: 'O+', units: 1, requiredDate: '2026-12-10', reason: 'x', districtId: 'chennai', hospitalName: 'H', hospitalAddress: 'addr', contact: '9000000020', requestType: 'normal', code: '777777' } })).status
    ).toBe(400);
    expect(
      (await request().post('/api/requests').send({ patientName: 'Valid Name', patientAge: 5, gender: 'Male', bloodGroup: 'X+', units: 1, requiredDate: '2026-12-10', reason: 'x', districtId: 'chennai', hospitalName: 'H', hospitalAddress: 'addr', contact: '9000000020', requestType: 'normal', code: '777777' })).status
    ).toBe(400);
  });
});

describe('POST /api/requests/bulk (Hospital + OTP)', () => {
  let token, h;
  beforeEach(async () => {
    h = await makeHospital({ email: `bulk${Date.now()}@test.local`, districtId: 'chennai', active: true });
    const { accessToken } = await loginHospital(h.email, 'Demo@1234');
    token = accessToken;
    await insertOtp({ target: h.phone, code: '888888', purpose: 'request' });
  });

  it('creates bulk requests and returns 201 with groupId', async () => {
    const res = await request().post('/api/requests/bulk')
      .set('Authorization', `Bearer ${token}`)
      .send({
        requestType: 'routine', priority: 'normal',
        districtId: 'chennai', requiredDate: '2026-12-10', requiredTime: '10:00',
        hospitalName: 'City Hospital', hospitalAddress: '1 Hospital Road',
        contact: h.phone, code: '888888',
        doctor: { name: 'Dr Smith', id: 'D1', department: 'Cardiology', contact: '9000000031' },
        patients: [
          { name: 'P1', age: 10, gender: 'Female', bloodGroup: 'A+', component: 'prbc', units: 1, ward: 'W1', diagnosis: 'dengue' },
          { name: 'P2', age: 40, gender: 'Male', bloodGroup: 'O-', component: 'ffp', units: 2, ward: 'W2', diagnosis: 'trauma' },
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body.groupId).toMatch(/^BR-/);
    expect(res.body.requests.length).toBe(2);
    expect(res.body.requests.every((r) => r.status === 'submitted')).toBe(true);
  });

  it('rejects non-hospital role with 403', async () => {
    const { accessToken } = await loginStaff('SUPER-QA', 'Admin@123');
    const res = await request().post('/api/requests/bulk').set('Authorization', `Bearer ${accessToken}`).send({});
    expect(res.status).toBe(403);
  });

  it('rejects missing OTP code with 400', async () => {
    const res = await request().post('/api/requests/bulk').set('Authorization', `Bearer ${token}`).send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/requests (auth required, scoped)', () => {
  let distToken;
  beforeEach(async () => {
    distToken = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
  });

  it('returns 401 without token', async () => {
    const res = await request().get('/api/requests');
    expect(res.status).toBe(401);
  });

  it('returns 200 with pagination for DistrictAdmin', async () => {
    const res = await request().get('/api/requests?page=1&limit=10').set('Authorization', `Bearer ${distToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.totalPages).toBeGreaterThanOrEqual(1);
  });

  it('filters by bloodGroup and status', async () => {
    const res = await request().get('/api/requests?bloodGroup=O+&status=submitted').set('Authorization', `Bearer ${distToken}`);
    expect(res.status).toBe(200);
    res.body.data.forEach((r) => {
      expect(r.bloodGroup).toBe('O+');
      expect(r.status).toBe('submitted');
    });
  });
});

describe('PATCH /api/requests/:id/status', () => {
  let distToken, requestId;
  beforeEach(async () => {
    distToken = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
    await insertOtp({ target: '9000000021', code: '999999', purpose: 'request' });
    const res = await request().post('/api/requests').send({
      patientName: 'Status Patient', patientAge: 30, gender: 'Male', bloodGroup: 'B+', units: 1,
      requiredDate: '2026-12-10', reason: 'status test', districtId: 'chennai',
      hospitalName: 'City Hospital', hospitalAddress: '1 Hospital Road', contact: '9000000021', requestType: 'normal', code: '999999',
    });
    requestId = res.body.request.requestId;
  });

  it('approves a submitted request (DistrictAdmin, same district)', async () => {
    const res = await request().patch(`/api/requests/${requestId}/status`).set('Authorization', `Bearer ${distToken}`).send({ status: 'approved' });
    expect(res.status).toBe(200);
    expect(res.body.request.status).toBe('approved');
  });

  it('fulfills an approved request', async () => {
    await request().patch(`/api/requests/${requestId}/status`).set('Authorization', `Bearer ${distToken}`).send({ status: 'approved' });
    const res = await request().patch(`/api/requests/${requestId}/status`).set('Authorization', `Bearer ${distToken}`).send({ status: 'fulfilled' });
    expect(res.status).toBe(200);
    expect(res.body.request.status).toBe('fulfilled');
  });

  it('rejects invalid transition (submitted -> fulfilled)', async () => {
    // create a fresh submitted request
    await insertOtp({ target: '9000000022', code: '101010', purpose: 'request' });
    const r = await request().post('/api/requests').send({
      patientName: 'T2 Patient', patientAge: 30, gender: 'Male', bloodGroup: 'B+', units: 1,
      requiredDate: '2026-12-10', reason: 'transition test', districtId: 'chennai',
      hospitalName: 'City Hospital', hospitalAddress: '1 Hospital Road', contact: '9000000022', requestType: 'normal', code: '101010',
    });
    const res = await request().patch(`/api/requests/${r.body.request.requestId}/status`).set('Authorization', `Bearer ${distToken}`).send({ status: 'fulfilled' });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Invalid status transition');
  });

  it('returns 404 for unknown request', async () => {
    const res = await request().patch('/api/requests/REQ-NONEXISTENT/status').set('Authorization', `Bearer ${distToken}`).send({ status: 'approved' });
    expect(res.status).toBe(404);
  });
});
