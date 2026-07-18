import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { validate, crowdUpdateSchema, lostFoundSchema, alertBroadcastSchema } from '../middleware/validator.js';
import {
  getCrowdSections,
  updateCrowdSection,
  getFoodStalls,
  getLostFound,
  addLostFoundReport,
  getSustainability,
  getActiveAlerts,
  addAlert,
  clearAlerts
} from '../services/stadiumRepository.js';

const router = Router();

// Crowd Data
router.get('/crowd', async (req, res, next) => {
  try {
    const crowdSections = await getCrowdSections();
    res.json(crowdSections);
  } catch (error) {
    next(error);
  }
});

// Update crowd density (simulated sensor data / organizer modification) - Protected
router.post('/crowd/update', authMiddleware, validate(crowdUpdateSchema), async (req, res, next) => {
  try {
    const { id, current } = req.body;
    const crowdSections = await getCrowdSections();
    const section = crowdSections.find(s => s.id === id);
    if (section) {
      const maxAllowed = Math.round(section.capacity * 1.2);
      if (current > maxAllowed) {
        return res.status(400).json({ error: `Occupancy cannot exceed capacity limit by more than 20% (${maxAllowed})` });
      }

      const updatedSection = await updateCrowdSection(id, current);
      res.json({ success: true, section: updatedSection });
    } else {
      res.status(404).json({ error: 'Section not found' });
    }
  } catch (error) {
    next(error);
  }
});

// Food Stalls
router.get('/food-stalls', async (req, res, next) => {
  try {
    const foodStalls = await getFoodStalls();
    res.json(foodStalls);
  } catch (error) {
    next(error);
  }
});

// Lost & Found
router.get('/lost-found', async (req, res, next) => {
  try {
    const lostAndFound = await getLostFound();
    res.json(lostAndFound);
  } catch (error) {
    next(error);
  }
});

// Add Lost or Found Item Report - Input Sanitization & Validation included
router.post('/lost-found', validate(lostFoundSchema), async (req, res, next) => {
  try {
    const { item, category, description, reporterType, contact, location, status } = req.body;

    const newItem = {
      id: `lf-${Date.now()}`,
      item,
      category,
      description,
      reporterType,
      contact,
      location,
      status,
      timestamp: new Date().toISOString()
    };

    const persistedItem = await addLostFoundReport(newItem);
    res.status(201).json({ success: true, item: persistedItem });
  } catch (error) {
    next(error);
  }
});

// Sustainability metrics
router.get('/sustainability', async (req, res, next) => {
  try {
    const sustainability = await getSustainability();
    res.json(sustainability);
  } catch (error) {
    next(error);
  }
});

// Emergency Alerts
router.get('/alerts', async (req, res, next) => {
  try {
    const alerts = await getActiveAlerts();
    res.json(alerts);
  } catch (error) {
    next(error);
  }
});

// Broadcast Emergency Alert - Protected
router.post('/alerts/broadcast', authMiddleware, validate(alertBroadcastSchema), async (req, res, next) => {
  try {
    const { message, severity } = req.body;
    const newAlert = {
      id: `alert-${Date.now()}`,
      message,
      severity,
      active: true,
      timestamp: new Date().toISOString()
    };
    const persistedAlert = await addAlert(newAlert);
    res.status(201).json({ success: true, alert: persistedAlert });
  } catch (error) {
    next(error);
  }
});

// Evacuate / Clear alerts - Protected
router.post('/alerts/clear', authMiddleware, async (req, res, next) => {
  try {
    await clearAlerts();
    res.json({ success: true, message: 'All active emergency alerts cleared.' });
  } catch (error) {
    next(error);
  }
});

export default router;
