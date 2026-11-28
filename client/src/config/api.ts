/**
 * API Configuration for BreatheWise AI
 *
 * Production (Vercel Single-Deployment):
 * Defaults to relative path '/api/v1' so frontend and backend run seamlessly
 * under ONE public domain without CORS latency or hardcoded localhost URLs.
 *
 * Local Development:
 * If VITE_API_BASE_URL is explicitly set, it takes priority.
 * Otherwise, in development, it defaults to 'http://localhost:5000/api/v1'.
 */
export const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL ||
  ((import.meta as any).env?.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');
