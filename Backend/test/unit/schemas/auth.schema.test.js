import { describe, it, expect } from 'vitest';
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  isStrongPassword,
  strongPasswordMessage,
  donorForgotPasswordSchema,
  donorResetPasswordSchema,
  donorLoginSchema,
  hospitalRegisterSchema,
  hospitalLoginSchema,
  hospitalUpdateSchema,
} from '../../../src/schemas/auth.schema.js';

describe('schemas/auth', () => {
  it('loginSchema accepts valid staffId+pin', () => {
    const r = loginSchema.safeParse({ staffId: 'DIST-001', pin: 'Dist@1234' });
    expect(r.success).toBe(true);
  });

  it('loginSchema rejects missing/short fields', () => {
    expect(loginSchema.safeParse({}).success).toBe(false);
    expect(loginSchema.safeParse({ staffId: 'x', pin: '123' }).success).toBe(false);
    expect(loginSchema.safeParse({ staffId: 'x', pin: '1'.repeat(11) }).success).toBe(false);
  });

  it('forgotPasswordSchema requires staffId', () => {
    expect(forgotPasswordSchema.safeParse({ staffId: 'DIST-001' }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({}).success).toBe(false);
  });

  it('resetPasswordSchema requires staffId, 6-digit code, strong newPin', () => {
    const good = resetPasswordSchema.safeParse({
      staffId: 'DIST-001',
      code: '123456',
      newPin: 'Str0ng!Pass',
    });
    expect(good.success).toBe(true);
    expect(resetPasswordSchema.safeParse({ staffId: 'x', code: '123', newPin: 'weak' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ staffId: 'x', code: '123456', newPin: 'weak' }).success).toBe(false);
  });

  it('isStrongPassword enforces 8+upper+lower+number+special', () => {
    expect(isStrongPassword('Str0ng!Pass')).toBe(true);
    expect(isStrongPassword('no special1')).toBe(false);
    expect(isStrongPassword('NOSPECIAL1!')).toBe(false);
    expect(isStrongPassword('NoNumber!')).toBe(false);
    expect(isStrongPassword('short1!')).toBe(false);
    expect(isStrongPassword('')).toBe(false);
  });

  it('strongPasswordMessage returns a hint string', () => {
    expect(typeof strongPasswordMessage()).toBe('string');
    expect(strongPasswordMessage().length).toBeGreaterThan(0);
  });

  it('donorForgotPasswordSchema requires valid email', () => {
    expect(donorForgotPasswordSchema.safeParse({ email: 'a@b.com' }).success).toBe(true);
    expect(donorForgotPasswordSchema.safeParse({ email: 'not-email' }).success).toBe(false);
    expect(donorForgotPasswordSchema.safeParse({}).success).toBe(false);
  });

  it('donorResetPasswordSchema requires email, 6-digit code, strong newPassword', () => {
    const good = donorResetPasswordSchema.safeParse({ email: 'a@b.com', code: '123456', newPassword: 'Str0ng!Pass' });
    expect(good.success).toBe(true);
    expect(donorResetPasswordSchema.safeParse({ email: 'a@b.com', code: '123', newPassword: 'weak' }).success).toBe(false);
  });

  it('donorLoginSchema requires email + password', () => {
    expect(donorLoginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(donorLoginSchema.safeParse({}).success).toBe(false);
  });

  it('hospitalRegisterSchema requires strong password + 10-digit phone', () => {
    const good = hospitalRegisterSchema.safeParse({
      hospitalName: 'City Hospital',
      registrationNumber: 'REG-001',
      email: 'a@b.com',
      phone: '9000000000',
      emergencyContact: '9000000001',
      address: '123 Main Street, Chennai',
      pincode: '600001',
      password: 'Str0ng!Pass',
    });
    expect(good.success).toBe(true);
    const bad = hospitalRegisterSchema.safeParse({ hospitalName: 'H', email: 'a@b.com', phone: '123', password: 'weak' });
    expect(bad.success).toBe(false);
  });

  it('hospitalLoginSchema requires email + password', () => {
    expect(hospitalLoginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(hospitalLoginSchema.safeParse({}).success).toBe(false);
  });

  it('hospitalUpdateSchema: all optional, immutable-ish fields optional', () => {
    expect(hospitalUpdateSchema.safeParse({}).success).toBe(true);
    expect(hospitalUpdateSchema.safeParse({ hospitalName: 'New Name', phone: '9000000000' }).success).toBe(true);
    expect(hospitalUpdateSchema.safeParse({ phone: '123' }).success).toBe(false);
  });
});
