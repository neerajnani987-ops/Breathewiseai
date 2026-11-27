import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
  GeocodingResult,
} from '../types/environmental';

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  metadata?: {
    timestamp: string;
    provider?: string;
  };
  error?: {
    code: string;
    message: string;
    issues?: any[];
  };
}

export const aqiApiService = {
  /**
   * Fetches real-time environmental snapshot from backend Open-Meteo provider
   */
  async getCurrentAirQuality(
    lat: number,
    lon: number,
    city?: string,
    country?: string
  ): Promise<EnvironmentalSnapshot> {
    const params = new URLSearchParams({
      latitude: lat.toString(),
      longitude: lon.toString(),
    });
    if (city) params.append('city', city);
    if (country) params.append('country', country);

    const response = await fetch(`${API_BASE_URL}/aqi/current?${params.toString()}`);
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `HTTP ${response.status}: Failed to fetch live air quality`);
    }

    const json: ApiResponse<EnvironmentalSnapshot> = await response.json();
    return json.data;
  },

  /**
   * Fetches hourly and daily trend forecast
   */
  async getForecast(
    lat: number,
    lon: number,
    days: number = 3
  ): Promise<{
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  }> {
    const params = new URLSearchParams({
      latitude: lat.toString(),
      longitude: lon.toString(),
      days: days.toString(),
    });

    const response = await fetch(`${API_BASE_URL}/aqi/forecast?${params.toString()}`);
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `HTTP ${response.status}: Failed to fetch forecast`);
    }

    const json: ApiResponse<{
      hourly: HourlyForecastItem[];
      daily: DailyForecastSummary[];
    }> = await response.json();
    return json.data;
  },

  /**
   * Searches locations via geocoding service
   */
  async searchLocations(query: string, count: number = 8): Promise<GeocodingResult[]> {
    if (!query || query.trim().length < 2) return [];

    const params = new URLSearchParams({
      query: query.trim(),
      count: count.toString(),
    });

    const response = await fetch(`${API_BASE_URL}/aqi/search?${params.toString()}`);
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `HTTP ${response.status}: Failed to search locations`);
    }

    const json: ApiResponse<{
      query: string;
      count: number;
      results: GeocodingResult[];
    }> = await response.json();
    return json.data.results || [];
  },
};
