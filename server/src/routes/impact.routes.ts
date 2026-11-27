import { Router } from 'express';
import {
  calculateTransport,
  calculateEnergy,
  getDashboard,
  getActions,
  logAction,
  updateAction,
  deleteAction,
  getGoals,
  updateGoals,
  getAchievements,
  getWeeklyReport,
} from '../controllers/impact.controller.js';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Calculation tools (public/optional auth)
router.post('/calculate-transport', optionalAuth, calculateTransport);
router.post('/calculate-energy', optionalAuth, calculateEnergy);

// Impact Dashboard & Action tracking
router.get('/dashboard', optionalAuth, getDashboard);
router.get('/actions', optionalAuth, getActions);
router.post('/actions', optionalAuth, logAction);
router.put('/actions/:id', optionalAuth, updateAction);
router.delete('/actions/:id', optionalAuth, deleteAction);

// Sustainability Goals
router.get('/goals', optionalAuth, getGoals);
router.put('/goals', optionalAuth, updateGoals);

// Achievements
router.get('/achievements', optionalAuth, getAchievements);

// Weekly AI Report (rate-limited)
router.get('/weekly-report', aiRateLimiter, optionalAuth, getWeeklyReport);

export default router;
