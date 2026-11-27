import { Router } from 'express';
import {
  createHousehold,
  getHouseholdDashboard,
  createInvitation,
  joinHousehold,
  updateMemberRole,
  removeMember,
  deleteHousehold,
  createTask,
  toggleTask,
  deleteTask,
  getCommunityDashboard,
  getChallenges,
  joinChallenge,
  leaveChallenge,
  logChallengeProgress,
  getPosts,
  createPost,
  toggleLikePost,
  reportPost,
  deletePost,
  getLeaderboard,
  updateLeaderboardOptIn,
  getAiFamilySuggestions,
} from '../controllers/familyCommunity.controller.js';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// --- HOUSEHOLD & FAMILY MANAGEMENT ---
router.post('/household', optionalAuth, createHousehold);
router.get('/household/dashboard', optionalAuth, getHouseholdDashboard);
router.post('/household/invitation', optionalAuth, createInvitation);
router.post('/household/join', optionalAuth, joinHousehold);
router.put('/household/members/:userId/role', optionalAuth, updateMemberRole);
router.delete('/household/members/:userId', optionalAuth, removeMember);
router.delete('/household/:householdId', optionalAuth, deleteHousehold);

// --- SHARED HOUSEHOLD TASKS ---
router.post('/household/:householdId/tasks', optionalAuth, createTask);
router.post('/household/:householdId/tasks/:taskId/toggle', optionalAuth, toggleTask);
router.delete('/household/:householdId/tasks/:taskId', optionalAuth, deleteTask);

// --- COMMUNITY CHALLENGES ---
router.get('/community/dashboard', optionalAuth, getCommunityDashboard);
router.get('/challenges', optionalAuth, getChallenges);
router.post('/challenges/:challengeId/join', optionalAuth, joinChallenge);
router.post('/challenges/:challengeId/leave', optionalAuth, leaveChallenge);
router.post('/challenges/:challengeId/progress', optionalAuth, logChallengeProgress);

// --- COMMUNITY POSTS & FEED ---
router.get('/posts', optionalAuth, getPosts);
router.post('/posts', optionalAuth, createPost);
router.post('/posts/:postId/like', optionalAuth, toggleLikePost);
router.post('/posts/:postId/report', optionalAuth, reportPost);
router.delete('/posts/:postId', optionalAuth, deletePost);

// --- OPT-IN LEADERBOARD ---
router.get('/leaderboard', optionalAuth, getLeaderboard);
router.put('/leaderboard/opt-in', optionalAuth, updateLeaderboardOptIn);

// --- GEMINI AI FAMILY & COMMUNITY SUGGESTIONS ---
router.post('/ai-suggestions', aiRateLimiter, optionalAuth, getAiFamilySuggestions);

export default router;
