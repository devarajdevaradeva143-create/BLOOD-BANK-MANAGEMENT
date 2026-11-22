import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { request, insertOtp, donorRegisterTarget, makeDonor } from '../helpers.js';

describe('POST /api/donors/request-register-otp', () => {
  it('returns 200 for a new email', async () => {
    const email = `new${Date.now()}@test.local`;
    const res = await request().post('/api/donors/request-register-otp').send({ email });
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('OTP');
  });

  it('returns 409 if email already exists', async () => {
    const email = `existing${Date.now()}@test.local`;
    await makeDonor({ email });
    const res = await request().post('/api/donors/request-register-otp').send({ email });
    expect(res.status).toBe(409);
  });

  it('rejects missing email with 400', async () => {
    const res = await request().post('/api/donors/request-register-otp').send({});
    expect(res.status).toBe(400);
  });
});

describe('POST /api/donors (registration, backend OTP path)', () => {
  const ts = Date.now();
  const email = `newreg${ts}@test.local`;
  const mobile = `9000000${String(ts).slice(-3)}`;
  beforeEach(async () => {
    await insertOtp({ target: donorRegisterTarget(email), code: '654321', purpose: 'donor' });
  });

  it('registers a donor with a valid 6-digit emailOtpCode', async () => {
    const res = await request().post('/api/donors').send({
      fullName: 'New Reg Donor',
      dob: '2000-01-01',
      age: 25,
      gender: 'Male',
      bloodGroup: 'O+',
      mobile,
      email,
      password: 'Str0ng!Pass',
      district: 'Chennai',
      districtId: 'chennai',
      city: 'Chennai',
      address: '1 New Reg Street, Chennai',
      emailOtpCode: '654321',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Donor registered');
    expect(res.body.donor.donorId).toMatch(/^BBMS-DNR-/);
    expect(res.body.donor.passwordHash).toBeUndefined();
  });

  it('rejects missing verification code with 400', async () => {
    const res = await request().post('/api/donors').send({
      fullName: 'X', dob: '2000-01-01', age: 25, gender: 'Male', bloodGroup: 'O+',
      mobile: `9000000${String(ts + 1).slice(-3)}`, email: `noverify${ts}@test.local`, password: 'Str0ng!Pass',
      district: 'Chennai', districtId: 'chennai', city: 'Chennai', address: '1 X Street',
    });
    expect(res.status).toBe(400);
  });

  it('rejects invalid OTP code with 400', async () => {
    await insertOtp({ target: donorRegisterTarget(`badcode${ts}@test.local`), code: '000000', purpose: 'donor' });
    const res = await request().post('/api/donors').send({
      fullName: 'X', dob: '2000-01-01', age: 25, gender: 'Male', bloodGroup: 'O+',
      mobile: `9000000${String(ts + 2).slice(-3)}`, email: `badcode${ts}@test.local`, password: 'Str0ng!Pass',
      district: 'Chennai', districtId: 'chennai', city: 'Chennai', address: '1 X Street',
      emailOtpCode: 'wrong',
    });
    expect(res.status).toBe(400);
  });

  it('returns 409 for duplicate email', async () => {
    const dupEmail = `dup${ts}@test.local`;
    await insertOtp({ target: donorRegisterTarget(dupEmail), code: '111111', purpose: 'donor' });
    await request().post('/api/donors').send({
      fullName: 'Dup', dob: '2000-01-01', age: 25, gender: 'Male', bloodGroup: 'O+',
      mobile: `9000000${String(ts + 3).slice(-3)}`, email: dupEmail, password: 'Str0ng!Pass',
      district: 'Chennai', districtId: 'chennai', city: 'Chennai', address: '1 Dup Street',
      emailOtpCode: '111111',
    });
    // OTP consumed after first registration — insert a fresh one for the dup attempt.
    await insertOtp({ target: donorRegisterTarget(dupEmail), code: '222222', purpose: 'donor' });
    const res = await request().post('/api/donors').send({
      fullName: 'Dup2', dob: '2000-01-01', age: 26, gender: 'Female', bloodGroup: 'A+',
      mobile: `9000000${String(ts + 4).slice(-3)}`, email: dupEmail, password: 'Str0ng!Pass',
      district: 'Chennai', districtId: 'chennai', city: 'Chennai', address: '1 Dup2 Street',
      emailOtpCode: '222222',
    });
    expect(res.status).toBe(409);
  });
});

describe('GET /api/donors/map and GET /api/donors (auth required)', () => {
  let token;
  const meEmail = `donorme${Date.now()}@test.local`;
  const meMobile = `9100000${String(Date.now()).slice(-3)}`;
  beforeAll(async () => {
    const d = await makeDonor({ email: meEmail, mobile: meMobile });
    const res = await request().post('/api/donors/login').send({ email: d.email, password: 'Str0ng!Pass' });
    expect(res.status).toBe(200);
    token = res.body.accessToken;
  });

  it('GET /api/donors/me returns 401 without token and 200 with token', async () => {
    const noAuth = await request().get('/api/donors/me');
    expect(noAuth.status).toBe(401);
    const withAuth = await request().get('/api/donors/me').set('Authorization', `Bearer ${token}`);
    expect(withAuth.status).toBe(200);
    expect(withAuth.body.user.email).toBe(meEmail);
  });

  it('GET /api/donors/map returns donor list (auth required)', async () => {
    const noAuth = await request().get('/api/donors/map');
    expect(noAuth.status).toBe(401);
    const withAuth = await request().get('/api/donors/map').set('Authorization', `Bearer ${token}`);
    expect(withAuth.status).toBe(200);
    expect(withAuth.body.data).toBeInstanceOf(Array);
  });

  it('GET /api/donors lists donors with pagination', async () => {
    const res = await request().get('/api/donors?page=1&limit=5').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(5);
  });
});
