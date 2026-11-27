import rateLimit from 'express-rate-limit';

/**
 * Rate Limiter for GenAI endpoints (Google Gemini & Grounded synthesis)
 * Protects upstream API quotas, prevents denial of wallet, and prevents scraping.
 */
export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 40, // Limit each IP to 40 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test' && req.headers['x-test-ratelimit'] !== 'true',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many AI inquiries submitted. Please wait a few moments before sending another question.',
    },
  },
});

/**
 * Global API Rate Limiter
 * Applied across all `/api/v1/*` endpoints to protect against DoS and brute-force attacks.
 */
export const globalApiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test' && req.headers['x-test-ratelimit'] !== 'true',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests submitted to the BreatheWise API. Please slow down and try again shortly.',
    },
  },
});

/**
 * Strict Rate Limiter for sensitive endpoints (Auth, Invitations, High-Volume testing)
 */
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 attempts per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Rate limit exceeded for sensitive operation. Please retry after 1 minute.',
    },
  },
});

/**
 * Authentication Rate Limiter
 * Guards login and registration against automated credential stuffing and brute force.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test' && req.headers['x-test-ratelimit'] !== 'true',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again after a few minutes.',
    },
  },
});
