import rateLimit, { MemoryStore } from 'express-rate-limit';
import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { getRedis } from '../config/redis.js';

// Shared counter when Redis is configured, per-process MemoryStore otherwise.
// This keeps local dev dependency-free while allowing horizontal scaling.
class HybridStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.memory = new MemoryStore();
    this.localKeys = false;
  }

  init(options) {
    this.options = options;
    this.memory.init(options);
  }

  async increment(key) {
    const redis = await getRedis();
    if (!redis) return this.memory.increment(key);

    const redisKey = `rl:${this.prefix}:${key}`;
    try {
      const totalHits = await redis.incr(redisKey);
      if (totalHits === 1) await redis.pexpire(redisKey, this.options.windowMs);
      const ttl = await redis.pttl(redisKey);
      return {
        totalHits,
        resetTime: new Date(Date.now() + (ttl > 0 ? ttl : this.options.windowMs)),
      };
    } catch {
      return this.memory.increment(key);
    }
  }

  async decrement(key) {
    const redis = await getRedis();
    if (!redis) return this.memory.decrement(key);
    try {
      await redis.decr(`rl:${this.prefix}:${key}`);
    } catch {
      // best effort
    }
  }

  async resetKey(key) {
    const redis = await getRedis();
    if (!redis) return this.memory.resetKey(key);
    try {
      await redis.del(`rl:${this.prefix}:${key}`);
    } catch {
      // best effort
    }
  }

  async resetAll() {
    const redis = await getRedis();
    if (!redis) return this.memory.resetAll();
    try {
      const keys = await redis.keys(`rl:${this.prefix}:*`);
      if (keys.length) await redis.del(...keys);
    } catch {
      // best effort
    }
  }

  shutdown() {
    this.memory.shutdown();
  }
}

// Mobile users behind carrier NAT share one public IP. Keys combine IP with
// the account/email when available so genuine users are not blocked together.
// The composite is SHA-256 hashed to bound Redis key size (fixed 64 chars).
function hashKey(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}

function identityKey(req) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const user = req.user?.id;
  let account = '';
  if (user) account = `u:${user}`;
  else {
    const email = req.body?.email || req.body?.staffId || req.body?.contact;
    if (email) account = `a:${String(email).trim().toLowerCase()}`;
  }
  const composite = account ? `${ip}|${account}` : ip;
  return hashKey(composite);
}

function makeLimiter({ name, windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    store: new HybridStore(name),
    keyGenerator: identityKey,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });
}

export const globalLimiter = makeLimiter({
  name: 'global',
  windowMs: 15 * 60 * 1000,
  max: config.limits.globalMax,
  message: 'Too many requests, please try again later',
});

export const authLimiter = makeLimiter({
  name: 'auth',
  windowMs: 60 * 1000,
  max: config.limits.authMax,
  message: 'Too many auth attempts, try again in a minute',
});

export const otpLimiter = makeLimiter({
  name: 'otp',
  windowMs: 10 * 60 * 1000,
  max: config.limits.otpMax,
  message: 'Too many OTP requests, try again later',
});

export const chatLimiter = makeLimiter({
  name: 'chat',
  windowMs: 15 * 60 * 1000,
  max: config.limits.chatMax,
  message: 'Too many chat requests, try again later',
});

// Lenient burst tiers (smoothed by queues, not globally 429'd).
// Keys are IP+account (hashed) so carrier-NAT users sharing one public IP are
// not blocked together; a single account/IP still gets its own bucket.
export const loginLimiter = makeLimiter({
  name: 'login',
  windowMs: 60 * 1000,
  max: config.limits.loginMax,
  message: 'Too many login attempts, try again in a minute',
});

export const requestCreateLimiter = makeLimiter({
  name: 'request-create',
  windowMs: 60 * 1000,
  max: config.limits.requestMax,
  message: 'Too many blood requests, try again in a minute',
});

export default globalLimiter;
