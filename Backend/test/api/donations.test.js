import { describe, it, expect, beforeEach } from 'vitest';
import { request, insertOtp, loginStaff } from '../helpers.js';
import Donation from '../../src/models/Donation.js';

describe('POST /api/donations (legacy mobile+OTP path)', () => {
  beforeEach(async () => {
    await insertOtp({ target: '9000000040', code: '555555', purpose: 'donation' });
  });

  it('creates a donation and returns 201', async () => {
    const res = await request().post('/api/donations').send({
      donorName: 'QA Donor',
      bloodGroup: 'O+',
      mobile: '9000000040',
      districtId: 'chennai',
      district: 'Chennai',
      availableDate: '2026-12-10',
      code: '555555',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Donation submitted');
    expect(res.body.donation.donationId).toMatch(/^DON-/);
  });

  it('rejects wrong OTP with 400', async () => {
    await insertOtp({ target: '9000000041', code: '666666', purpose: 'donation' });
    const res = await request().post('/api/donations').send({
      donorName: 'QA Donor', bloodGroup: 'O+', mobile: '9000000041', districtId: 'chennai',
      availableDate: '2026-12-10', code: '000000',
    });
    expect(res.status).toBe(400);
  });

  it('rejects validation failures with 400', async () => {
    expect((await request().post('/api/donations').send({})).status).toBe(400);
    expect((await request().post('/api/donations').send({ donorName: 'X', bloodGroup: 'O+', mobile: '123', districtId: 'chennai', availableDate: '2026-12-10', code: '555555' })).status).toBe(400);
  });
});

describe('GET /api/donations (auth required)', () => {
  let token;
  beforeEach(async () => {
    token = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
  });

  it('lists donations with pagination', async () => {
    const res = await request().get('/api/donations?page=1&limit=5').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });
});

describe('PATCH /api/donations/:id/status (DistrictAdmin/SuperAdmin)', () => {
  let token, donationId;
  beforeEach(async () => {
    token = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
    const doc = await Donation.create({
      donationId: `DON-QA-${Date.now()}`,
      donorName: 'QA Donor',
      bloodGroup: 'O+',
      mobile: '9000000042',
      districtId: 'chennai',
      availableDate: new Date('2026-12-10'),
      status: 'pending',
    });
    donationId = doc.donationId;
  });

  it('approves a pending donation', async () => {
    const res = await request().patch(`/api/donations/${donationId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'approved' });
    expect(res.status).toBe(200);
    expect(res.body.donation.status).toBe('approved');
  });

  it('completes an approved donation', async () => {
    await request().patch(`/api/donations/${donationId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'approved' });
    const res = await request().patch(`/api/donations/${donationId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.donation.status).toBe('completed');
  });

  it('rejects invalid transition (pending -> completed)', async () => {
    const doc = await Donation.create({ donationId: `DON-QA2-${Date.now()}`, donorName: 'QA Donor', bloodGroup: 'O+', mobile: '9000000043', districtId: 'chennai', availableDate: new Date('2026-12-10'), status: 'pending' });
    const res = await request().patch(`/api/donations/${doc.donationId}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown donation', async () => {
    const res = await request().patch('/api/donations/DON-NOPE/status').set('Authorization', `Bearer ${token}`).send({ status: 'approved' });
    expect(res.status).toBe(404);
  });
});
