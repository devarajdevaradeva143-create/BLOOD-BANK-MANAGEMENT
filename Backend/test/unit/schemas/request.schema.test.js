import { describe, it, expect } from 'vitest';
import { requestCreateSchema, requestStatusSchema, bulkRequestSchema } from '../../../src/schemas/request.schema.js';

describe('schemas/request', () => {
  const base = {
    patientName: 'Raju',
    patientAge: 30,
    gender: 'Male',
    bloodGroup: 'O+',
    units: 2,
    requiredDate: '2026-12-01',
    reason: 'Surgery blood needed',
    districtId: 'chennai',
    hospitalName: 'City Hospital',
    hospitalAddress: '123 Main Street',
    contact: '9000000000',
    requestType: 'emergency',
    code: '123456',
  };

  it('requestCreateSchema accepts valid single request (+code)', () => {
    expect(requestCreateSchema.safeParse(base).success).toBe(true);
  });

  it('rejects short patientName / reason', () => {
    expect(requestCreateSchema.safeParse({ ...base, patientName: 'Al' }).success).toBe(false);
    expect(requestCreateSchema.safeParse({ ...base, reason: 'ab' }).success).toBe(false);
  });

  it('rejects units out of range', () => {
    expect(requestCreateSchema.safeParse({ ...base, units: 0 }).success).toBe(false);
    expect(requestCreateSchema.safeParse({ ...base, units: 51 }).success).toBe(false);
  });

  it('rejects invalid contact', () => {
    expect(requestCreateSchema.safeParse({ ...base, contact: '123' }).success).toBe(false);
  });

  it('requestStatusSchema accepts valid statuses', () => {
    for (const s of ['submitted', 'approved', 'fulfilled', 'cancelled']) {
      expect(requestStatusSchema.safeParse({ status: s }).success).toBe(true);
    }
    expect(requestStatusSchema.safeParse({ status: 'rejected' }).success).toBe(false);
    expect(requestStatusSchema.safeParse({}).success).toBe(false);
  });

  it('bulkRequestSchema accepts valid bulk envelope', () => {
    const good = bulkRequestSchema.safeParse({
      ...base,
      requestType: 'routine',
      doctor: { name: 'Dr Smith', id: 'D1', department: 'Cardiology', contact: '9000000001' },
      patients: [
        { name: 'P1', age: 10, gender: 'Female', bloodGroup: 'A+', component: 'prbc', units: 1, ward: 'W1', diagnosis: 'dengue' },
      ],
    });
    expect(good.success).toBe(true);
  });

  it('bulkRequestSchema rejects empty patients and invalid doctor contact', () => {
    expect(bulkRequestSchema.safeParse({ ...base, patients: [] }).success).toBe(false);
    expect(
      bulkRequestSchema.safeParse({
        ...base,
        doctor: { name: 'D', id: '1', department: 'X', contact: '123' },
        patients: [{ name: 'P', age: 5, gender: 'Male', bloodGroup: 'O+', component: 'prbc', units: 1, ward: 'W', diagnosis: 'd' }],
      }).success
    ).toBe(false);
  });
});
