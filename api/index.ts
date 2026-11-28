import type { VercelRequest, VercelResponse } from '@vercel/node';
import app from '../server/src/app.js';

/**
 * Vercel Serverless Function Entry Point for BreatheWise AI
 * Adapts the Express application into a serverless request handler.
 * Preserves all /api/v1 routes, middleware, security headers, rate limiting, and controllers.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  // Normalize URL path if serverless router passes stripped path
  if (req.url) {
    if (req.url.startsWith('/v1')) {
      req.url = `/api${req.url}`;
    } else if (!req.url.startsWith('/api')) {
      req.url = `/api/v1${req.url.startsWith('/') ? req.url : '/' + req.url}`;
    }
  }
  return (app as any)(req, res);
}
