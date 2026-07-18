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

export async function recommendSeats({ groupSize, priority, needsAccessibility, preferredSectionId }) {
  const sections = await getCrowdSections();
  const preferredSection = sections.find((section) => section.id === preferredSectionId);
  const candidates = sections
    .filter((section) => !needsAccessibility || section.type === 'Accessibility Friendly')
    .map((section) => {
      const remainingSeats = Math.max(section.capacity - section.current, 0);
      const availabilityScore = Math.min(100, Math.round((remainingSeats / section.capacity) * 100));
      const crowdScore = Math.max(0, 100 - section.density);
      const viewScore = section.id === 'sec-c' || section.id === 'sec-d' ? 95 : 82;
      const accessibilityScore = section.type === 'Accessibility Friendly' ? 100 : 55;
      const priorityScore = priority === 'view' ? viewScore : priority === 'crowd' ? crowdScore : priority === 'accessibility' ? accessibilityScore : Math.round((crowdScore * 0.45) + (availabilityScore * 0.35) + (viewScore * 0.2));
      const preferenceBonus = preferredSection?.id === section.id ? 15 : 0;
      return { section, remainingSeats, score: Math.min(100, priorityScore + preferenceBonus) };
    })
    .filter(({ remainingSeats }) => remainingSeats >= groupSize)
    .sort((a, b) => b.score - a.score || b.remainingSeats - a.remainingSeats);

  const format = ({ section, remainingSeats, score }) => ({
    sectionId: section.id,
    sectionName: section.name,
    seatZone: section.type === 'Accessibility Friendly' ? 'Accessible seating zone near the main concourse' : 'Side-block seats with clear aisle access',
    currentDensity: section.density,
    currentStatus: section.status,
    remainingSeats,
    score,
    accessibilityFriendly: section.type === 'Accessibility Friendly'
  });
  const best = candidates[0];
  if (!best) return { recommendation: null, alternatives: [], message: needsAccessibility ? 'No accessibility-friendly section currently has enough available seats for this group.' : 'No section currently has enough available seats for this group.' };
  return { recommendation: format(best), alternatives: candidates.slice(1, 3).map(format), message: `Best match for ${groupSize} ${groupSize === 1 ? 'seat' : 'seats'} based on ${priority} priority.` };
}