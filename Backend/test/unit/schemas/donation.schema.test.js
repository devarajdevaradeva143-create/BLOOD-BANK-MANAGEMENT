import { describe, it, expect } from 'vitest';
import { donationCreateSchema, donationCreateWithOtpSchema, donationStatusSchema } from '../../../src/schemas/donation.schema.js';

describe('schemas/donation', () => {
  const base = {
    donorName: 'Ravi Kumar',
    bloodGroup: 'O+',
    mobile: '9000000000',
    districtId: 'chennai',
    district: 'Chennai',
    availableDate: '2026-12-01',
    city: 'Chennai',
    pincode: '600001',
    address: '123 Main Street',
    preferredTime: '10:00',
  };

  it('donationCreateSchema accepts valid donation', () => {
    expect(donationCreateSchema.safeParse(base).success).toBe(true);
  });

  it('donationCreateWithOtpSchema requires 6-digit code', () => {
    expect(donationCreateWithOtpSchema.safeParse({ ...base, code: '123456' }).success).toBe(true);
    expect(donationCreateWithOtpSchema.safeParse(base).success).toBe(false);
    expect(donationCreateWithOtpSchema.safeParse({ ...base, code: '123' }).success).toBe(false);
  });

  it('rejects invalid mobile and bloodGroup', () => {
    expect(donationCreateSchema.safeParse({ ...base, mobile: '123' }).success).toBe(false);
    expect(donationCreateSchema.safeParse({ ...base, bloodGroup: 'X+' }).success).toBe(false);
    expect(donationCreateSchema.safeParse({}).success).toBe(false);
  });

  it('donationStatusSchema accepts valid statuses', () => {
    for (const s of ['pending', 'approved', 'completed', 'cancelled']) {
      expect(donationStatusSchema.safeParse({ status: s }).success).toBe(true);
    }
    expect(donationStatusSchema.safeParse({ status: 'x' }).success).toBe(false);
    expect(donationStatusSchema.safeParse({}).success).toBe(false);
  });
});
