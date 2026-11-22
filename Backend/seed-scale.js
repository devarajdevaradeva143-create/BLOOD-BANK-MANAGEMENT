// Backend/seed-scale.js — ESM. Run with workdir Backend/: `node seed-scale.js`
// Bulk scale fixtures via insertMany batches:
//   donors:    SEED_SCALE_DONORS   (default 5000; valid tiers 5000 / 50000 / 100000)
//   hospitals: SEED_SCALE_HOSPITALS (default 50000)
//   DistrictAdmins: SEED_SCALE_DISTRICT_ADMINS (default 50)
//   SuperAdmins:    SEED_SCALE_SUPER_ADMINS    (default 4)
// Districts from SEED_DISTRICTS env (CSV) or default district-001..district-050.
// Refuses to run when NODE_ENV === 'production'.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './src/config/db.js';
import { hashPin, hashPassword } from './src/utils/passwords.js';
import Donor from './src/models/Donor.js';
import Hospital from './src/models/Hospital.js';
import User from './src/models/User.js';

if (process.env.NODE_ENV === 'production') {
  console.error('seed-scale: refusing to run — NODE_ENV is production');
  process.exit(1);
}

const BATCH_SIZE = Number(process.env.SEED_SCALE_BATCH_SIZE || 1000);
const TARGET_DONORS = Number(process.env.SEED_SCALE_DONORS || 5000);
const TARGET_HOSPITALS = Number(process.env.SEED_SCALE_HOSPITALS || 50000);
const TARGET_DISTRICT_ADMINS = Number(process.env.SEED_SCALE_DISTRICT_ADMINS || 50);
const TARGET_SUPER_ADMINS = Number(process.env.SEED_SCALE_SUPER_ADMINS || 4);

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other', 'Transgender'];
const DEFAULT_DISTRICTS = Array.from({ length: 50 }, (_, i) => `district-${String(i + 1).padStart(3, '0')}`);
const envDistricts = (process.env.SEED_DISTRICTS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DISTRICTS = envDistricts.length > 0 ? envDistricts : DEFAULT_DISTRICTS;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function districtName(slug) {
  return slug.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

async function insertBatches(Model, docs, label) {
  let inserted = 0;
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    await Model.insertMany(docs.slice(i, i + BATCH_SIZE), { ordered: false });
    inserted += Math.min(BATCH_SIZE, docs.length - i);
    console.log(`seed-scale: ${label} ${inserted}/${docs.length}`);
  }
  return inserted;
}

async function upsertUser({ staffId, name, role, pinHash, districtId }) {
  const res = await User.updateOne(
    { staffId },
    { $set: { staffId, name, role, pinHash, districtId: districtId || '', active: true } },
    { upsert: true },
  );
  const created = res.upsertedCount > 0 || res.upsertedId != null;
  console.log(`${created ? 'created' : 'updated'} ${role} ${staffId} district=${districtId || 'all'}`);
  return res;
}

async function main() {
  await connectDB();

  // One bcrypt hash per shared password — reusing the same hash across seed
  // accounts is fine for fixtures and avoids 50k+ sequential bcrypt runs.
  const hospitalPasswordHash = await hashPassword('Hospital@1234');
  const districtAdminPinHash = await hashPin('Dist@1234');
  const superAdminPinHash = await hashPin('Admin@123');

  // --- Donors ---
  const donorDocs = [];
  for (let i = 1; i <= TARGET_DONORS; i++) {
    const slug = pick(DISTRICTS);
    const name = districtName(slug);
    donorDocs.push({
      donorId: `DON-${String(i).padStart(6, '0')}`,
      fullName: `Seed Donor ${i}`,
      mobile: String(7000000000 + i), // 10 digits, starts with 7 — matches /^[6-9]\d{9}$/
      bloodGroup: pick(BLOOD_GROUPS),
      gender: pick(GENDERS),
      age: 18 + (i % 47),
      district: name,
      districtId: slug,
      city: name,
      pincode: String(100000 + (i % 900000)), // 6 digits
      address: `Seed Address ${i}, ${name}`, // minlength 10
      email: `donor${i}@seed.local`,
      status: 'Registered',
    });
  }
  const donorInserted = await insertBatches(Donor, donorDocs, 'donors');

  // --- Hospitals ---
  const hospitalDocs = [];
  for (let i = 1; i <= TARGET_HOSPITALS; i++) {
    const slug = pick(DISTRICTS);
    const name = districtName(slug);
    hospitalDocs.push({
      hospitalName: `Seed Hospital ${i}`,
      registrationNumber: `HREG-${String(i).padStart(6, '0')}`, // unique
      hospitalId: `HOSP-${String(i).padStart(6, '0')}`,
      email: `hospital${i}@seed.local`, // unique
      phone: String(8000000000 + i), // 10 digits
      district: name,
      districtId: slug,
      address: `Seed Address ${i}, ${name}`, // minlength 5
      pincode: String(100000 + (i % 900000)), // 6 digits
      hospitalType: 'Private',
      passwordHash: hospitalPasswordHash,
      active: true,
    });
  }
  const hospitalInserted = await insertBatches(Hospital, hospitalDocs, 'hospitals');

  // --- DistrictAdmins (50) + SuperAdmins (4) ---
  for (let i = 1; i <= TARGET_DISTRICT_ADMINS; i++) {
    const sid = `DIST-${String(i).padStart(3, '0')}`;
    await upsertUser({
      staffId: sid,
      name: `District Admin ${sid}`,
      role: 'DistrictAdmin',
      pinHash: districtAdminPinHash,
      districtId: DISTRICTS[(i - 1) % DISTRICTS.length],
    });
  }
  for (let i = 1; i <= TARGET_SUPER_ADMINS; i++) {
    const sid = `SUPER${String(i).padStart(3, '0')}`;
    await upsertUser({
      staffId: sid,
      name: `Super Admin ${sid}`,
      role: 'SuperAdmin',
      pinHash: superAdminPinHash,
      districtId: '',
    });
  }

  console.log(`seed-scale done: donors=${donorInserted} hospitals=${hospitalInserted} DistrictAdmins=${TARGET_DISTRICT_ADMINS} SuperAdmins=${TARGET_SUPER_ADMINS}`);
}

try {
  await main();
} catch (err) {
  console.error('seed-scale failed:', err?.message || err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors on failure path
  }
  process.exit(1);
}

await mongoose.disconnect();
process.exit(0);
