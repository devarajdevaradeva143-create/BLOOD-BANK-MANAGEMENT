import mongoose from 'mongoose';
import { BLOOD_GROUPS, UNIT_COMPONENTS, UNIT_STATUSES, UNIT_TEST_STATUSES } from '../constants/enums.js';

const historySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['registered', 'testingStarted', 'testCompleted', 'statusUpdated'],
    },
    at: { type: Date, default: Date.now },
    note: { type: String },
    status: { type: String },
    byUser: { type: String },
  },
  { _id: false }
);

const bloodUnitSchema = new mongoose.Schema(
  {
    unitCode: { type: String, required: true, unique: true, trim: true },
    bloodGroup: { type: String, required: true, enum: BLOOD_GROUPS },
    component: {
      type: String,
      required: true,
      enum: UNIT_COMPONENTS,
    },
    district: { type: String, trim: true },
    districtId: { type: String, trim: true, lowercase: true, default: '', index: true },
    collectionDate: { type: Date },
    expiryDate: { type: Date },
    storageLocation: { type: String, trim: true },
    quantity: { type: Number, min: 1 },
    collectionStaff: { type: String, trim: true },
    testStatus: {
      type: String,
      enum: UNIT_TEST_STATUSES,
      default: 'Pending',
    },
    status: {
      type: String,
      enum: UNIT_STATUSES,
      default: 'UnderTesting',
    },
    screeningResult: { type: String },
    testedBy: { type: String },
    testDate: { type: Date },
    remarks: { type: String },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

bloodUnitSchema.index({ districtId: 1, bloodGroup: 1, status: 1, expiryDate: 1 });
bloodUnitSchema.index({ bloodGroup: 1, district: 1, status: 1 });
bloodUnitSchema.index({ expiryDate: 1 });

export default (
  mongoose.models.BloodUnit || mongoose.model('BloodUnit', bloodUnitSchema)
);
