import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { aqiService } from '../services/aqi.service.js';
import { IEnvironmentalDataProvider } from '../services/providers/IEnvironmentalDataProvider.js';
import { defaultEnvironmentalProvider } from '../services/providers/OpenMeteoProvider.js';
import request from 'supertest';
import app from '../app.js';
import { EnvironmentalSnapshot } from '../types/environmental.types.js';

describe('Environmental Data & AQI Services', () => {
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
      hourly: [
        {
          timestamp: new Date().toISOString(),
          usAqi: 265,
          europeanAqi: 95,
          pm2_5: 215.3,
          pm10: 365.1,
          temperatureC: 18.2,
          windSpeedKph: 3.8,
          isVentilationWindow: false,
        },
      ],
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

  beforeEach(() => {
    aqiService.setProvider(mockProvider);
  });

  afterEach(() => {
    aqiService.setProvider(defaultEnvironmentalProvider);
  });

  describe('Provider Abstraction & Data Integrity', () => {
    it('supports hot-swapping providers dynamically via provider abstraction', () => {
      expect(aqiService.getProviderName()).toBe('Mock Reliable Atmospheric Provider');
    });

    it('returns geocoding suggestions with valid coordinates', async () => {
      const locations = await aqiService.searchLocations('Delhi');
      expect(locations).toBeInstanceOf(Array);
      expect(locations.length).toBe(1);
      expect(locations[0].name).toBe('Delhi');
      expect(locations[0].latitude).toBe(28.6139);
      expect(locations[0].longitude).toBe(77.209);
    });

    it('strictly distinguishes measured pollutant concentrations from calculated AQI indices', async () => {
      const snapshot = await aqiService.getCurrentAirQuality(28.6139, 77.209, 'Delhi', 'India');

      // 1. Measured concentrations
      expect(snapshot.pollutants.pm2_5.value).toBe(215.3);
      expect(snapshot.pollutants.pm2_5.unit).toBe('µg/m³');
      expect(snapshot.pollutants.pm10.value).toBe(365.1);
      expect(snapshot.pollutants.nitrogenDioxide.value).toBe(62.4);

      // 2. Calculated indices (not raw micrograms)
      expect(snapshot.indices.usAqi.value).toBe(265);
      expect(snapshot.indices.usAqi.scaleName).toBe('United States EPA AQI');
      expect(snapshot.indices.europeanAqi.value).toBe(95);
      expect(snapshot.indices.europeanAqi.scaleName).toBe('European Air Quality Index (EAQI)');

      // 3. Provenance flags
      expect(snapshot.provenance.isModelledReanalysis).toBe(true);
      expect(snapshot.provenance.isDirectGroundSensor).toBe(false);
    });

    it('identifies thermal inversion state and meteorological parameters', async () => {
      const snapshot = await aqiService.getCurrentAirQuality(28.6139, 77.209, 'Delhi', 'India');

      expect(snapshot.weather.thermalInversionLikely).toBe(true);
      expect(snapshot.weather.temperatureC).toBe(18.2);
      expect(snapshot.weather.windSpeedKph).toBe(3.8);
    });
  });

  describe('AQI REST Endpoints', () => {
    it('GET /api/v1/aqi/search returns location suggestions', async () => {
      const res = await request(app).get('/api/v1/aqi/search?q=London');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.locations || res.body.data.results).toBeInstanceOf(Array);
      expect((res.body.data.locations || res.body.data.results).length).toBeGreaterThan(0);
    });

    it('GET /api/v1/aqi/current returns snapshot with telemetry', async () => {
      const res = await request(app).get(
        '/api/v1/aqi/current?lat=28.6139&lon=77.209&city=Delhi&country=India'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.indices.usAqi.value).toBe(265);
      expect(res.body.data.pollutants.pm2_5.value).toBe(215.3);
    });

    it('GET /api/v1/aqi/current returns 400 when coordinates are missing', async () => {
      const res = await request(app).get('/api/v1/aqi/current');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
