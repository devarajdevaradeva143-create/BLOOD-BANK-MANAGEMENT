import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  genOtp,
  hashValue,
  verifyHash,
  isOnCooldown,
  otpExpiryDate,
} from '../../../src/utils/otp.js';

describe('utils/otp', () => {
  const now = Date.now();
  let realNow;

  beforeEach(() => {
    realNow = Date.now;
    vi.setSystemTime(new Date(now));
  });
  afterEach(() => {
    vi.useRealTimers();
    Date.now = realNow;
  });

  it('genOtp returns a 6-digit string', () => {
    for (let i = 0; i < 50; i++) {
      const otp = genOtp();
      expect(typeof otp).toBe('string');
      expect(/^\d{6}$/.test(otp)).toBe(true);
    }
  });

  it('hashValue/verifyHash: correct matches, wrong does not, timing-safe equal', () => {
    const h = hashValue('482913');
    expect(typeof h).toBe('string');
    expect(h.length).toBe(64); // sha256 hex
    expect(verifyHash('482913', h)).toBe(true);
    expect(verifyHash('000000', h)).toBe(false);
    expect(verifyHash('482913', 'not-a-hash')).toBe(false);
  });

  it('isOnCooldown: within window true, outside false, null false', () => {
    const sent = new Date(now - 30 * 1000).toISOString(); // 30s ago
    expect(isOnCooldown(sent, 60)).toBe(true); // inside 60s cooldown
    expect(isOnCooldown(sent, 10)).toBe(false); // outside 10s cooldown
    expect(isOnCooldown(null, 60)).toBe(false);
    expect(isOnCooldown(undefined, 60)).toBe(false);
  });

  it('otpExpiryDate: future by ttlMinutes', () => {
    const exp = otpExpiryDate(5);
    expect(exp.getTime() - now).toBeCloseTo(5 * 60 * 1000, -2);
    const exp1 = otpExpiryDate(1);
    expect(exp1.getTime() - now).toBeCloseTo(1 * 60 * 1000, -2);
    const def = otpExpiryDate();
    expect(def.getTime() - now).toBeCloseTo(5 * 60 * 1000, -2);
  });
});
