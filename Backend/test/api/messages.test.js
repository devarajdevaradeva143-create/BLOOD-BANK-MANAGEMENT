import { describe, it, expect, beforeEach } from 'vitest';
import { request, loginStaff, makeUser } from '../helpers.js';
import Message from '../../src/models/Message.js';

async function distToken() {
  return (await loginStaff('DIST-QA', 'Qa@1234')).accessToken;
}

async function superToken() {
  await makeUser({ staffId: 'SUPER-QA', role: 'SuperAdmin', districtId: '', pin: 'Admin@123' });
  return (await loginStaff('SUPER-QA', 'Admin@123')).accessToken;
}

describe('POST /api/messages (DistrictAdmin only)', () => {
  beforeEach(distToken);

  it('sends a message and returns 201', async () => {
    const res = await request().post('/api/messages').set('Authorization', `Bearer ${await distToken()}`).send({ subject: 'Stock low', body: 'Need O+ units urgently.' });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Message sent');
    expect(res.body.data.messageId).toMatch(/^MSG-/);
    expect(res.body.data.status).toBe('unread');
  });

  it('rejects missing subject/body with 400', async () => {
    const t = await distToken();
    expect((await request().post('/api/messages').set('Authorization', `Bearer ${t}`).send({})).status).toBe(400);
    expect((await request().post('/api/messages').set('Authorization', `Bearer ${t}`).send({ subject: 'ab', body: 'x' })).status).toBe(400);
  });

  it('returns 403 for SuperAdmin (handler is DistrictAdmin only)', async () => {
    const t = await superToken();
    const res = await request().post('/api/messages').set('Authorization', `Bearer ${t}`).send({ subject: 'x', body: 'y' });
    expect(res.status).toBe(403);
  });
});

describe('GET /api/messages', () => {
  beforeEach(async () => {
    await distToken();
    await superToken();
  });

  it('DistrictAdmin lists own messages', async () => {
    const t = await distToken();
    await request().post('/api/messages').set('Authorization', `Bearer ${t}`).send({ subject: 's1', body: 'b1' });
    const res = await request().get('/api/messages').set('Authorization', `Bearer ${t}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('SuperAdmin lists all messages', async () => {
    const t = await superToken();
    const res = await request().get('/api/messages').set('Authorization', `Bearer ${t}`);
    expect(res.status).toBe(200);
  });
});

describe('PATCH /api/messages/:id/read and POST /api/messages/:id/reply (SuperAdmin)', () => {
  let messageId;
  beforeEach(async () => {
    await superToken();
    const t = await distToken();
    const r = await request().post('/api/messages').set('Authorization', `Bearer ${t}`).send({ subject: 'QA test message', body: 'body text here' });
    messageId = r.body.data.messageId;
  });

  it('marks a message read', async () => {
    const t = await superToken();
    const res = await request().patch(`/api/messages/${messageId}/read`).set('Authorization', `Bearer ${t}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('read');
  });

  it('replies to a message', async () => {
    const t = await superToken();
    await request().patch(`/api/messages/${messageId}/read`).set('Authorization', `Bearer ${t}`);
    const res = await request().post(`/api/messages/${messageId}/reply`).set('Authorization', `Bearer ${t}`).send({ reply: 'Noted.' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('replied');
    expect(res.body.data.reply).toBe('Noted.');
  });

  it('returns 404 for unknown message', async () => {
    const t = await superToken();
    const res = await request().patch('/api/messages/MSG-NOPE/read').set('Authorization', `Bearer ${t}`);
    expect(res.status).toBe(404);
  });
});
