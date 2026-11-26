// Backend/migrate-district-id.js — backfill districtId on bloodunits from district.
// Run: node migrate-district-id.js (workdir Backend)
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './src/config/db.js';
import BloodUnit from './src/models/BloodUnit.js';

async function main() {
  await connectDB();
  const cursor = BloodUnit.find({ $or: [{ districtId: { $in: [null, ''] } }, { districtId: { $exists: false } }] }).cursor();
  let updated = 0;
  for await (const u of cursor) {
    const slug = String(u.district || '').trim().toLowerCase();
    if (slug) {
      u.districtId = slug;
      await u.save();
      updated++;
    }
  }
  console.log(`migrated ${updated} blood units`);
  await mongoose.disconnect();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
