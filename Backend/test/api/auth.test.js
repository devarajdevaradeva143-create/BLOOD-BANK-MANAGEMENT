import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff } from '../helpers.js';

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await loginStaff();
  });

  it('logs in a valid DistrictAdmin and returns accessToken + user', async () => {
    const res = await request().post('/api/auth/login').send({ staffId: 'DIST-QA', pin: 'Qa@1234' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user).toMatchObject({ staffId: 'DIST-QA', role: 'DistrictAdmin', districtId: 'chennai' });
    expect(res.body.user.pinHash).toBeUndefined();
    expect(res.body.user.refreshTokens).toBeUndefined();
  });

  it('rejects wrong pin with 401', async () => {
    const res = await request().post('/api/auth/login').send({ staffId: 'DIST-QA', pin: 'Wrong@1234' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid staff ID or PIN');
  });

  it('rejects missing staffId with 400 (validation)', async () => {
    const res = await request().post('/api/auth/login').send({ pin: 'Qa@1234' });
    expect(res.status).toBe(400);
    expect(res.body.issues).toBeDefined();
  });

  it('rejects unknown staffId with 401 (no enumeration)', async () => {
    const res = await request().post('/api/auth/login').send({ staffId: 'NOPE-QA', pin: 'Qa@1234' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me (auth required)', () => {
  let token;
  beforeEach(async () => {
    token = (await loginStaff()).accessToken;
  });

  it('returns 401 without token', async () => {
    const res = await request().get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 200 with bearer token', async () => {
    const res = await request().get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.staffId).toBe('DIST-QA');
  });

  it('returns 401 with invalid token', async () => {
    const res = await request().get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('returns 200 generic for existing staff', async () => {
    const res = await request().post('/api/auth/forgot-password').send({ staffId: 'DIST-QA' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('If an account exists, an OTP has been sent');
  });

  it('returns 200 generic for nonexistent staff (no enumeration)', async () => {
    const res = await request().post('/api/auth/forgot-password').send({ staffId: 'NOPE-QA' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('If an account exists, an OTP has been sent');
  });

  it('rejects missing staffId with 400', async () => {
    const res = await request().post('/api/auth/forgot-password').send({});
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/auth/change-password (auth required)', () => {
  it('requires authentication', async () => {
    const res = await request().post('/api/auth/change-password').send({ currentPin: 'x', newPin: 'Str0ng!Pass' });
    expect(res.status).toBe(401);
  });
});
