import { describe, it, expect } from 'vitest';
import { donorCreateSchema } from '../../../src/schemas/donor.schema.js';

describe('schemas/donor', () => {
  const base = {
    fullName: 'Ravi Kumar',
    dob: '2000-01-01',
    age: 25,
    gender: 'Male',
    bloodGroup: 'O+',
    mobile: '9000000000',
    email: 'ravi@example.com',
    password: 'Str0ng!Pass',
    district: 'Chennai',
    districtId: 'chennai',
    city: 'Chennai',
    pincode: '600001',
    address: '123 Main Street, Chennai, Tamil Nadu',
  };

  it('donorCreateSchema accepts valid donor', () => {
    expect(donorCreateSchema.safeParse(base).success).toBe(true);
  });

  it('rejects short fullName', () => {
    expect(donorCreateSchema.safeParse({ ...base, fullName: 'Al' }).success).toBe(false);
  });

  it('rejects invalid mobile', () => {
    expect(donorCreateSchema.safeParse({ ...base, mobile: '123' }).success).toBe(false);
    expect(donorCreateSchema.safeParse({ ...base, mobile: '5000000000' }).success).toBe(false);
  });

  it('rejects invalid email', () => {
    expect(donorCreateSchema.safeParse({ ...base, email: 'not-email' }).success).toBe(false);
  });

  it('rejects weak password', () => {
    expect(donorCreateSchema.safeParse({ ...base, password: 'weak' }).success).toBe(false);
  });

  it('rejects missing district', () => {
    expect(donorCreateSchema.safeParse({ ...base, district: '' }).success).toBe(false);
  });

  it('accepts optional fields omitted', () => {
    const { age, gender, districtId, city, pincode, address, lat, lng, ...rest } = base;
    expect(donorCreateSchema.safeParse(rest).success).toBe(true);
  });

  it('bloodGroup must be a valid group', () => {
    expect(donorCreateSchema.safeParse({ ...base, bloodGroup: 'X+' }).success).toBe(false);
  });
});
