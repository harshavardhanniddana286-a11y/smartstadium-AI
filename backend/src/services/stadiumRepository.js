import mongoose from 'mongoose';
import { CrowdSection, FoodStall, LostFound, SustainabilityMetric, EmergencyAlert } from '../models/stadium.js';
import { dbState } from '../db.js';

const seedData = {
  crowdSections: dbState.crowdSections,
  foodStalls: dbState.foodStalls,
  lostAndFound: dbState.lostAndFound,
  sustainability: dbState.sustainability,
  alerts: dbState.alerts
};

const useMongo = Boolean(process.env.MONGO_URI);

async function ensureSeeded() {
  if (!useMongo) return;
  const count = await CrowdSection.countDocuments();
  if (count > 0) return;

  await Promise.all([
    CrowdSection.insertMany(seedData.crowdSections),
    FoodStall.insertMany(seedData.foodStalls),
    LostFound.insertMany(seedData.lostAndFound),
    SustainabilityMetric.create(seedData.sustainability),
    EmergencyAlert.insertMany(seedData.alerts)
  ]);
}

export async function initializeRepository() {
  if (!useMongo) return;
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.MONGO_DB_NAME || 'smartstadium'
    });
    await ensureSeeded();
    console.log('MongoDB connected and seed data initialized.');
  } catch (error) {
    console.error('MongoDB connection failed. Falling back to in-memory mode.', error);
  }
}

export async function getCrowdSections() {
  if (!useMongo || !mongoose.connection.readyState) return dbState.crowdSections;
  return CrowdSection.find().lean();
}

export async function getFoodStalls() {
  if (!useMongo || !mongoose.connection.readyState) return dbState.foodStalls;
  return FoodStall.find().lean();
}

export async function getLostFound() {
  if (!useMongo || !mongoose.connection.readyState) return dbState.lostAndFound;
  return LostFound.find().sort({ timestamp: -1 }).lean();
}

export async function getSustainability() {
  if (!useMongo || !mongoose.connection.readyState) return dbState.sustainability;
  const metrics = await SustainabilityMetric.findOne().lean();
  return metrics || dbState.sustainability;
}

export async function getActiveAlerts() {
  if (!useMongo || !mongoose.connection.readyState) return dbState.alerts.filter(a => a.active);
  return EmergencyAlert.find({ active: true }).sort({ timestamp: -1 }).lean();
}

export async function updateCrowdSection(sectionId, current) {
  if (!useMongo || !mongoose.connection.readyState) {
    const section = dbState.crowdSections.find(s => s.id === sectionId);
    if (!section) return null;
    section.current = current;
    section.density = Math.round((current / section.capacity) * 100);
    section.status = section.density > 90 ? 'Congested' : section.density > 75 ? 'Dense' : 'Normal';
    return section;
  }

  const updated = await CrowdSection.findOneAndUpdate(
    { id: sectionId },
    {
      $set: {
        current,
        density: Math.round((current / (await CrowdSection.findOne({ id: sectionId }).select('capacity')).capacity) * 100)
      }
    },
    { new: true }
  ).lean();

  if (updated) {
    const density = updated.density;
    updated.status = density > 90 ? 'Congested' : density > 75 ? 'Dense' : 'Normal';
  }

  return updated;
}

export async function addLostFoundReport(report) {
  if (!useMongo || !mongoose.connection.readyState) {
    dbState.lostAndFound.push(report);
    return report;
  }

  const created = await LostFound.create(report);
  return created.toObject();
}

export async function addAlert(alert) {
  if (!useMongo || !mongoose.connection.readyState) {
    dbState.alerts.push(alert);
    return alert;
  }

  const created = await EmergencyAlert.create(alert);
  return created.toObject();
}

export async function clearAlerts() {
  if (!useMongo || !mongoose.connection.readyState) {
    dbState.alerts = dbState.alerts.map(a => ({ ...a, active: false }));
    return true;
  }

  await EmergencyAlert.updateMany({}, { $set: { active: false } });
  return true;
}
