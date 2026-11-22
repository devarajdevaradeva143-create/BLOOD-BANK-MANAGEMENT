import { describe, it, expect } from 'vitest';
import { signAccess, signRefresh, setRefreshCookie, clearRefreshCookie } from '../../../src/utils/jwt.js';

describe('utils/jwt', () => {
  const user = { _id: '64a1b2c3d4e5f60000000001', role: 'DistrictAdmin', districtId: 'chennai' };

  it('access token decodes with correct payload', async () => {
    const { default: jwt } = await import('jsonwebtoken');
    // We cannot read config secret here without importing env; instead
    // verify round-trip via sign + a second sign is not verification.
    // Import config to get the actual secret.
    const { config } = await import('../../../src/config/env.js');
    const token = signAccess(user);
    const decoded = jwt.verify(token, config.jwt.accessSecret);
    expect(decoded.id).toBe(user._id);
    expect(decoded.role).toBe(user.role);
    expect(decoded.districtId).toBe(user.districtId);
    expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('refresh token decodes with refresh secret', async () => {
    const { default: jwt } = await import('jsonwebtoken');
    const { config } = await import('../../../src/config/env.js');
    const token = signRefresh(user);
    const decoded = jwt.verify(token, config.jwt.refreshSecret);
    expect(decoded.id).toBe(user._id);
    expect(decoded.role).toBe(user.role);
  });

  it('wrong secret rejects token', async () => {
    const { default: jwt } = await import('jsonwebtoken');
    const token = signAccess(user);
    expect(() => jwt.verify(token, 'wrong-secret')).toThrow();
  });

  it('setRefreshCookie and clearRefreshCookie set/clear the cookie', () => {
    const res = { cookies: [], headers: {}, _cookie: { set: () => {} } };
    // Minimal fake response with cookie() method like express.
    const cookieCalls = [];
    const fakeRes = {
      cookie: (name, val, opts) => { cookieCalls.push({ name, val, opts }); return fakeRes; },
      clearCookie: (name, opts) => { cookieCalls.push({ name, cleared: true, opts }); return fakeRes; },
      getHeader: () => undefined,
      setHeader: () => {},
    };
    setRefreshCookie(fakeRes, 'refreshtoken123');
    expect(cookieCalls.some((c) => c.name === 'refreshToken' && c.val === 'refreshtoken123')).toBe(true);
    const httpOnly = cookieCalls.find((c) => c.name === 'refreshToken').opts.httpOnly;
    expect(httpOnly).toBe(true);
    clearRefreshCookie(fakeRes);
    expect(cookieCalls.some((c) => c.name === 'refreshToken' && c.cleared)).toBe(true);
  });
});
