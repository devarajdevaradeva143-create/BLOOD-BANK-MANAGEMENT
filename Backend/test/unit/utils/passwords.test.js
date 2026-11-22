import { describe, it, expect } from 'vitest';
import { hashPin, comparePin, hashPassword, comparePassword } from '../../../src/utils/passwords.js';

describe('utils/passwords', () => {
  it('hashPin/comparePin: correct pin matches, wrong pin does not', async () => {
    const hash = await hashPin('Qa@1234');
    expect(typeof hash).toBe('string');
    expect(await comparePin('Qa@1234', hash)).toBe(true);
    expect(await comparePin('wrong', hash)).toBe(false);
    expect(await comparePin('Qa@1234', null)).toBe(false);
    expect(await comparePin('Qa@1234', '')).toBe(false);
  });

  it('hashPassword/comparePassword: correct password matches, wrong does not', async () => {
    const hash = await hashPassword('Str0ng!Pass');
    expect(typeof hash).toBe('string');
    expect(await comparePassword('Str0ng!Pass', hash)).toBe(true);
    expect(await comparePassword('Str0ng!Passw', hash)).toBe(false);
    expect(await comparePassword('x', null)).toBe(false);
  });

  it('pepper is applied: same pin different pepper -> different hash', async () => {
    const prev = process.env.PIN_PEPPER;
    process.env.PIN_PEPPER = 'pepper-a';
    const h1 = await hashPin('pin123!');
    process.env.PIN_PEPPER = 'pepper-b';
    const h2 = await hashPin('pin123!');
    process.env.PIN_PEPPER = prev;
    expect(h1).not.toBe(h2);
  });
});
