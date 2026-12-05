// Backend/test/setup.js — Vitest setup file (runs once per fork).
// Connects mongoose to a disposable test database (never prod data) and
// exposes helpers for tests. Rate limits are lenient here; a dedicated
// test lowers them to exercise 429 behaviour.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { beforeAll, afterAll } from 'vitest';

// Load prod .env first (provides MONGO_URI etc.), then test overrides.
// dotenv never overrides already-set vars, so test toggles below win.
dotenv.config();
dotenv.config({ path: '.env.test' });

// dotenv never overwrites vars already set by .env, so the empty GEMINI/NVIDIA
// keys in .env.test are silently ignored. Force them off explicitly — tests
// must use the local FAQ fallback and never call live provider APIs (the chat
// test asserts model === 'faq-fallback').
process.env.GEMINI_API_KEY = '';
process.env.NVIDIA_API_KEY = '';

// --- Test-mode toggles (set before src/config/env.js is imported by tests) ---
process.env.NODE_ENV = 'test';
process.env.PORT = process.env.PORT || '5001';
process.env.TRUST_PROXY = process.env.TRUST_PROXY || '0';
process.env.REDIS_URL = process.env.REDIS_URL || '';

const TEST_TOGGLES = {
  RATE_LIMIT_GLOBAL_MAX: '10000',
  RATE_LIMIT_AUTH_MAX: '10000',
  RATE_LIMIT_OTP_MAX: '10000',
  RATE_LIMIT_CHAT_MAX: '10000',
  RATE_LIMIT_LOGIN_MAX: '10000',
  RATE_LIMIT_REQUEST_MAX: '10000',
  AUTH_QUEUE_MAX_WAIT_MS: '5000',
  REQUEST_QUEUE_MAX_WAIT_MS: '5000',
  OTP_PROVIDER: 'log',
  OTP_COOLDOWN_SECONDS: '1',
  OTP_TTL_MINUTES: '5',
};
for (const [k, v] of Object.entries(TEST_TOGGLES)) {
  if (process.env[k] === undefined) process.env[k] = v;
}

function toTestDb(uri) {
  if (!uri) return uri;
  // Insert a disposable database name before the query string/end so tests
  // never touch production collections on the same cluster.
  return uri.replace(/(\?|$)/, '/bloodbank_qa_test$1');
}

const testUri = process.env.TEST_MONGO_URI || toTestDb(process.env.MONGO_URI);
process.env.MONGO_URI = testUri;

export const TEST_URI = testUri;

const models = {};

async function loadModels() {
  models.User = (await import('../src/models/User.js')).default;
  models.Donor = (await import('../src/models/Donor.js')).default;
  models.Hospital = (await import('../src/models/Hospital.js')).default;
  models.BloodUnit = (await import('../src/models/BloodUnit.js')).default;
  models.BloodRequest = (await import('../src/models/BloodRequest.js')).default;
  models.Donation = (await import('../src/models/Donation.js')).default;
  models.Otp = (await import('../src/models/Otp.js')).default;
  models.Notification = (await import('../src/models/Notification.js')).default;
  models.Message = (await import('../src/models/Message.js')).default;
  models.BloodBank = (await import('../src/models/BloodBank.js')).default;
  models.AuditLog = (await import('../src/models/AuditLog.js')).default;
  const { hashPin, hashPassword } = await import('../src/utils/passwords.js');
  models.hashPin = hashPin;
  models.hashPassword = hashPassword;
}

const MODEL_NAMES = [
  'User', 'Donor', 'Hospital', 'BloodUnit', 'BloodRequest', 'Donation',
  'Otp', 'Notification', 'Message', 'BloodBank', 'AuditLog',
];

/** Drop every test collection so tests start from a clean slate. */
export async function clearCollections() {
  for (const name of MODEL_NAMES) {
    const M = models[name];
    if (M) {
      try {
        await M.deleteMany({});
      } catch { /* best effort */ }
    }
  }
}

/** Seed one DistrictAdmin + one SuperAdmin + one active demo hospital. */
export async function seedBaseAdmins() {
  await loadModels();
  const districtPinHash = await models.hashPin('Qa@1234');
  await models.User.updateOne(
    { staffId: 'DIST-QA' },
    { $set: { staffId: 'DIST-QA', name: 'QA District Admin', role: 'DistrictAdmin', pinHash: districtPinHash, districtId: 'chennai', active: true } },
    { upsert: true },
  );
  const superPinHash = await models.hashPin('Admin@123');
  await models.User.updateOne(
    { staffId: 'SUPER-QA' },
    { $set: { staffId: 'SUPER-QA', name: 'QA Super Admin', role: 'SuperAdmin', pinHash: superPinHash, districtId: '', active: true } },
    { upsert: true },
  );
  const hospHash = await models.hashPassword('Demo@1234');
  await models.Hospital.updateOne(
    { email: 'demo.qa@test.local' },
    { $set: { hospitalName: 'QA Demo Hospital', registrationNumber: 'QA-REG-001', hospitalId: 'HOSP-QA-001', hospitalType: 'Private', email: 'demo.qa@test.local', phone: '9000000000', district: 'Chennai', districtId: 'chennai', address: '1 QA Street, Chennai', pincode: '600001', passwordHash: hospHash, active: true } },
    { upsert: true },
  );
}

/** Seed a few Available blood units for availability/stats tests. Idempotent
 * (upserts by unitCode) so re-seeding never collides on unitCode. */
export async function seedBaseUnits() {
  await loadModels();
  const now = new Date();
  const expiry = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const docs = ['chennai', 'coimbatore', 'madurai'].flatMap((d) =>
    ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => ({
      unitCode: `BU-QA-${d}-${g}`,
      bloodGroup: g, component: 'prbc', district: d,
      collectionDate: now, expiryDate: expiry,
      storageLocation: `${d}-bank-01`, quantity: 5, collectionStaff: 'qa',
      testStatus: 'Passed', status: 'Available', history: [{ type: 'registered', at: now }],
    })),
  );
  await models.BloodUnit.bulkWrite(
    docs.map((d) => ({
      updateOne: { filter: { unitCode: d.unitCode }, update: { $set: d }, upsert: true },
    })),
  );
}

let connected = false;
let connectDB;
beforeAll(async () => {
  await loadModels();
  ({ default: connectDB } = await import('../src/config/db.js'));
  await connectDB(testUri, { dbName: 'bloodbank_qa_test' });
  // One-time idempotent seed (safe across forks: upserts).
  await seedBaseAdmins();
  await seedBaseUnits();
  connected = true;
});

afterAll(async () => {
  if (!connected) return;
  // Keep the connection open across test files (isolate: false shares one
  // mongoose instance). Disconnecting here causes reconnect churn that
  // overwhelms Atlas. Individual tests use unique data.
});

export { models, loadModels };
