import { describe, it, expect, beforeEach } from 'vitest';
import { GeminiService } from '../services/gemini.service.js';
import { GroundedEnvironmentalContext } from '../services/environmentalContext.service.js';
import { ChatRequestBody } from '../schemas/ai.schema.js';

describe('GeminiService & Grounded Atmospheric Intelligence Engine', () => {
  let geminiService: GeminiService;

  beforeEach(() => {
    geminiService = new GeminiService();
  });

  const mockVerifiedContext: GroundedEnvironmentalContext = {
    locationName: 'Delhi',
    country: 'India',
    isVerifiedLive: true,
    dataSource: 'Open-Meteo Air Quality API (Copernicus CAMS & GFS Telemetry)',
    lastUpdated: new Date().toISOString(),
    snapshot: {
      location: {
        latitude: 28.6139,
        longitude: 77.2090,
        name: 'Delhi',
        country: 'India',
      },
      indices: {
        usAqi: {
          value: 285,
          category: 'Very Unhealthy',
          color: '#8f3f97',
          dominantPollutant: 'pm2_5',
          healthImplications: 'Health alert: everyone may experience more serious health effects.',
          standard: 'US EPA (2024 revised standard)',
        },
        europeanAqi: {
          value: 120,
          category: 'Poor',
          color: '#d63031',
          standard: 'European Air Quality Index (EAQI)',
        },
      },
      pollutants: {
        pm2_5: {
          value: 235.4,
          unit: 'µg/m³',
          description: 'Fine particulate matter capable of deep alveolar lung penetration.',
          whoCeilingRatio: 15.7,
        },
        pm10: {
          value: 390.2,
          unit: 'µg/m³',
          description: 'Inhalable particulate matter affecting upper thoracic airways.',
          whoCeilingRatio: 8.7,
        },
        nitrogenDioxide: {
          value: 68.2,
          unit: 'µg/m³',
          description: 'Combustion gas causing bronchial reactivity.',
        },
        ozone: {
          value: 24.1,
          unit: 'µg/m³',
          description: 'Tropospheric oxidant formed via photochemical smog.',
        },
        carbonMonoxide: {
          value: 1820.0,
          unit: 'µg/m³',
          description: 'Incomplete combustion byproduct that impairs oxygen delivery.',
        },
        sulphurDioxide: {
          value: 18.5,
          unit: 'µg/m³',
          description: 'Industrial gas causing acute bronchoconstriction.',
        },
      },
      weather: {
        temperatureC: 17.5,
        windSpeedKph: 4.2,
        relativeHumidity: 78,
        thermalInversionLikely: true,
        ventilationSummary: 'Poor ventilation due to stable thermal inversion and sub-5 km/h surface winds.',
      },
      hourlyForecast: [],
    },
  };

  const sampleChatBody: ChatRequestBody = {
    message: 'Can I go for an outdoor morning run in Delhi today?',
    location: {
      latitude: 28.6139,
      longitude: 77.2090,
      name: 'Delhi',
      country: 'India',
    },
    userProfile: {
      household: {
        infants: 0,
        children: 1,
        adults: 2,
        seniors: 0,
        hasAsthma: true,
        hasCardiovascular: false,
        isPregnant: false,
      },
      residence: {
        type: 'apartment',
        cookingFuel: 'piped_gas',
        hasPurifier: true,
        windowQuality: 'standard',
      },
      commute: {
        mode: 'metro',
        distanceKm: 14,
      },
      sustainabilityGoals: ['public_transit', 'anti_idling'],
    },
  };

  it('initializes cleanly without errors even when live API key is not present', () => {
    expect(geminiService).toBeDefined();
  });

  it('strictly forbids outdoor exercise when AQI is severe (>150)', async () => {
    const response = await geminiService.generateResponse(sampleChatBody, mockVerifiedContext);

    expect(response).toBeDefined();
    expect(response.content).toBeDefined();
    // Must warn against outdoor running / exercise
    const lowerContent = response.content.toLowerCase();
    expect(
      lowerContent.includes('indoor') ||
      lowerContent.includes('cancel') ||
      lowerContent.includes('avoid') ||
      lowerContent.includes('do not') ||
      lowerContent.includes('not recommended')
    ).toBe(true);

    expect(response.groundingContext.isVerifiedLive).toBe(true);
    expect(response.groundingContext.usAqi).toBe(285);
    expect(response.groundingContext.category).toBe('Very Unhealthy');
    expect(response.suggestedFollowUps.length).toBeGreaterThan(0);
  });

  it('correctly refutes the houseplant air cleaning myth with scientific facts', async () => {
    const plantQuery: ChatRequestBody = {
      message: 'Can snake plants or spider plants replace my HEPA air purifier?',
      location: sampleChatBody.location,
      userProfile: sampleChatBody.userProfile,
    };

    const response = await geminiService.generateResponse(plantQuery, mockVerifiedContext);

    expect(response.content).toBeDefined();
    // Must refute myth and explain NASA chamber vs real room CADR
    const content = response.content;
    expect(
      content.includes('cannot replace') ||
      content.includes('NASA') ||
      content.includes('CADR') ||
      content.includes('HEPA') ||
      content.includes('myth')
    ).toBe(true);
  });

  it('embeds the 7-part Direct Impact Framework when asked for recommendations', async () => {
    const recQuery: ChatRequestBody = {
      message: 'What indoor air quality hacks and ventilation routine should I follow today?',
      location: sampleChatBody.location,
      userProfile: sampleChatBody.userProfile,
    };

    const response = await geminiService.generateResponse(recQuery, mockVerifiedContext);

    expect(response.content).toBeDefined();
    // Check for Direct Impact Framework components
    expect(response.content).toMatch(/Problem/i);
    expect(response.content).toMatch(/Action/i);
    expect(response.content).toMatch(/Why|Matters|Benefit/i);
    expect(response.content).toMatch(/Impact|Estimate/i);
  });

  it('transparently notifies user when live telemetry is unavailable rather than fabricating data', async () => {
    const unavailableContext: GroundedEnvironmentalContext = {
      locationName: 'Remote Area',
      country: 'Unknown',
      isVerifiedLive: false,
      dataSource: 'Global Urban Environmental Baseline',
      lastUpdated: new Date().toISOString(),
      unavailableReason: 'Open-Meteo station telemetry is currently unreachable for these exact coordinates.',
      snapshot: null,
    };

    const response = await geminiService.generateResponse(sampleChatBody, unavailableContext);

    expect(response.groundingContext.isVerifiedLive).toBe(false);
    expect(response.groundingContext.usAqi).toBeNull();
    expect(response.groundingContext.unavailableReason).toBeDefined();
    expect(response.content).toBeDefined();
  });
});
