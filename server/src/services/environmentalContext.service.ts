import { aqiService } from './aqi.service.js';
import { EnvironmentalSnapshot, HourlyForecastItem } from '../types/environmental.types.js';

export interface GroundedEnvironmentalContext {
  isVerifiedLive: boolean;
  unavailableReason?: string;
  locationName: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  dataSource: string;
  lastUpdated: string;
  snapshot: EnvironmentalSnapshot | null;
  hourlyForecast: HourlyForecastItem[];
  summaryText: string;
}

export class EnvironmentalContextService {
  /**
   * Retrieves verified environmental data from trusted provider (Open-Meteo)
   * on the server side. Never trusts client-submitted AQI readings as factual.
   */
  public async getVerifiedContext(
    latitude?: number,
    longitude?: number,
    cityName?: string,
    country?: string
  ): Promise<GroundedEnvironmentalContext> {
    // If coordinates are missing or invalid, return unverified context
    if (latitude === undefined || longitude === undefined || isNaN(latitude) || isNaN(longitude)) {
      return {
        isVerifiedLive: false,
        unavailableReason: 'Valid coordinates were not supplied. Guidance is based on general seasonal urban pollution principles.',
        locationName: cityName || 'Unspecified Location',
        country: country || '',
        coordinates: { latitude: 0, longitude: 0 },
        dataSource: 'General Urban Air Quality Baseline',
        lastUpdated: new Date().toISOString(),
        snapshot: null,
        hourlyForecast: [],
        summaryText: 'Live telemetry unavailable: Recommendations reflect general environmental health guidance.',
      };
    }

    try {
      // Ingest live air quality and forecast directly from server-side aqiService
      const [snapshot, forecastData] = await Promise.all([
        aqiService.getCurrentAirQuality(latitude, longitude, cityName, country),
        aqiService.getForecast(latitude, longitude, 2).catch(() => ({ hourly: [], daily: [] })),
      ]);

      const usAqi = snapshot.indices.usAqi.value;
      const aqiCat = snapshot.indices.usAqi.category;
      const pm25 = snapshot.pollutants.pm2_5.value;
      const pm10 = snapshot.pollutants.pm10.value;
      const no2 = snapshot.pollutants.nitrogenDioxide.value;
      const inversion = snapshot.weather.thermalInversionLikely ? 'Active Surface Thermal Inversion' : 'Normal convective boundary';

      const summaryText = `Verified Live Data (${snapshot.provenance.providerName}): US EPA AQI is ${usAqi ?? 'N/A'} (${aqiCat}), PM2.5: ${pm25 ?? 'N/A'} µg/m³, PM10: ${pm10 ?? 'N/A'} µg/m³, NO2: ${no2 ?? 'N/A'} µg/m³. Boundary State: ${inversion}.`;

      return {
        isVerifiedLive: true,
        locationName: cityName || snapshot.location.cityName || 'Local Monitoring Grid',
        country: country || snapshot.location.country || '',
        coordinates: { latitude, longitude },
        dataSource: `${snapshot.provenance.providerName} / ${snapshot.provenance.modelAttribution}`,
        lastUpdated: snapshot.provenance.lastUpdated,
        snapshot,
        hourlyForecast: forecastData.hourly.slice(0, 24),
        summaryText,
      };
    } catch (err: any) {
      console.warn('[EnvironmentalContextService] Failed to ingest live telemetry:', err.message);
      return {
        isVerifiedLive: false,
        unavailableReason: `Live telemetry provider temporarily unreachable (${err.message || 'Network error'}). Recommendations are based on general atmospheric guidance rather than current local readings.`,
        locationName: cityName || 'Selected Location',
        country: country || '',
        coordinates: { latitude, longitude },
        dataSource: 'Fallback Baseline (Live Provider Offline)',
        lastUpdated: new Date().toISOString(),
        snapshot: null,
        hourlyForecast: [],
        summaryText: 'Live telemetry offline: Recommendations reflect general seasonal air quality protection measures.',
      };
    }
  }
}

export const environmentalContextService = new EnvironmentalContextService();
