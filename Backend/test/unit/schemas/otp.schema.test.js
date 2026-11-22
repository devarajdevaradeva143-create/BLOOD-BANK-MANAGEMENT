import { describe, it, expect } from 'vitest';
import { otpRequestSchema, otpVerifySchema } from '../../../src/schemas/otp.schema.js';

describe('schemas/otp', () => {
  it('otpRequestSchema requires 10-digit mobile + valid purpose', () => {
    expect(otpRequestSchema.safeParse({ mobile: '9000000000', purpose: 'donor' }).success).toBe(true);
    expect(otpRequestSchema.safeParse({ mobile: '9000000000', purpose: 'request' }).success).toBe(true);
    expect(otpRequestSchema.safeParse({ mobile: '9000000000', purpose: 'donation' }).success).toBe(true);
    expect(otpRequestSchema.safeParse({ mobile: '123', purpose: 'donor' }).success).toBe(false);
    expect(otpRequestSchema.safeParse({ mobile: '9000000000', purpose: 'reset' }).success).toBe(false);
    expect(otpRequestSchema.safeParse({}).success).toBe(false);
  });

  it('otpVerifySchema requires 10-digit mobile, 6-digit code, valid purpose', () => {
    expect(otpVerifySchema.safeParse({ mobile: '9000000000', code: '123456', purpose: 'donor' }).success).toBe(true);
    expect(otpVerifySchema.safeParse({ mobile: '123', code: '123456', purpose: 'donor' }).success).toBe(false);
    expect(otpVerifySchema.safeParse({ mobile: '9000000000', code: '123', purpose: 'donor' }).success).toBe(false);
    expect(otpVerifySchema.safeParse({ mobile: '9000000000', code: '123456', purpose: 'reset' }).success).toBe(false);
    expect(otpVerifySchema.safeParse({}).success).toBe(false);
  });
});
