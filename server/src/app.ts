import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { randomUUID } from 'crypto';
import aqiRoutes from './routes/aqi.routes.js';
import aiRoutes from './routes/ai.routes.js';
import routineRoutes from './routes/routine.routes.js';
import indoorAirRoutes from './routes/indoorAir.routes.js';
import impactRoutes from './routes/impact.routes.js';
import familyCommunityRoutes from './routes/familyCommunity.routes.js';
import authRoutes from './routes/auth.routes.js';
import { globalApiRateLimiter } from './middleware/rateLimiter.js';
import { globalCache } from './utils/cache.js';

const app = express();

// =========================================================================
// 1. SECURITY HEADERS (HELMET)
// =========================================================================
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: [
          "'self'",
          'https://air-quality-api.open-meteo.com',
          'https://geocoding-api.open-meteo.com',
        ],
        fontSrc: ["'self'", 'https:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin',
    },
    frameguard: {
      action: 'deny',
    },
    noSniff: true,
  })
);

// =========================================================================
// 2. STRICT CORS CONFIGURATION
// =========================================================================
const defaultAllowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://localhost:5000',
  'https://breathewise.ai',
];

const configuredOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : defaultAllowedOrigins;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (tools, testing, curl, mobile apps, same-origin)
      if (!origin) return callback(null, true);

      // Check against allowlist or Vercel deployment domains
      if (
        process.env.NODE_ENV !== 'production' ||
        configuredOrigins.includes(origin) ||
        configuredOrigins.includes('*') ||
        origin.endsWith('.vercel.app') ||
        origin.includes('localhost')
      ) {
        return callback(null, true);
      }

      return callback(new Error('CORS_ORIGIN_DENIED: Cross-Origin request not allowed by security policy.'));
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Test-RateLimit'],
    exposedHeaders: ['X-Request-Id'],
    credentials: true,
    maxAge: 86400,
  })
);

// =========================================================================
// 3. REQUEST BODY SIZE LIMITS (100KB BOUNDARY TO PREVENT DOS)
// =========================================================================
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// =========================================================================
// 4. CORRELATION ID TRACING (X-Request-Id)
// =========================================================================
app.use((req: Request, res: Response, next: NextFunction) => {
  const existingId = req.headers['x-request-id'] as string;
  const requestId = existingId && existingId.trim().length > 0 ? existingId : randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
});

// =========================================================================
// 5. REQUEST TIMEOUT PROTECTION (15 SECONDS)
// =========================================================================
app.use((_req: Request, res: Response, next: NextFunction) => {
  const timeoutMs = 15000;
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      res.status(408).json({
        success: false,
        error: {
          code: 'REQUEST_TIMEOUT',
          message: 'The request took longer than 15 seconds to process and was terminated.',
        },
      });
    }
  }, timeoutMs);

  res.on('finish', () => clearTimeout(timer));
  res.on('close', () => clearTimeout(timer));
  next();
});

// =========================================================================
// 6. STRUCTURED PRODUCTION-SAFE REQUEST LOGGER & TIMING
// =========================================================================
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const requestId = req.headers['x-request-id'] || 'trace-unknown';

  res.on('finish', () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      // Redact potential secrets or tokens from query parameters in logs
      const sanitizedUrl = req.originalUrl.replace(/([?&](token|key|secret|password)=)[^&]*/gi, '$1[REDACTED]');
      console.log(`[HTTP] ${new Date().toISOString()} [${requestId}] ${req.method} ${sanitizedUrl} ${res.statusCode} - ${duration}ms`);
    }
  });

  next();
});

// =========================================================================
// 7. GLOBAL API RATE LIMITING (APPLIED ACROSS ALL /api/v1/* ROUTES)
// =========================================================================
app.use('/api/v1', globalApiRateLimiter);

// =========================================================================
// 8. HEALTH & READINESS PROBE ENDPOINTS
// =========================================================================
app.get(['/api', '/api/v1'], (_req: Request, res: Response) => {
  res.redirect(301, '/api/v1/health');
});

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'operational',
      timestamp: new Date().toISOString(),
      provider: 'Open-Meteo Air Quality & CAMS Reanalysis Engine',
      aiEngine: process.env.GEMINI_API_KEY ? 'Google Gemini API Active' : 'Grounded Atmospheric Engine Active',
      securityProfile: {
        helmetActive: true,
        cspEnforced: true,
        bodyLimitKb: 100,
        rateLimiterActive: true,
      },
      version: '1.0.0',
    },
  });
});

app.get('/api/v1/ready', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ready',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      cacheStats: globalCache.getStats(),
      version: '1.0.0',
    },
  });
});

// =========================================================================
// 9. MOUNT API ROUTES
// =========================================================================
app.use('/api/v1/aqi', aqiRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/routines', routineRoutes);
app.use('/api/v1/indoor-air', indoorAirRoutes);
app.use('/api/v1/impact', impactRoutes);
app.use('/api/v1/family-community', familyCommunityRoutes);
app.use('/api/v1/auth', authRoutes);

// =========================================================================
// 10. 404 NOT FOUND HANDLER
// =========================================================================
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API endpoint was not found on this server.',
    },
  });
});

// =========================================================================
// 11. GLOBAL HARDENED ERROR HANDLER
// =========================================================================
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  // CORS origin rejection
  if (err.message && err.message.includes('CORS_ORIGIN_DENIED')) {
    res.status(403).json({
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Cross-Origin Request blocked by security policy.',
      },
    });
    return;
  }

  // Body parser payload too large (413)
  if (err.type === 'entity.too.large' || err.status === 413) {
    res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds maximum allowed size of 100kb.',
      },
    });
    return;
  }

  const isProd = process.env.NODE_ENV === 'production';
  const statusCode = typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Server Error] [Status ${statusCode}]`, isProd ? err.message : err);
  }

  // Never expose internal stack traces, DB queries, or paths in production
  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message:
        isProd && statusCode === 500
          ? 'An unexpected internal server error occurred. Please try again later.'
          : (err.message || 'An unexpected internal error occurred.'),
    },
  });
});

export default app;
