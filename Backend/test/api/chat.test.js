import { describe, it, expect } from 'vitest';
import { request } from '../helpers.js';

describe('POST /api/chat (public, rate-limited)', () => {
  it('returns a fallback reply (no Gemini key in test env)', async () => {
    const res = await request().post('/api/chat').send({
      messages: [{ role: 'user', content: 'Am I eligible to donate?' }],
      lang: 'en',
      page: 'donor',
    });
    expect(res.status).toBe(200);
    expect(res.body.reply).toBeDefined();
    expect(res.body.model).toBeDefined();
    expect(['faq-fallback', 'gemini-flash-lite-latest', 'gemini-flash-latest']).toContain(res.body.model);
  });

  it('returns 400 when last message is not from user', async () => {
    const res = await request().post('/api/chat').send({ messages: [{ role: 'assistant', content: 'hi' }] });
    expect(res.status).toBe(400);
  });

  it('rejects empty messages with 400', async () => {
    const res = await request().post('/api/chat').send({ messages: [] });
    expect(res.status).toBe(400);
  });

  it('supports Tamil language', async () => {
    const res = await request().post('/api/chat').send({ messages: [{ role: 'user', content: 'எ' }], lang: 'ta', page: 'donor' });
    expect(res.status).toBe(200);
  });
});
