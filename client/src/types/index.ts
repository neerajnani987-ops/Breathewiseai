export type AqiCategory = 
  | 'Good' 
  | 'Moderate' 
  | 'Unhealthy for Sensitive' 
  | 'Unhealthy' 
  | 'Very Unhealthy' 
  | 'Hazardous';

export interface PollutantDetail {
  value: number;
  unit: string;
  whoLimit: number;
  exceedanceMultiple: number;
  label: string;
}

export interface PollutantMap {
  pm2_5: PollutantDetail;
  pm10: PollutantDetail;
  no2: PollutantDetail;
  so2: PollutantDetail;
  o3: PollutantDetail;
  co: PollutantDetail;
}

export interface WeatherCondition {
  temperatureC: number;
  humidityPct: number;
  windSpeedKph: number;
  windDirection: string;
  thermalInversionLikely: boolean;
  visibilityKm: number;
}

export interface AqiTelemetry {
  locationName: string;
  country: string;
  coordinates: {
    lat: number;
    lon: number;
  };
  lastUpdated: string;
  usAqi: number;
  europeanAqi: number;
  category: AqiCategory;
  primaryPollutant: 'pm2_5' | 'pm10' | 'no2' | 'o3';
  pollutants: PollutantMap;
  weather: WeatherCondition;
  healthAdvisory: {
    general: string;
    vulnerable: string;
    maskRecommendation: string;
    ventilationStatus: 'keep_closed' | 'micro_aerate' | 'open_freely';
  };
  isDesignPreview?: boolean;
}

export interface HourlyForecastPoint {
  time: string;           // e.g. "06:00"
  fullTimestamp: string;
  aqi: number;
  pm2_5: number;
  pm10: number;
  no2: number;
  category: AqiCategory;
  isPeakSmog: boolean;
  isOptimalWindow: boolean;
}

export interface RoutineTask {
  id: string;
  timeSlot: string;            // e.g. "06:30 - 07:30"
  activityType: 'exercise' | 'commute' | 'ventilation' | 'indoor_work' | 'school_run' | 'chores';
  title: string;
  description: string;
  originalBehavior: string;    // e.g. "Outdoor morning jog along main ring road"
  sustainableAlternative: string; // e.g. "Indoor living room circuit workout with HEPA filter active"
  healthImpactReasoning: string;  // Explicit causal mechanism
  communityImpactReasoning: string; // Community emission contribution avoided
  pm25ExposureAvoidedPct: number;
  emissionsAvoidedGrams: number;
  isCompleted: boolean;
}

export interface DailyRoutinePlan {
  id: string;
  date: string;
  cityName: string;
  peakSmogWindow: string;
  bestAirWindow: string;
  tasks: RoutineTask[];
  aggregateMetrics: {
    personalRiskReductionPct: number;
    emissionsAvoidedGrams: number;
    co2eAvoidedKg: number;
    completedTasksCount: number;
    totalTasksCount: number;
  };
}

export interface IndoorHackGuide {
  id: string;
  title: string;
  category: 'purifier' | 'sealing' | 'ventilation' | 'cooking' | 'plants';
  difficulty: 'Immediate' | 'Easy' | 'Moderate';
  estimatedCost: string;
  impactScorePct: number;
  summary: string;
  materialsNeeded: string[];
  steps: string[];
  cautions?: string;
}

export interface IndoorAuditResult {
  roomName: string;
  roomAreaSqM: number;
  outdoorAqi: number;
  estimatedIndoorAqi: number;
  infiltrationRatio: number;
  riskRating: 'Low' | 'Moderate' | 'High' | 'Critical';
  keyContributors: string[];
  suggestedHacks: IndoorHackGuide[];
}

export interface CommunityPledge {
  id: string;
  category: 'anti_idling' | 'mode_shift' | 'biomass_ban' | 'air_shelter' | 'carpool';
  title: string;
  description: string;
  activePledgers: number;
  estimatedMonthlyCo2eKg: number;
  estimatedMonthlyPm25Grams: number;
  isPledgedByUser: boolean;
}

export interface CommunityAggregates {
  totalMembers: number;
  activePledges: number;
  pm25AvoidedKg: number;
  co2eAvoidedMetricTons: number;
  peakExposureHoursShifted: number;
}

export interface UserProfile {
  name: string;
  email: string;
  city: string;
  household: {
    infants: number;
    children: number;
    adults: number;
    seniors: number;
    hasAsthma: boolean;
    hasCardiovascular: boolean;
    isPregnant: boolean;
  };
  residence: {
    type: 'apartment' | 'detached_house' | 'floor_unit';
    cookingFuel: 'induction' | 'piped_gas' | 'lpg' | 'biomass';
    hasPurifier: boolean;
    windowQuality: 'tightly_sealed' | 'standard' | 'drafty';
  };
  commute: {
    mode: 'public_transit' | 'car_solo' | 'carpool' | 'two_wheeler' | 'walking_cycling';
    distanceKm: number;
  };
}

export interface AppNotification {
  id: string;
  type: 'inversion' | 'alert' | 'routine' | 'community';
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  suggestedActions?: string[];
  groundingContext?: {
    aqi: number;
    pm2_5: number;
    windowRecommendation?: string;
  };
}
