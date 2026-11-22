import { describe, it, expect } from 'vitest';
import { unitCreateSchema, unitStatusSchema, testResultSchema } from '../../../src/schemas/unit.schema.js';

describe('schemas/unit', () => {
  const base = {
    bloodGroup: 'O+',
    component: 'prbc',
    district: 'Chennai',
    collectionDate: '2026-11-01',
    expiryDate: '2026-12-01',
    storageLocation: 'Rack A1',
    quantity: 5,
    collectionStaff: 'Nurse',
  };

  it('unitCreateSchema accepts valid unit', () => {
    expect(unitCreateSchema.safeParse(base).success).toBe(true);
    expect(unitCreateSchema.safeParse({ ...base, unitCode: 'BU-101' }).success).toBe(true);
  });

  it('rejects invalid unitCode', () => {
    expect(unitCreateSchema.safeParse({ ...base, unitCode: 'invalid code!' }).success).toBe(false);
  });

  it('rejects missing required fields and out-of-range quantity', () => {
    expect(unitCreateSchema.safeParse({}).success).toBe(false);
    expect(unitCreateSchema.safeParse({ ...base, quantity: 0 }).success).toBe(false);
    expect(unitCreateSchema.safeParse({ ...base, component: 'x' }).success).toBe(false);
    expect(unitCreateSchema.safeParse({ ...base, bloodGroup: 'X+' }).success).toBe(false);
  });

  it('unitStatusSchema accepts valid statuses', () => {
    for (const s of ['Available', 'UnderTesting', 'Reserved', 'Used', 'Expired', 'Discarded']) {
      expect(unitStatusSchema.safeParse({ status: s }).success).toBe(true);
    }
    expect(unitStatusSchema.safeParse({ status: 'x' }).success).toBe(false);
    expect(unitStatusSchema.safeParse({}).success).toBe(false);
  });

  it('testResultSchema accepts valid test statuses', () => {
    for (const s of ['Pending', 'Passed', 'Failed']) {
      expect(testResultSchema.safeParse({ testStatus: s }).success).toBe(true);
    }
    expect(testResultSchema.safeParse({ testStatus: 'x' }).success).toBe(false);
    expect(testResultSchema.safeParse({}).success).toBe(false);
  });
});
