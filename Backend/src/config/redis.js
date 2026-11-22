// Optional Redis client. Local dev needs no Redis — every caller falls back
// to in-memory behaviour when REDIS_URL is empty or Redis is unreachable.
import Redis from 'ioredis';
import { config } from './env.js';

let client = null;
let disabled = false;
let warned = false;

function warnOnce(message) {
  if (warned) return;
  warned = true;
  console.warn(`[redis] ${message} — using in-memory fallback`);
}

/**
 * Returns a ready Redis client, or null (caller must fall back to memory).
 * Never throws: a Redis outage must not take down the API.
 */
export async function getRedis() {
  if (disabled || !config.redis.url) return null;

  if (!client) {
    try {
      client = new Redis(config.redis.url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2000,
        retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
      });
      client.on('error', (err) => warnOnce(err?.message || 'connection error'));
    } catch (err) {
      disabled = true;
      warnOnce(err?.message || 'client init failed');
      return null;
    }
  }

  try {
    if (client.status === 'wait') await client.connect();
    if (client.status === 'connecting') return null; // retry on next request
    if (client.status !== 'ready') return null;
    return client;
  } catch (err) {
    warnOnce(err?.message || 'connect failed');
    return null;
  }
}

export function isRedisConfigured() {
  return Boolean(config.redis.url) && !disabled;
}

/**
 * Quit the Redis client and reset state so graceful shutdown can close it.
 * Never throws.
 */
export async function closeRedis() {
  if (!client) return;
  try {
    if (client.status !== 'end' && client.status !== 'closing') {
      await client.quit();
    }
  } catch {
    // best effort
  }
  try {
    client.disconnect();
  } catch {
    // best effort
  }
  client = null;
}

export default getRedis;
