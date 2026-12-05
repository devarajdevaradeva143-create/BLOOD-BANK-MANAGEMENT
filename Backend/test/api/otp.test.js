import { describe, it, expect, beforeEach } from 'vitest';
import { request, insertOtp } from '../helpers.js';

describe('POST /api/otp/request', () => {
  const insertedMobile = `9000000${String(Date.now()).slice(-3)}`;
  const requestMobile = `9000001${String(Date.now()).slice(-3)}`;
  beforeEach(async () => {
    await insertOtp({ target: insertedMobile, code: '111111', purpose: 'request' });
  });

  it('sends an OTP and returns 201', async () => {
    const res = await request().post('/api/otp/request').send({ mobile: requestMobile, purpose: 'request' });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('OTP sent');
    expect(res.body.expiresIn).toBe(300);
  });

  it('rejects invalid mobile', async () => {
    const res = await request().post('/api/otp/request').send({ mobile: '123', purpose: 'request' });
    expect(res.status).toBe(400);
  });

  it('rejects invalid purpose', async () => {
    // 'reset' is a VALID purpose (password-reset flows) — use a bogus value.
    const res = await request().post('/api/otp/request').send({ mobile: requestMobile, purpose: 'bogus-purpose' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/otp/verify', () => {
  it('verifies a valid OTP', async () => {
    await insertOtp({ target: '9000000002', code: '222222', purpose: 'request' });
    const res = await request().post('/api/otp/verify').send({ mobile: '9000000002', code: '222222', purpose: 'request' });
    expect(res.status).toBe(200);
    expect(res.body.verified).toBe(true);
  });

  it('rejects wrong code', async () => {
    await insertOtp({ target: '9000000003', code: '333333', purpose: 'request' });
    const res = await request().post('/api/otp/verify').send({ mobile: '9000000003', code: '000000', purpose: 'request' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid or expired OTP');
  });

  it('rejects expired/consumed OTP', async () => {
    await insertOtp({ target: '9000000004', code: '444444', purpose: 'request', ttlMinutes: 0 });
    const res = await request().post('/api/otp/verify').send({ mobile: '9000000004', code: '444444', purpose: 'request' });
    expect(res.status).toBe(400);
  });
});
