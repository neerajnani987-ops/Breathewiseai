import { IEnvironmentalDataProvider } from './providers/IEnvironmentalDataProvider.js';
import { defaultEnvironmentalProvider } from './providers/OpenMeteoProvider.js';
import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
  GeocodingResult,
} from '../types/environmental.types.js';

export class AqiService {
  private provider: IEnvironmentalDataProvider;

  constructor(provider: IEnvironmentalDataProvider = defaultEnvironmentalProvider) {
    this.provider = provider;
  }

  /**
   * Allows hot-swapping or registering an alternative trusted provider
   * (e.g. CPCB Central Pollution Control Board, AirNow, WAQI)
   */
  public setProvider(provider: IEnvironmentalDataProvider): void {
    this.provider = provider;
  }

  public getProviderName(): string {
    return this.provider.providerName;
  }

  public async getCurrentAirQuality(
    lat: number,
    lon: number,
    city?: string,
    country?: string
  ): Promise<EnvironmentalSnapshot> {
    return this.provider.getAirQuality(lat, lon, city, country);
  }

  public async getSnapshot(
    lat: number,
    lon: number,
    city?: string,
    country?: string
  ): Promise<EnvironmentalSnapshot> {
    return this.getCurrentAirQuality(lat, lon, city, country);
  }

  public async getForecast(
    lat: number,
    lon: number,
    days: number = 3
  ): Promise<{
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  }> {
    return this.provider.getForecast(lat, lon, days);
  }

  public async searchLocations(query: string, count: number = 8): Promise<GeocodingResult[]> {
    return this.provider.searchLocations(query, count);
  }
}

export const aqiService = new AqiService();
