import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import mongoSanitize from 'express-mongo-sanitize';
import { config } from './config/env.js';
import { getRedis } from './config/redis.js';
import { globalLimiter } from './middleware/rateLimit.js';
import { allQueueStats } from './lib/queue.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import adminsRoutes from './routes/admins.routes.js';
import otpRoutes from './routes/otp.routes.js';
import donorRoutes from './routes/donors.routes.js';
import hospitalRoutes from './routes/hospitals.routes.js';
import requestRoutes from './routes/requests.routes.js';
import donationRoutes from './routes/donations.routes.js';
import messageRoutes from './routes/messages.routes.js';
import unitsRoutes from './routes/units.routes.js';
import availabilityRoutes from './routes/availability.routes.js';
import statsRoutes from './routes/stats.routes.js';
import bloodbanksRoutes from './routes/bloodbanks.routes.js';
import chatRoutes from './routes/chat.routes.js';
import notificationRoutes from './routes/notifications.routes.js';

const app = express();

// --- Trust proxy (numeric hop) ---
// Behind an AWS ALB req.ip is the LB IP unless trust proxy is set. express-rate-limit
// v7 requires a numeric hop (TRUST_PROXY=1), not `true`.
app.set('trust proxy', config.trustProxy);

// --- Security & parsing ---
app.use(helmet());
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / curl (no Origin header) and whitelisted frontends.
      if (!origin) return cb(null, true);
      // Dev: any localhost port (Vite auto-shifts 5173 -> 5174 when busy).
      if (!config.isProd && /^https?:\/\/localhost(:\d+)?$/.test(origin)) return cb(null, true);
      // Capacitor WebView origins — Android uses http://localhost because of
      // server.androidScheme:"http"; iOS uses capacitor://localhost. These
      // must be allowed in production too, not just in dev.
      if (/^(https?|capacitor):\/\/localhost(:\d+)?$/.test(origin)) return cb(null, true);
      if (config.corsOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
  })
);
app.use(express.json({ limit: config.bodyLimit }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(mongoSanitize());

// --- Request id + structured-ish logging ---
// Echo inbound x-request-id or generate one; expose it on the response so clients
// and logs can correlate a request end-to-end (CloudWatch friendly).
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomBytes(12).toString('hex');
  res.setHeader('x-request-id', req.id);
  next();
});

const morganFormat = config.isProd
  ? 'combined reqid=:req[x-request-id]'
  : 'dev';
app.use(morgan(morganFormat));

// --- Health check (Readiness) — before rate limiter ---
// Returns 503 when MongoDB is not ready so an ALB target group drains the task.
// Fast: no heavy queries, only readyState + cached Redis client probe.
app.get('/healthz', async (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  let redisOk = false;
  try {
    const redis = await getRedis();
    redisOk = Boolean(redis);
  } catch {
    redisOk = false;
  }
  const queues = allQueueStats();
  const ok = dbReady;
  res.status(ok ? 200 : 503).json({
    ok,
    env: config.env,
    time: new Date().toISOString(),
    db: dbReady,
    redis: redisOk,
    queues,
  });
});

// --- Global rate limit ---
app.use(globalLimiter);

// --- API routers ---
app.use('/api/auth', authRoutes);
app.use('/api/admins', adminsRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/units', unitsRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/blood-banks', bloodbanksRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);

// --- 404 + error handler (must be last) ---
app.use(notFound);
app.use(errorHandler);

export default app;
