import mongoose from 'mongoose';
import { BLOOD_BANK_STATUSES } from '../constants/enums.js';

const bloodBankSchema = new mongoose.Schema(
  {
    bankId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, minlength: 2 },
    district: { type: String, trim: true },
    districtId: { type: String, trim: true, lowercase: true, default: '' },
    contact: { type: String, trim: true },
    address: { type: String, trim: true },
    status: {
      type: String,
      enum: BLOOD_BANK_STATUSES,
      default: 'Active',
    },
  deletedAt: { type: Date },
  deletedBy: { type: String, trim: true },
  },
  { timestamps: true }
);

bloodBankSchema.index({ districtId: 1 });

export default (
  mongoose.models.BloodBank || mongoose.model('BloodBank', bloodBankSchema)
);
