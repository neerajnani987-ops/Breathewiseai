import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Rate-limited public authentication endpoints (20 req / 15 min window)
router.post('/register', authRateLimiter, (req, res) => authController.register(req, res));
router.post('/login', authRateLimiter, (req, res) => authController.login(req, res));
router.post('/forgot-password', authRateLimiter, (req, res) => authController.forgotPassword(req, res));
router.post('/reset-password', authRateLimiter, (req, res) => authController.resetPassword(req, res));
router.post('/verify-email', (req, res) => authController.verifyEmail(req, res));
router.post('/google', authRateLimiter, (req, res) => authController.googleAuth(req, res));

// Authenticated session management endpoints
router.post('/logout', optionalAuth, (req, res) => authController.logout(req, res));
router.post('/resend-verification', requireAuth, (req, res) => authController.resendVerification(req, res));
router.get('/me', requireAuth, (req, res) => authController.getMe(req, res));

export default router;
