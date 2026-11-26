import mongoose from 'mongoose';

const inventorySummarySchema = new mongoose.Schema(
  {
    districtId: { type: String, required: true, trim: true, lowercase: true },
    bloodGroup: { type: String, required: true, trim: true },
    component: { type: String, required: true, trim: true },
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
  },
  { timestamps: true }
);

inventorySummarySchema.index(
  { districtId: 1, bloodGroup: 1, component: 1 },
  { unique: true }
);

export default (
  mongoose.models.InventorySummary ||
  mongoose.model('InventorySummary', inventorySummarySchema)
);
