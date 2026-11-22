import { describe, it, expect } from 'vitest';
import { messageCreateSchema, messageReplySchema } from '../../../src/schemas/message.schema.js';

describe('schemas/message', () => {
  it('messageCreateSchema accepts valid subject+body', () => {
    expect(messageCreateSchema.safeParse({ subject: 'Blood stock low', body: 'Please restock O+ units.' }).success).toBe(true);
  });

  it('rejects short subject / empty body / overlong', () => {
    expect(messageCreateSchema.safeParse({ subject: 'ab', body: 'x' }).success).toBe(false);
    expect(messageCreateSchema.safeParse({ subject: 'x', body: '' }).success).toBe(false);
    const long = 'a'.repeat(121);
    expect(messageCreateSchema.safeParse({ subject: long, body: 'x' }).success).toBe(false);
    const longBody = 'b'.repeat(2001);
    expect(messageCreateSchema.safeParse({ subject: 'x', body: longBody }).success).toBe(false);
  });

  it('messageReplySchema requires non-empty reply', () => {
    expect(messageReplySchema.safeParse({ reply: 'Understood.' }).success).toBe(true);
    expect(messageReplySchema.safeParse({ reply: '' }).success).toBe(false);
    expect(messageReplySchema.safeParse({}).success).toBe(false);
    const long = 'c'.repeat(2001);
    expect(messageReplySchema.safeParse({ reply: long }).success).toBe(false);
  });
});
