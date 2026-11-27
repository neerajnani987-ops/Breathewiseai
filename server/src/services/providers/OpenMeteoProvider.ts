import axios from 'axios';
import { IEnvironmentalDataProvider } from './IEnvironmentalDataProvider.js';
import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
  GeocodingResult,
  PollutantMeasurement,
  AqiIndexDetail,
} from '../../types/environmental.types.js';
import { globalCache } from '../../utils/cache.js';

export class OpenMeteoProvider implements IEnvironmentalDataProvider {
  public readonly providerName = 'Open-Meteo Air Quality API';
  private readonly airQualityBaseUrl = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  private readonly weatherBaseUrl = 'https://api.open-meteo.com/v1/forecast';
  private readonly geocodingBaseUrl = 'https://geocoding-api.open-meteo.com/v1/search';
  private readonly requestTimeoutMs = 8000;
  private readonly cacheTtlSeconds = 900; // 15 minutes

  /**
   * Helper to categorize US EPA AQI (0 - 500)
   */
  private categorizeUsAqi(value: number | null): AqiIndexDetail {
    if (value === null || isNaN(value)) {
      return {
        value: null,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Unknown',
        colorHex: '#9ca3af',
        healthAdvisory: 'Air quality index calculation is currently unavailable for this coordinate grid.',
      };
    }

    if (value <= 50) {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Good',
        colorHex: '#10b981',
        healthAdvisory: 'Air quality is satisfactory and poses little or no health risk.',
      };
    } else if (value <= 100) {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Moderate',
        colorHex: '#f59e0b',
        healthAdvisory: 'Acceptable; unusually sensitive individuals may experience slight respiratory irritation.',
      };
    } else if (value <= 150) {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Unhealthy for Sensitive',
        colorHex: '#f97316',
        healthAdvisory: 'Sensitive groups (infants, asthmatics, seniors) should reduce prolonged outdoor exertion.',
      };
    } else if (value <= 200) {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Unhealthy',
        colorHex: '#ef4444',
        healthAdvisory: 'Everyone may begin to experience health effects; sensitive groups may experience serious effects.',
      };
    } else if (value <= 300) {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Very Unhealthy',
        colorHex: '#9333ea',
        healthAdvisory: 'Health alert: High risk of respiratory aggravation and cardiovascular distress for everyone.',
      };
    } else {
      return {
        value,
        scaleName: 'United States EPA AQI',
        scaleRange: '0 – 500',
        category: 'Hazardous',
        colorHex: '#881337',
        healthAdvisory: 'Emergency conditions: Atmospheric stagnation. Entire population must avoid all outdoor physical activity.',
      };
    }
  }

  /**
   * Helper to categorize European EAQI (0 - 100+)
   */
  private categorizeEuropeanAqi(value: number | null): AqiIndexDetail {
    if (value === null || isNaN(value)) {
      return {
        value: null,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Unknown',
        colorHex: '#9ca3af',
        healthAdvisory: 'EAQI calculation unavailable.',
      };
    }

    if (value <= 20) {
      return {
        value,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Good',
        colorHex: '#10b981',
        healthAdvisory: 'Good air quality according to EU standards.',
      };
    } else if (value <= 40) {
      return {
        value,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Moderate',
        colorHex: '#f59e0b',
        healthAdvisory: 'Fair air quality.',
      };
    } else if (value <= 60) {
      return {
        value,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Unhealthy for Sensitive',
        colorHex: '#f97316',
        healthAdvisory: 'Moderate pollution levels according to EU standards.',
      };
    } else if (value <= 80) {
      return {
        value,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Unhealthy',
        colorHex: '#ef4444',
        healthAdvisory: 'Poor air quality.',
      };
    } else {
      return {
        value,
        scaleName: 'European Air Quality Index (EAQI)',
        scaleRange: '0 – 100+',
        category: 'Hazardous',
        colorHex: '#881337',
        healthAdvisory: 'Very poor air quality according to EU standards.',
      };
    }
  }

  private buildPollutant(
    value: number | undefined | null,
    unit: string,
    whoLimit: number,
    label: string,
    biologicalNote: string
  ): PollutantMeasurement {
    if (value === undefined || value === null || isNaN(value)) {
      return {
        value: null,
        unit,
        whoLimit,
        exceedanceMultiple: null,
        label,
        status: 'unavailable',
        biologicalNote,
      };
    }

    const roundedVal = Number(value.toFixed(1));
    const exceedance = Number((roundedVal / whoLimit).toFixed(1));

    return {
      value: roundedVal,
      unit,
      whoLimit,
      exceedanceMultiple: exceedance,
      label,
      status: 'measured',
      biologicalNote,
    };
  }

  public async getAirQuality(
    lat: number,
    lon: number,
    cityName?: string,
    country?: string
  ): Promise<EnvironmentalSnapshot> {
    const cacheKey = globalCache.generateCoordKey('aqi_current', lat, lon);
    const lookup = globalCache.getWithMetadata<EnvironmentalSnapshot>(cacheKey);
    if (lookup.isHit && lookup.data) {
      return {
        ...lookup.data,
        provenance: {
          ...lookup.data.provenance,
          isCached: true,
          cacheAgeSeconds: lookup.ageSeconds,
          cachedAt: lookup.cachedAt,
        },
      };
    }

    return globalCache.deduplicate(cacheKey, async () => {
      const cachedInside = globalCache.getWithMetadata<EnvironmentalSnapshot>(cacheKey);
      if (cachedInside.isHit && cachedInside.data) {
        return {
          ...cachedInside.data,
          provenance: {
            ...cachedInside.data.provenance,
            isCached: true,
            cacheAgeSeconds: cachedInside.ageSeconds,
            cachedAt: cachedInside.cachedAt,
          },
        };
      }

    try {
      // Parallel fetch: Air Quality + Surface Meteorology
      const [aqiRes, weatherRes] = await Promise.all([
        axios.get(this.airQualityBaseUrl, {
          params: {
            latitude: lat,
            longitude: lon,
            current: 'european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
            timezone: 'auto',
          },
          timeout: this.requestTimeoutMs,
        }),
        axios.get(this.weatherBaseUrl, {
          params: {
            latitude: lat,
            longitude: lon,
            current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
            timezone: 'auto',
          },
          timeout: this.requestTimeoutMs,
        }).catch(() => ({ data: { current: {} } })), // Non-fatal if weather endpoint fails
      ]);

      const currentAqi = aqiRes.data.current || {};
      const currentWeather = weatherRes.data?.current || {};

      const tempC = currentWeather.temperature_2m ?? null;
      const humidity = currentWeather.relative_humidity_2m ?? null;
      const windSpeed = currentWeather.wind_speed_10m ?? null;
      const windDir = currentWeather.wind_direction_10m ?? null;

      // Inversion heuristic: light surface wind (< 5 km/h), high humidity (> 65%), cool temperature
      const thermalInversion =
        windSpeed !== null && windSpeed < 6.0 && humidity !== null && humidity > 65;

      const snapshot: EnvironmentalSnapshot = {
        location: {
          latitude: aqiRes.data.latitude ?? lat,
          longitude: aqiRes.data.longitude ?? lon,
          elevationMeters: aqiRes.data.elevation,
          timezone: aqiRes.data.timezone || 'auto',
          cityName: cityName || 'Selected Location',
          country: country || '',
        },
        provenance: {
          providerName: 'Open-Meteo Air Quality API',
          modelAttribution: 'Copernicus Atmosphere Monitoring Service (CAMS) Global & Regional Atmospheric Models',
          isModelledReanalysis: true,
          isDirectGroundSensor: false,
          lastUpdated: currentAqi.time || new Date().toISOString(),
          retrievedAt: new Date().toISOString(),
        },
        indices: {
          usAqi: this.categorizeUsAqi(currentAqi.us_aqi ?? null),
          europeanAqi: this.categorizeEuropeanAqi(currentAqi.european_aqi ?? null),
        },
        pollutants: {
          pm2_5: this.buildPollutant(
            currentAqi.pm2_5,
            'µg/m³',
            15,
            'Fine Inhalable Particulates (PM2.5)',
            'Penetrates alveolar pulmonary tissue and systemic circulation. Main driver of winter smog cardiovascular damage.'
          ),
          pm10: this.buildPollutant(
            currentAqi.pm10,
            'µg/m³',
            45,
            'Coarse Inhalable Particulates (PM10)',
            'Deposits along upper bronchial airways and trachea; causes cough and throat inflammation.'
          ),
          carbonMonoxide: this.buildPollutant(
            currentAqi.carbon_monoxide,
            'µg/m³',
            4000,
            'Carbon Monoxide (CO)',
            'Incomplete fuel/biomass combustion gas that binds to blood hemoglobin, reducing oxygen transport.'
          ),
          nitrogenDioxide: this.buildPollutant(
            currentAqi.nitrogen_dioxide,
            'µg/m³',
            25,
            'Nitrogen Dioxide (Vehicular NO2)',
            'Combustion emissions from vehicle idling and traffic; triggers acute pediatric asthma exacerbations.'
          ),
          sulphurDioxide: this.buildPollutant(
            currentAqi.sulphur_dioxide,
            'µg/m³',
            40,
            'Sulphur Dioxide (SO2)',
            'Emitted by diesel engines and coal burning; irritates lining of nose, throat, and lungs.'
          ),
          ozone: this.buildPollutant(
            currentAqi.ozone,
            'µg/m³',
            100,
            'Tropospheric Ozone (O3)',
            'Secondary photochemical oxidant forming in warm sunlight; causes chest tightness and airway constriction.'
          ),
        },
        weather: {
          temperatureC: tempC,
          humidityPct: humidity,
          windSpeedKph: windSpeed,
          windDirectionDeg: windDir,
          thermalInversionLikely: thermalInversion,
        },
      };

      const nowIso = new Date().toISOString();
      snapshot.provenance.isCached = false;
      snapshot.provenance.cacheAgeSeconds = 0;
      snapshot.provenance.cachedAt = nowIso;
      globalCache.set(cacheKey, snapshot, this.cacheTtlSeconds);
      return snapshot;
    } catch (err: any) {
      throw new Error(`Open-Meteo Air Quality ingestion failed: ${err.message || 'Unknown network error'}`);
    }
  });
}

  public async getForecast(
    lat: number,
    lon: number,
    days: number = 3
  ): Promise<{
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  }> {
    const cacheKey = globalCache.generateCoordKey(`aqi_forecast_${days}d`, lat, lon);
    const cached = globalCache.get<{ hourly: HourlyForecastItem[]; daily: DailyForecastSummary[] }>(cacheKey);
    if (cached) {
      return cached;
    }

    return globalCache.deduplicate(cacheKey, async () => {
      const cachedInside = globalCache.get<{ hourly: HourlyForecastItem[]; daily: DailyForecastSummary[] }>(cacheKey);
      if (cachedInside) return cachedInside;

      try {
      const res = await axios.get(this.airQualityBaseUrl, {
        params: {
          latitude: lat,
          longitude: lon,
          hourly: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi',
          forecast_days: Math.min(Math.max(days, 1), 5),
          timezone: 'auto',
        },
        timeout: this.requestTimeoutMs,
      });

      const hourlyRaw = res.data.hourly || {};
      const times: string[] = hourlyRaw.time || [];
      const usAqis: (number | null)[] = hourlyRaw.us_aqi || [];
      const euAqis: (number | null)[] = hourlyRaw.european_aqi || [];
      const pm25s: (number | null)[] = hourlyRaw.pm2_5 || [];
      const pm10s: (number | null)[] = hourlyRaw.pm10 || [];
      const no2s: (number | null)[] = hourlyRaw.nitrogen_dioxide || [];
      const o3s: (number | null)[] = hourlyRaw.ozone || [];
      const cos: (number | null)[] = hourlyRaw.carbon_monoxide || [];
      const so2s: (number | null)[] = hourlyRaw.sulphur_dioxide || [];

      const hourly: HourlyForecastItem[] = [];
      const dailyMap = new Map<string, { aqiSum: number; count: number; maxAqi: number; minAqi: number; pm25Sum: number; peakHour: string; optimalHour: string; minHourAqi: number }>();

      for (let i = 0; i < times.length; i++) {
        const timeStr = times[i];
        const datePart = timeStr.split('T')[0];
        const hourPart = timeStr.split('T')[1] || '';
        const aqiVal = usAqis[i] ?? null;
        const hourNum = parseInt(hourPart.split(':')[0], 10);

        // Inversion peak: early morning 6 - 9 AM
        const isPeak = hourNum >= 6 && hourNum <= 9 && (aqiVal !== null && aqiVal > 150);
        // Optimal solar convective trough: 1 - 3 PM
        const isOptimal = hourNum >= 13 && hourNum <= 15;

        const cat = aqiVal ? this.categorizeUsAqi(aqiVal).category : 'Unknown';

        hourly.push({
          time: timeStr,
          displayTime: hourPart.substring(0, 5),
          date: datePart,
          usAqi: aqiVal,
          europeanAqi: euAqis[i] ?? null,
          pm2_5: pm25s[i] ? Number(pm25s[i]!.toFixed(1)) : null,
          pm10: pm10s[i] ? Number(pm10s[i]!.toFixed(1)) : null,
          nitrogenDioxide: no2s[i] ? Number(no2s[i]!.toFixed(1)) : null,
          ozone: o3s[i] ? Number(o3s[i]!.toFixed(1)) : null,
          carbonMonoxide: cos[i] ? Number(cos[i]!.toFixed(1)) : null,
          sulphurDioxide: so2s[i] ? Number(so2s[i]!.toFixed(1)) : null,
          category: cat,
          isPeakSmog: isPeak,
          isOptimalWindow: isOptimal,
        });

        // Accumulate daily stats
        if (aqiVal !== null) {
          if (!dailyMap.has(datePart)) {
            dailyMap.set(datePart, {
              aqiSum: aqiVal,
              count: 1,
              maxAqi: aqiVal,
              minAqi: aqiVal,
              pm25Sum: pm25s[i] || 0,
              peakHour: hourPart.substring(0, 5),
              optimalHour: hourPart.substring(0, 5),
              minHourAqi: aqiVal,
            });
          } else {
            const entry = dailyMap.get(datePart)!;
            entry.aqiSum += aqiVal;
            entry.count += 1;
            entry.pm25Sum += pm25s[i] || 0;
            if (aqiVal > entry.maxAqi) {
              entry.maxAqi = aqiVal;
              entry.peakHour = hourPart.substring(0, 5);
            }
            if (aqiVal < entry.minHourAqi) {
              entry.minHourAqi = aqiVal;
              entry.optimalHour = hourPart.substring(0, 5);
            }
          }
        }
      }

      const daily: DailyForecastSummary[] = Array.from(dailyMap.entries()).map(([date, stat]) => {
        const avg = Math.round(stat.aqiSum / stat.count);
        return {
          date,
          avgAqi: avg,
          maxAqi: stat.maxAqi,
          minAqi: stat.minHourAqi,
          avgPm25: Number((stat.pm25Sum / stat.count).toFixed(1)),
          primaryPollutant: 'PM2.5',
          category: this.categorizeUsAqi(avg).category,
          peakHour: stat.peakHour,
          optimalHour: stat.optimalHour,
        };
      });

      const result = { hourly, daily };
      globalCache.set(cacheKey, result, this.cacheTtlSeconds);
      return result;
    } catch (err: any) {
      throw new Error(`Open-Meteo Forecast ingestion failed: ${err.message || 'Unknown network error'}`);
    }
  });
}

  public async searchLocations(query: string, count: number = 8): Promise<GeocodingResult[]> {
    if (!query || query.trim().length < 2) return [];

    const cacheKey = `geo:${query.trim().toLowerCase()}_${count}`;
    const cached = globalCache.get<GeocodingResult[]>(cacheKey);
    if (cached) {
      return cached;
    }

    return globalCache.deduplicate(cacheKey, async () => {
      const cachedInside = globalCache.get<GeocodingResult[]>(cacheKey);
      if (cachedInside) return cachedInside;

      try {
      const res = await axios.get(this.geocodingBaseUrl, {
        params: {
          name: query.trim(),
          count,
          language: 'en',
          format: 'json',
        },
        timeout: this.requestTimeoutMs,
      });

      const rawResults = res.data.results || [];
      const results: GeocodingResult[] = rawResults.map((item: any) => ({
        id: item.id,
        name: item.name,
        latitude: item.latitude,
        longitude: item.longitude,
        country: item.country || '',
        countryCode: item.country_code,
        admin1: item.admin1,
        timezone: item.timezone,
      }));

      globalCache.set(cacheKey, results, 3600); // 1 hour TTL for geocoding
      return results;
    } catch (err: any) {
      throw new Error(`Geocoding search failed: ${err.message || 'Network error'}`);
    }
    });
  }
}

export const defaultEnvironmentalProvider: IEnvironmentalDataProvider = new OpenMeteoProvider();
