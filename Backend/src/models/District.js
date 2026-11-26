import mongoose from 'mongoose';

const districtSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    region: { type: String, trim: true },
  },
  { timestamps: true }
);

districtSchema.index({ state: 1 });

export default mongoose.models.District || mongoose.model('District', districtSchema);
