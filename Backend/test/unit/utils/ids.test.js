import { describe, it, expect } from 'vitest';
import {
  genRequestId,
  genDonationId,
  genMessageId,
  genGroupId,
  genDonorId,
  genUnitCode,
} from '../../../src/utils/ids.js';

describe('utils/ids', () => {
  it('genRequestId format REQ-XXXXXX', () => {
    const id = genRequestId();
    expect(/^REQ-[A-Za-z0-9]{6}$/.test(id)).toBe(true);
  });

  it('genDonationId format DON-XXXXXX', () => {
    const id = genDonationId();
    expect(/^DON-[A-Za-z0-9]{6}$/.test(id)).toBe(true);
  });

  it('genMessageId format MSG-XXXXXX', () => {
    const id = genMessageId();
    expect(/^MSG-[A-Za-z0-9]{6}$/.test(id)).toBe(true);
  });

  it('genGroupId format BR-YYYY-XXXXXX', () => {
    const id = genGroupId(new Date(2026, 8, 22));
    expect(/^BR-2026-[A-Za-z0-9]{6}$/.test(id)).toBe(true);
    const id2 = genGroupId();
    expect(/^BR-\d{4}-[A-Za-z0-9]{6}$/.test(id2)).toBe(true);
  });

  it('genDonorId format BBMS-DNR-YYYYMMDD-XXXX', () => {
    const id = genDonorId(new Date(2026, 8, 23));
    expect(/^BBMS-DNR-20260923-[A-Za-z0-9]{4}$/.test(id)).toBe(true);
  });

  it('genUnitCode format BU-hex', () => {
    const id = genUnitCode();
    expect(/^BU-[0-9a-f]{6}$/.test(id)).toBe(true);
  });

  it('ids are unique across calls', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      ids.add(genRequestId());
      ids.add(genDonationId());
      ids.add(genUnitCode());
    }
    expect(ids.size).toBe(300);
  });
});
