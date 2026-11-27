import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { validateEnvironment } from './utils/envValidator.js';

const config = validateEnvironment();
const PORT = config.port;

const server = app.listen(PORT, () => {
  console.log(`
=====================================================
🍃 BreatheWise AI — Environmental Intelligence Server
=====================================================
⚡ Status: Listening on http://localhost:${PORT}
🌐 API Prefix: http://localhost:${PORT}/api/v1
🛰️ Environmental Provider: Open-Meteo Air Quality API
📡 Health: http://localhost:${PORT}/api/v1/health
=====================================================
`);
});

// Graceful shutdown handling for container platforms (Render, Cloud Run, Docker)
const handleShutdown = (signal: string) => {
  console.log(`[Process] Received ${signal}. Starting graceful shutdown...`);
  server.close(() => {
    console.log('[Process] HTTP server closed cleanly. Exiting process.');
    process.exit(0);
  });

  // Force close after 10s if connections remain open
  setTimeout(() => {
    console.error('[Process] Forcing shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
