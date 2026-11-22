// Tiny cache facade: Redis when REDIS_URL is set, otherwise in-memory.
// Read-heavy endpoints (stats, donor map) use this to avoid repeating
// aggregations for thousands of concurrent clients.
import { config } from '../config/env.js';
import { getRedis } from '../config/redis.js';

const memory = new Map();

function memoryGet(key) {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

function memorySet(key, value, ttlSeconds) {
  if (memory.size >= config.cache.maxKeys) {
    // Drop the oldest entry — bounded memory even without Redis.
    const oldest = memory.keys().next().value;
    if (oldest) memory.delete(oldest);
  }
  memory.set(key, {
    value,
    expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
  });
}

export async function cacheGet(key) {
  const redis = await getRedis();
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (raw) return JSON.parse(raw);
    } catch {
      // fall through to memory
    }
  }
  return memoryGet(key);
}

export async function cacheSet(key, value, ttlSeconds = config.cache.ttlSeconds) {
  memorySet(key, value, ttlSeconds);
  const redis = await getRedis();
  if (redis) {
    try {
      await redis.set(key, JSON.stringify(value), 'EX', Math.max(1, ttlSeconds));
    } catch {
      // memory copy is already written
    }
  }
}

export async function cacheGetOrSet(key, ttlSeconds, loader) {
  const hit = await cacheGet(key);
  if (hit !== null && hit !== undefined) return hit;
  const value = await loader();
  await cacheSet(key, value, ttlSeconds);
  return value;
}

export async function cacheDelete(prefix) {
  for (const key of memory.keys()) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
  const redis = await getRedis();
  if (redis) {
    try {
      const keys = await redis.keys(`${prefix}*`);
      if (keys.length) await redis.del(...keys);
    } catch {
      // best effort
    }
  }
}

export default { cacheGet, cacheSet, cacheGetOrSet, cacheDelete };
