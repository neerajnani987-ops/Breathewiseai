import { Router } from 'express';
import {
  calculateCadr,
  getVentilationGuidance,
  getRoomAdvice,
  getHouseholdChecklist,
  toggleChecklistTask,
  getMaintenanceReminders,
  saveMaintenanceReminder,
  deleteMaintenanceReminder,
  getPollutionProtocols,
  getRoomPreferences,
  saveRoomPreferences,
} from '../controllers/indoorAir.controller.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

// 1. Air Purifier CADR Calculation
router.post('/cadr', calculateCadr);

// 2. Intelligent Ventilation Guidance
router.get('/ventilation', getVentilationGuidance);

// 3. Room-Wise AI Optimizer
router.post('/room-advice', aiRateLimiter, optionalAuth, getRoomAdvice);

// 4. Household Checklist
router.get('/checklist', optionalAuth, getHouseholdChecklist);
router.post('/checklist/toggle', optionalAuth, toggleChecklistTask);

// 5. Smart Maintenance Reminders
router.get('/reminders', optionalAuth, getMaintenanceReminders);
router.post('/reminders', optionalAuth, saveMaintenanceReminder);
router.delete('/reminders/:id', optionalAuth, deleteMaintenanceReminder);

// 6. Pollution Prevention Protocols
router.get('/protocols', getPollutionProtocols);

// 7. Room Preferences
router.get('/preferences', optionalAuth, getRoomPreferences);
router.put('/preferences', optionalAuth, saveRoomPreferences);

export default router;
