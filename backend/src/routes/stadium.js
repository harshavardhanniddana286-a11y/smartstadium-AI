import { Router } from 'express';
import { dbState } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, crowdUpdateSchema, lostFoundSchema, alertBroadcastSchema } from '../middleware/validator.js';

const router = Router();

// Crowd Data
router.get('/crowd', (req, res) => {
  res.json(dbState.crowdSections);
});

// Update crowd density (simulated sensor data / organizer modification) - Protected
router.post('/crowd/update', authMiddleware, validate(crowdUpdateSchema), (req, res, next) => {
  try {
    const { id, current } = req.body;
    const section = dbState.crowdSections.find(s => s.id === id);
    if (section) {
      // Validate occupancy doesn't exceed safety margin of capacity (e.g. 110%)
      const maxAllowed = Math.round(section.capacity * 1.2);
      if (current > maxAllowed) {
        return res.status(400).json({ error: `Occupancy cannot exceed capacity limit by more than 20% (${maxAllowed})` });
      }

      section.current = current;
      section.density = Math.round((current / section.capacity) * 100);
      if (section.density > 90) section.status = 'Congested';
      else if (section.density > 75) section.status = 'Dense';
      else section.status = 'Normal';
      res.json({ success: true, section });
    } else {
      res.status(404).json({ error: 'Section not found' });
    }
  } catch (error) {
    next(error);
  }
});

// Food Stalls
router.get('/food-stalls', (req, res) => {
  res.json(dbState.foodStalls);
});

// Lost & Found
router.get('/lost-found', (req, res) => {
  res.json(dbState.lostAndFound);
});

// Add Lost or Found Item Report - Input Sanitization & Validation included
router.post('/lost-found', validate(lostFoundSchema), (req, res, next) => {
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
    dbState.lostAndFound.push(newItem);
    res.status(201).json({ success: true, item: newItem });
  } catch (error) {
    next(error);
  }
});

// Sustainability metrics
router.get('/sustainability', (req, res) => {
  res.json(dbState.sustainability);
});

// Emergency Alerts
router.get('/alerts', (req, res) => {
  res.json(dbState.alerts.filter(a => a.active));
});

// Broadcast Emergency Alert - Protected
router.post('/alerts/broadcast', authMiddleware, validate(alertBroadcastSchema), (req, res, next) => {
  try {
    const { message, severity } = req.body;
    const newAlert = {
      id: `alert-${Date.now()}`,
      message,
      severity, // 'info', 'warning', 'danger'
      active: true,
      timestamp: new Date().toISOString()
    };
    dbState.alerts.push(newAlert);
    res.status(201).json({ success: true, alert: newAlert });
  } catch (error) {
    next(error);
  }
});

// Evacuate / Clear alerts - Protected
router.post('/alerts/clear', authMiddleware, (req, res, next) => {
  try {
    dbState.alerts = dbState.alerts.map(a => ({ ...a, active: false }));
    res.json({ success: true, message: 'All active emergency alerts cleared.' });
  } catch (error) {
    next(error);
  }
});

export default router;
