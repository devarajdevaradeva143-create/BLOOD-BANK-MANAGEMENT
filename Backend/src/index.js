// --- Boot (local / Render persistent server): connect DB, then listen ---
// Vercel serverless uses Backend/api/index.js instead (no listen).
import app from './app.js';
import { config } from './config/env.js';
import connectDB from './config/db.js';
import { closeRedis } from './config/redis.js';
import mongoose from 'mongoose';

let server = null;
let shuttingDown = false;

/**
 * Graceful shutdown for ECS rolling deploys (SIGTERM) and local Ctrl+C.
 * server.close() -> closeRedis() -> mongoose.disconnect() -> process.exit(0),
 * guarded by SHUTDOWN_TIMEOUT_MS (default 30000, matches ECS StopTimeout).
 */
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[shutdown] ${signal} received, draining connections...`);

  const hardStop = setTimeout(() => {
    console.error('[shutdown] timeout reached, forcing exit');
    process.exit(1);
  }, config.shutdownTimeoutMs);

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      console.log('[shutdown] HTTP server closed (no new connections, in-flight drained)');
    }
    await closeRedis();
    console.log('[shutdown] Redis client closed');
    await mongoose.disconnect();
    console.log('[shutdown] MongoDB disconnected');
    clearTimeout(hardStop);
    console.log('[shutdown] drained, exiting 0');
    process.exit(0);
  } catch (err) {
    console.error('[shutdown] error during shutdown:', err?.message || err);
    clearTimeout(hardStop);
    process.exit(1);
  }
}

const dbExtra = process.env.NODE_ENV === 'test' ? { dbName: 'bloodbank_qa_test' } : {};

connectDB(undefined, dbExtra)
  .then(() => {
    // Suga / Render / Docker / ECS: must bind 0.0.0.0, not localhost, else healthcheck fails
    server = app.listen(config.port, '0.0.0.0', () =>
      console.log(`blood-bank-api listening on :${config.port} [${config.env}]`),
    );
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB, exiting:', err?.message || err);
    process.exit(1);
  });

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err?.message || err);
  shutdown('uncaughtException');
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err?.message || err);
  if (config.isProd) {
    shutdown('unhandledRejection');
  } else {
    process.exit(1);
  }
});

export { app, server };
export default app;
