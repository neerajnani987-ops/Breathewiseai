import { Router } from 'express';
import {
  getRoutinePreferences,
  updateRoutinePreferences,
  getTodayPlan,
  generatePlan,
  regenerateActivity,
  toggleActivity,
  skipActivity,
  saveRoutineActivity,
  getSavedRoutineActivities,
  getProgress,
} from '../controllers/routine.controller.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

// Routine Preferences
router.get('/preferences', optionalAuth, getRoutinePreferences);
router.put('/preferences', optionalAuth, updateRoutinePreferences);

// Daily Plan Operations
router.get('/today', optionalAuth, getTodayPlan);
router.post('/generate', aiRateLimiter, optionalAuth, generatePlan);
router.post('/regenerate-activity', aiRateLimiter, optionalAuth, regenerateActivity);

// Task Completion & Skip Actions
router.post('/complete', optionalAuth, toggleActivity);
router.post('/skip', optionalAuth, skipActivity);

// Saved Activities
router.post('/save-activity', optionalAuth, saveRoutineActivity);
router.get('/saved-activities', optionalAuth, getSavedRoutineActivities);

// Progress Metrics
router.get('/progress', optionalAuth, getProgress);

export default router;
