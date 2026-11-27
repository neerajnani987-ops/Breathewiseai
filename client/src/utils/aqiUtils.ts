import { AqiCategory } from '../types';

export interface AqiScaleLevel {
  min: number;
  max: number;
  category: AqiCategory;
  colorHex: string;
  badgeBg: string;
  badgeText: string;
  borderHex: string;
  glowClass: string;
  healthDescription: string;
}

export const AQI_LEVELS: AqiScaleLevel[] = [
  {
    min: 0,
    max: 50,
    category: 'Good',
    colorHex: '#10b981',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    borderHex: '#10b981',
    glowClass: 'shadow-glow-emerald',
    healthDescription: 'Air quality is satisfactory and poses little or no risk.',
  },
  {
    min: 51,
    max: 100,
    category: 'Moderate',
    colorHex: '#f59e0b',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    borderHex: '#f59e0b',
    glowClass: 'shadow-glow-amber',
    healthDescription: 'Acceptable; unusually sensitive individuals may experience mild respiratory symptoms.',
  },
  {
    min: 101,
    max: 150,
    category: 'Unhealthy for Sensitive',
    colorHex: '#f97316',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-800',
    borderHex: '#f97316',
    glowClass: 'shadow-glow-amber',
    healthDescription: 'Members of sensitive groups (asthmatics, children, elderly) may experience health effects.',
  },
  {
    min: 151,
    max: 200,
    category: 'Unhealthy',
    colorHex: '#ef4444',
    badgeBg: 'bg-red-50',
    badgeText: 'text-red-800',
    borderHex: '#ef4444',
    glowClass: 'shadow-glow-red',
    healthDescription: 'Everyone may begin to experience health effects; sensitive groups may experience serious effects.',
  },
  {
    min: 201,
    max: 300,
    category: 'Very Unhealthy',
    colorHex: '#9333ea',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800',
    borderHex: '#9333ea',
    glowClass: 'shadow-glow-red',
    healthDescription: 'Health alert: The risk of health effects is increased for everyone in the urban zone.',
  },
  {
    min: 301,
    max: 999,
    category: 'Hazardous',
    colorHex: '#881337',
    badgeBg: 'bg-rose-950',
    badgeText: 'text-rose-100',
    borderHex: '#881337',
    glowClass: 'shadow-glow-red',
    healthDescription: 'Emergency conditions: The entire population is likely to experience severe respiratory irritation and systemic distress.',
  },
];

export function getAqiLevel(aqi: number): AqiScaleLevel {
  const level = AQI_LEVELS.find((l) => aqi >= l.min && aqi <= l.max);
  return level || AQI_LEVELS[AQI_LEVELS.length - 1];
}

export function formatPollutantValue(value: number, unit: string = 'µg/m³'): string {
  return `${value.toFixed(1)} ${unit}`;
}

export function getWhoGuidelineMultiplier(pollutant: 'pm2_5' | 'pm10' | 'no2', value: number): number {
  // WHO 24-hour guidelines:
  // PM2.5: 15 µg/m³
  // PM10: 45 µg/m³
  // NO2: 25 µg/m³
  const thresholds = {
    pm2_5: 15,
    pm10: 45,
    no2: 25,
  };

  const limit = thresholds[pollutant] || 15;
  return Number((value / limit).toFixed(1));
}
