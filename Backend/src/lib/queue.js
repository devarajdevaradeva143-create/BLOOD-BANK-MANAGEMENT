// Bounded-concurrency queue. A burst of 1 lakh logins or 50k blood requests
// is smoothed into a steady stream instead of exhausting CPU / DB pools.
// No Redis required — each API instance has its own small queue; running
// more instances increases total throughput linearly.
export class QueueBusyError extends Error {
  constructor(name) {
    super(`${name} is busy, please retry shortly`);
    this.name = 'QueueBusyError';
    this.status = 503;
    this.retryAfter = 5;
  }
}

// Optional registry so /healthz / stats can report per-queue depths.
export const queueRegistry = new Map();

export function createQueue({ name, concurrency, maxWaitMs }) {
  const waiting = [];
  let active = 0;

  function pump() {
    while (active < concurrency && waiting.length > 0) {
      const item = waiting.shift();
      if (Date.now() - item.enqueuedAt > maxWaitMs) {
        item.reject(new QueueBusyError(name));
        continue;
      }
      active += 1;
      Promise.resolve()
        .then(item.task)
        .then(item.resolve, item.reject)
        .finally(() => {
          active -= 1;
          pump();
        });
    }
  }

  const q = {
    enqueue(task) {
      return new Promise((resolve, reject) => {
        waiting.push({ task, resolve, reject, enqueuedAt: Date.now() });
        pump();
      });
    },
    stats() {
      return { name, active, waiting: waiting.length, concurrency };
    },
  };

  queueRegistry.set(name, q);
  return q;
}

/**
 * Report stats for every registered queue, keyed by queue name.
 * Used by /healthz to surface queue depth at a glance.
 */
export function allQueueStats() {
  const out = {};
  for (const [name, q] of queueRegistry) {
    out[name] = q.stats();
  }
  return out;
}

export default createQueue;
