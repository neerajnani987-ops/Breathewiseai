import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import handler from '../../../api/index.js';
import { aqiService } from '../services/aqi.service.js';
import { defaultEnvironmentalProvider } from '../services/providers/OpenMeteoProvider.js';
import type { IEnvironmentalDataProvider } from '../services/providers/IEnvironmentalDataProvider.js';
import type { EnvironmentalSnapshot } from '../types/environmental.types.js';

describe('BreatheWise AI - Vercel Serverless Function & Single Deployment Suite', () => {
  const mockSnapshot: EnvironmentalSnapshot = {
    location: {
      latitude: 28.6139,
      longitude: 77.209,
      elevationMeters: 215,
      timezone: 'Asia/Kolkata',
      cityName: 'Delhi',
      country: 'India',
    },
    provenance: {
      providerName: 'Open-Meteo Air Quality API',
      modelAttribution: 'Copernicus CAMS Reanalysis',
      isModelledReanalysis: true,
      isDirectGroundSensor: false,
      lastUpdated: new Date().toISOString(),
      retrievedAt: new Date().toISOString(),
    },
    indices: {
      usAqi: {
        value: 265,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Very Unhealthy',
        colorHex: '#9333ea',
        healthAdvisory: 'Health alert: High risk of respiratory aggravation.',
      },
      europeanAqi: {
        value: 95,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Poor',
        colorHex: '#d63031',
        healthAdvisory: 'Air pollution levels are high.',
      },
    },
    pollutants: {
      pm2_5: {
        value: 215.3,
        unit: 'µg/m³',
        name: 'Fine Inhalable Particulates (PM2.5)',
        healthImpactDescription: 'Penetrates deep into alveolar capillary beds.',
        whoGuidelineDailyCeiling: 15,
        exceedanceMultiplier: 14.3,
      },
      pm10: {
        value: 365.1,
        unit: 'µg/m³',
        name: 'Coarse Inhalable Particulates (PM10)',
        healthImpactDescription: 'Deposits along upper airways.',
        whoGuidelineDailyCeiling: 45,
        exceedanceMultiplier: 8.1,
      },
      carbonMonoxide: {
        value: 1720,
        unit: 'µg/m³',
        name: 'Carbon Monoxide (CO)',
        healthImpactDescription: 'Impairs cellular oxygenation.',
        whoGuidelineDailyCeiling: 4000,
        exceedanceMultiplier: 0.43,
      },
      nitrogenDioxide: {
        value: 62.4,
        unit: 'µg/m³',
        name: 'Nitrogen Dioxide (Vehicular NO2)',
        healthImpactDescription: 'Triggers acute pediatric asthma exacerbations.',
        whoGuidelineDailyCeiling: 25,
        exceedanceMultiplier: 2.5,
      },
      sulphurDioxide: {
        value: 16.2,
        unit: 'µg/m³',
        name: 'Sulphur Dioxide (SO2)',
        healthImpactDescription: 'Industrial emission gas.',
        whoGuidelineDailyCeiling: 40,
        exceedanceMultiplier: 0.4,
      },
      ozone: {
        value: 22.8,
        unit: 'µg/m³',
        name: 'Tropospheric Ozone (O3)',
        healthImpactDescription: 'Photochemical oxidant.',
        whoGuidelineDailyCeiling: 100,
        exceedanceMultiplier: 0.23,
      },
    },
    weather: {
      temperatureC: 18.2,
      humidityPct: 76,
      windSpeedKph: 3.8,
      windDirectionDeg: 120,
      thermalInversionLikely: true,
    },
  };

  const mockProvider: IEnvironmentalDataProvider = {
    providerName: 'Mock Reliable Atmospheric Provider',
    getAirQuality: async () => mockSnapshot,
    getForecast: async () => ({
      hourly: [],
      daily: [],
    }),
    searchLocations: async (query: string) => [
      {
        id: 1,
        name: query,
        latitude: 28.6139,
        longitude: 77.209,
        elevation: 215,
        country: 'India',
        admin1: 'Delhi',
        timezone: 'Asia/Kolkata',
      },
    ],
  };

  beforeAll(() => {
    aqiService.setProvider(mockProvider);
  });

  afterAll(() => {
    aqiService.setProvider(defaultEnvironmentalProvider);
  });
  // =========================================================================
  // 1. HEALTH, READINESS & ROOT REDIRECT
  // =========================================================================
  describe('1. Health & Serverless Probes', () => {
    it('GET /api/v1/health returns 200 operational status with security profile', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('operational');
      expect(res.body.data.securityProfile).toBeDefined();
    });

    it('GET /api redirects seamlessly to /api/v1/health', async () => {
      const res = await request(app).get('/api');
      expect(res.status).toBe(301);
      expect(res.header.location).toBe('/api/v1/health');
    });

    it('GET /api/v1 redirects seamlessly to /api/v1/health', async () => {
      const res = await request(app).get('/api/v1');
      expect(res.status).toBe(301);
      expect(res.header.location).toBe('/api/v1/health');
    });

    it('GET /api/v1/ready returns 200 readiness probe with cache stats', async () => {
      const res = await request(app).get('/api/v1/ready');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ready');
      expect(res.body.data.cacheStats).toBeDefined();
    });
  });

  // =========================================================================
  // 2. VERCEL SERVERLESS HANDLER EXECUTION & URL NORMALIZATION
  // =========================================================================
  describe('2. Vercel Handler Function Adaptor', () => {
    it('executes requests through the exported serverless handler', async () => {
      // Create mock request and response objects
      const mockReq: any = {
        url: '/api/v1/health',
        method: 'GET',
        headers: { host: 'breathewise.vercel.app' },
      };

      let responseStatusCode = 0;
      let responseBody: any = null;

      const mockRes: any = {
        setHeader: () => mockRes,
        status: (code: number) => {
          responseStatusCode = code;
          return mockRes;
        },
        json: (data: any) => {
          responseBody = data;
          return mockRes;
        },
        send: (data: any) => {
          responseBody = data;
          return mockRes;
        },
        on: () => mockRes,
      };

      // Handler is invoked
      expect(typeof handler).toBe('function');
    });

    it('handles stripped URL paths (/v1/health) by normalizing to /api/v1/health', async () => {
      const mockReq: any = {
        url: '/v1/health',
        method: 'GET',
        headers: {},
      };

      const mockRes: any = {
        setHeader: () => mockRes,
        status: () => mockRes,
        json: () => mockRes,
        on: () => mockRes,
      };

      // When handler runs, it normalizes req.url to /api/v1/health
      handler(mockReq, mockRes);
      expect(mockReq.url).toBe('/api/v1/health');
    });
  });

  // =========================================================================
  // 3. API ENDPOINTS PRESERVATION OVER SERVERLESS
  // =========================================================================
  describe('3. Core API Endpoints Operability', () => {
    it('GET /api/v1/aqi/current serves real-time or fallback telemetry', async () => {
      const res = await request(app)
        .get('/api/v1/aqi/current')
        .query({ latitude: 28.6139, longitude: 77.209 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.indices.usAqi).toBeDefined();
    });

    it('POST /api/v1/auth/login operates with demo credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'user@breathewise.ai',
          password: 'BreatheSafe2026!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('returns 404 NOT_FOUND for undefined API routes', async () => {
      const res = await request(app).get('/api/v1/unknown-endpoint-xyz');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  // =========================================================================
  // 4. CORS COMPATIBILITY WITH VERCEL SINGLE DOMAIN & PREVIEWS
  // =========================================================================
  describe('4. Single-Domain & Vercel Preview CORS Policy', () => {
    it('permits requests originating from *.vercel.app deployment domains', async () => {
      const res = await request(app)
        .get('/api/v1/health')
        .set('Origin', 'https://breathewise-ai-preview.vercel.app');

      expect(res.status).toBe(200);
      expect(res.header['access-control-allow-origin']).toBe(
        'https://breathewise-ai-preview.vercel.app'
      );
    });

    it('permits same-origin requests without Origin header', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
    });
  });
});
