export interface PollutantMeasurement {
  value: number | null;
  unit: string;
  whoLimit: number;
  exceedanceMultiple: number | null;
  label: string;
  status: 'measured' | 'unavailable';
  biologicalNote: string;
}

export interface AqiIndexDetail {
  value: number | null;
  scaleName: string;
  scaleRange: string;
  category: 'Good' | 'Moderate' | 'Unhealthy for Sensitive' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous' | 'Unknown';
  colorHex: string;
  dominantPollutant?: string;
  healthAdvisory: string;
}

export interface EnvironmentalSnapshot {
  location: {
    latitude: number;
    longitude: number;
    elevationMeters?: number;
    timezone: string;
    cityName?: string;
    country?: string;
  };
  provenance: {
    providerName: string;
    modelAttribution: string;
    isModelledReanalysis: boolean;
    isDirectGroundSensor: boolean;
    lastUpdated: string;
    retrievedAt: string;
    isCached?: boolean;
    cacheAgeSeconds?: number;
    cachedAt?: string;
  };
  indices: {
    usAqi: AqiIndexDetail;
    europeanAqi: AqiIndexDetail;
  };
  pollutants: {
    pm2_5: PollutantMeasurement;
    pm10: PollutantMeasurement;
    carbonMonoxide: PollutantMeasurement;
    nitrogenDioxide: PollutantMeasurement;
    sulphurDioxide: PollutantMeasurement;
    ozone: PollutantMeasurement;
  };
  weather: {
    temperatureC: number | null;
    humidityPct: number | null;
    windSpeedKph: number | null;
    windDirectionDeg: number | null;
    thermalInversionLikely: boolean;
  };
}

export interface HourlyForecastItem {
  time: string;           // ISO 8601 string
  displayTime: string;    // HH:mm
  date: string;           // YYYY-MM-DD
  usAqi: number | null;
  europeanAqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  nitrogenDioxide: number | null;
  ozone: number | null;
  carbonMonoxide: number | null;
  sulphurDioxide: number | null;
  category: string;
  isPeakSmog: boolean;
  isOptimalWindow: boolean;
}

export interface DailyForecastSummary {
  date: string;
  avgAqi: number;
  maxAqi: number;
  minAqi: number;
  avgPm25: number;
  primaryPollutant: string;
  category: string;
  peakHour: string;
  optimalHour: string;
}

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  countryCode?: string;
  admin1?: string;
  timezone?: string;
}
