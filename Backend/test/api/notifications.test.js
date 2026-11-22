import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff } from '../helpers.js';
import Notification from '../../src/models/Notification.js';

async function allTokens() {
  const d = (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
  const s = (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
  return { d, s };
}

describe('GET /api/notifications (all roles)', () => {
  beforeEach(async () => {
    await Notification.deleteMany({});
    const ts = Date.now();
    await Notification.create({ notificationId: `NOTF-QA-${ts}-1`, audience: 'district', districtId: 'chennai', type: 'request', title: 'New blood request', read: false });
    await Notification.create({ notificationId: `NOTF-QA-${ts}-2`, audience: 'district', districtId: 'chennai', type: 'donation', title: 'New donation', read: true });
  });

  it('lists notifications for DistrictAdmin (own district)', async () => {
    const { d } = await allTokens();
    const res = await request().get('/api/notifications').set('Authorization', `Bearer ${d}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('unread-count returns count', async () => {
    const { d } = await allTokens();
    const res = await request().get('/api/notifications/unread-count').set('Authorization', `Bearer ${d}`);
    expect(res.status).toBe(200);
    expect(res.body.unread).toBe(1);
  });

  it('returns 401 without token', async () => {
    expect((await request().get('/api/notifications')).status).toBe(401);
  });
});

describe('PATCH /api/notifications/:id/read and read-all and delete', () => {
  let notifId;
  beforeEach(async () => {
    await allTokens();
    const doc = await Notification.create({ notificationId: `NOTF-QA-${Date.now()}`, audience: 'district', districtId: 'chennai', type: 'system', title: 'Read me', read: false });
    notifId = doc.notificationId;
  });

  it('marks one notification read', async () => {
    const { d } = await allTokens();
    const res = await request().patch(`/api/notifications/${notifId}/read`).set('Authorization', `Bearer ${d}`);
    expect(res.status).toBe(200);
    expect(res.body.data.read).toBe(true);
  });

  it('marks all read', async () => {
    const { d } = await allTokens();
    const res = await request().patch('/api/notifications/read-all').set('Authorization', `Bearer ${d}`);
    expect(res.status).toBe(200);
  });

  it('deletes a notification', async () => {
    const { d } = await allTokens();
    const res = await request().delete(`/api/notifications/${notifId}`).set('Authorization', `Bearer ${d}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Notification deleted');
  });

  it('returns 404 for unknown notification', async () => {
    const { d } = await allTokens();
    expect((await request().delete('/api/notifications/NOTF-NOPE').set('Authorization', `Bearer ${d}`)).status).toBe(404);
  });
});
