import mongoose from 'mongoose';

const crowdSectionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  capacity: { type: Number, required: true },
  current: { type: Number, required: true },
  density: { type: Number, required: true },
  status: { type: String, required: true },
  coordinates: {
    x: Number,
    y: Number
  },
  type: { type: String, required: true }
}, { timestamps: true });

const foodStallSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  waitTime: { type: Number, required: true },
  popular: [String],
  sustainabilityScore: { type: Number, required: true },
  status: { type: String, required: true },
  ecoFeature: { type: String, required: true }
}, { timestamps: true });

const lostFoundSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  item: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  reporterType: { type: String, required: true },
  contact: { type: String, required: true },
  location: { type: String, required: true },
  status: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

const sustainabilitySchema = new mongoose.Schema({
  energyUsage: { type: Number, required: true },
  solarContribution: { type: Number, required: true },
  waterSaved: { type: Number, required: true },
  wasteComposted: { type: Number, required: true },
  wasteRecycled: { type: Number, required: true },
  wasteLandfill: { type: Number, required: true },
  smartGridEfficiency: { type: Number, required: true }
}, { timestamps: true });

const alertSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  message: { type: String, required: true },
  severity: { type: String, required: true },
  active: { type: Boolean, default: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export const CrowdSection = mongoose.models.CrowdSection || mongoose.model('CrowdSection', crowdSectionSchema);
export const FoodStall = mongoose.models.FoodStall || mongoose.model('FoodStall', foodStallSchema);
export const LostFound = mongoose.models.LostFound || mongoose.model('LostFound', lostFoundSchema);
export const SustainabilityMetric = mongoose.models.SustainabilityMetric || mongoose.model('SustainabilityMetric', sustainabilitySchema);
export const EmergencyAlert = mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', alertSchema);
