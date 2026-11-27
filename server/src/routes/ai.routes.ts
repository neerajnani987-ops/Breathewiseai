import { Router } from 'express';
import {
  handleAiChat,
  getChatHistory,
  clearChatHistory,
  getPersonalizedRecommendations,
  saveRecommendation,
  getSavedRecommendations,
} from '../controllers/ai.controller.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { optionalAuth, requireAuth, authorizeUserMatch } from '../middleware/auth.middleware.js';

const router = Router();

// POST /api/v1/ai/chat
router.post('/chat', aiRateLimiter, optionalAuth, handleAiChat);

// GET /api/v1/ai/history/:userId
router.get('/history/:userId', requireAuth, authorizeUserMatch, getChatHistory);

// DELETE /api/v1/ai/history/:userId
router.delete('/history/:userId', requireAuth, authorizeUserMatch, clearChatHistory);

// POST /api/v1/ai/recommendations
router.post('/recommendations', optionalAuth, getPersonalizedRecommendations);

// POST /api/v1/ai/recommendations/save
router.post('/recommendations/save', requireAuth, saveRecommendation);

// GET /api/v1/ai/recommendations/saved/:userId
router.get('/recommendations/saved/:userId', requireAuth, authorizeUserMatch, getSavedRecommendations);

export default router;
