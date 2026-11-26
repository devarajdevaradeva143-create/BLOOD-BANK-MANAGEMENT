import mongoose from 'mongoose';
import { USER_ROLES } from '../constants/enums.js';

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    staffId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, enum: USER_ROLES },
    designation: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    // DistrictAdmin district — indha district request mattum dhaan indha admin-ku theriyum.
    // Empty-na all districts (SuperAdmin madhiri).
    districtId: { type: String, trim: true, lowercase: true, default: '' },
    pinHash: { type: String, required: true },
    refreshTokens: { type: [refreshTokenSchema], default: [] },
    active: { type: Boolean, default: true },
  deletedAt: { type: Date },
  deletedBy: { type: String, trim: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, districtId: 1 });

export default mongoose.models.User || mongoose.model('User', userSchema);
