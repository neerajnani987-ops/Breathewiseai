/**
 * Server Environment Configuration Validator
 * Verifies required and optional variables at server startup without exposing secret values.
 */

export interface ValidatedConfig {
  port: number;
  nodeEnv: string;
  hasGeminiKey: boolean;
  allowedOrigins: string[];
}

export function validateEnvironment(): ValidatedConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const rawPort = process.env.PORT || '5000';
  const port = parseInt(rawPort, 10);

  if (isNaN(port) || port <= 0 || port > 65535) {
    console.warn(`[Config Warning] Invalid PORT "${rawPort}" provided. Defaulting to 5000.`);
  }

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const hasGeminiKey = Boolean(geminiKey && geminiKey.trim().length > 5 && !geminiKey.includes('your_gemini_api_key'));

  const defaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'https://breathewise.ai',
  ];

  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : defaultOrigins;

  console.log(`[Config Audit] Environment: ${nodeEnv}`);
  console.log(`[Config Audit] Port: ${isNaN(port) ? 5000 : port}`);
  console.log(`[Config Audit] Gemini GenAI Key: ${hasGeminiKey ? 'Configured (Active)' : 'Not Set (Operating in Grounded Atmospheric Rules Mode)'}`);
  console.log(`[Config Audit] CORS Allowed Origins: ${allowedOrigins.length} domain(s) permitted`);

  return {
    port: isNaN(port) ? 5000 : port,
    nodeEnv,
    hasGeminiKey,
    allowedOrigins,
  };
}
