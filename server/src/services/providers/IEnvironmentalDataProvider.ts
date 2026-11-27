import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
  GeocodingResult,
} from '../../types/environmental.types.js';

export interface IEnvironmentalDataProvider {
  readonly providerName: string;

  getAirQuality(
    lat: number,
    lon: number,
    cityName?: string,
    country?: string
  ): Promise<EnvironmentalSnapshot>;

  getForecast(
    lat: number,
    lon: number,
    days?: number
  ): Promise<{
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  }>;

  searchLocations(query: string, count?: number): Promise<GeocodingResult[]>;
}
