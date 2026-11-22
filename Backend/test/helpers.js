// Backend/test/helpers.js — Shared helpers for Supertest API tests.
import { expect } from 'vitest';
import { hashValue } from '../src/utils/otp.js';
import Otp from '../src/models/Otp.js';
import Donor from '../src/models/Donor.js';
import Hospital from '../src/models/Hospital.js';
import User from '../src/models/User.js';
import supertestRequest from 'supertest';
import app from '../src/app.js';

export { app };

export function request() {
  return supertestRequest(app);
}

/** Insert a known OTP doc so OTP-gated endpoints can be tested deterministically. */
export async function insertOtp({ target = '9000000000', code = '123456', purpose = 'request', ttlMinutes = 5 } = {}) {
  await Otp.create({
    purpose,
    targetHash: hashValue(target),
    codeHash: hashValue(code),
    attempts: 0,
    consumed: false,
    expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000),
  });
  return { target, code, purpose };
}

/** Donor register OTP target (matches donors.controller donorRegisterTarget). */
export function donorRegisterTarget(email) {
  return `donor-register-email:${String(email || '').trim().toLowerCase()}`;
}

/** Staff reset OTP target (matches auth.controller staffResetTarget). */
export function staffResetTarget(staffId) {
  return `staff:${String(staffId || '').trim().toUpperCase()}`;
}

export async function makeDonor(overrides = {}) {
  const { hashPassword } = await import('../src/utils/passwords.js');
  const doc = {
    donorId: `DON-QA-${Date.now()}`,
    fullName: 'QA Donor',
    email: `qa${Date.now()}@test.local`,
    mobile: `9${String(Date.now()).slice(-9)}`,
    passwordHash: await hashPassword('Str0ng!Pass'),
    bloodGroup: 'O+',
    district: 'Chennai',
    districtId: 'chennai',
    city: 'Chennai',
    address: '1 QA Street, Chennai',
    status: 'Registered',
    ...overrides,
  };
  return Donor.create(doc);
}

export async function makeHospital(overrides = {}) {
  const { hashPassword } = await import('../src/utils/passwords.js');
  const { password: _pw, ...rest } = overrides;
  const doc = {
    hospitalName: 'QA Hospital',
    registrationNumber: `QAREG-${Date.now()}`,
    hospitalId: `HOSP-QA-${Date.now()}`,
    hospitalType: 'Private',
    email: `qa${Date.now()}@test.local`,
    phone: '9000000000',
    district: 'Chennai',
    districtId: 'chennai',
    address: '1 QA Street, Chennai',
    pincode: '600001',
    passwordHash: await hashPassword(_pw || 'Demo@1234'),
    active: true,
    ...rest,
  };
  return Hospital.create(doc);
}

export async function makeUser(overrides = {}) {
  const { hashPin } = await import('../src/utils/passwords.js');
  const { pin: _pin, ...rest } = overrides;
  const doc = {
    staffId: `STAFF-QA-${Date.now()}`,
    name: 'QA Staff',
    role: 'DistrictAdmin',
    pinHash: await hashPin(_pin || 'Qa@1234'),
    districtId: 'chennai',
    active: true,
    ...rest,
  };
  // Idempotent by staffId so re-seeding the same admin never collides.
  await User.updateOne(
    { staffId: doc.staffId },
    { $set: doc },
    { upsert: true },
  );
  return User.findOne({ staffId: doc.staffId });
}

/** Login a staff admin via /api/auth/login -> returns { accessToken, user }. */
export async function loginStaff(staffId = 'DIST-QA', pin = 'Qa@1234') {
  const res = await request().post('/api/auth/login').send({ staffId, pin });
  expect(res.status).toBe(200);
  return res.body;
}

/** Login a donor via /api/donors/login -> returns { accessToken, user }. */
export async function loginDonor(email, password) {
  const res = await request().post('/api/donors/login').send({ email, password });
  expect(res.status).toBe(200);
  return res.body;
}

/** Login a hospital via /api/hospitals/login -> returns { accessToken, user }. */
export async function loginHospital(email, password) {
  const res = await request().post('/api/hospitals/login').send({ email, password });
  expect(res.status).toBe(200);
  return res.body;
}

export function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}
