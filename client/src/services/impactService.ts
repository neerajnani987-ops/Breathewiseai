const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export type VehicleType =
  | 'petrol_car'
  | 'diesel_car'
  | 'hybrid_car'
  | 'suv_petrol'
  | 'suv_diesel'
  | 'two_wheeler'
  | 'auto_rickshaw';

export type AlternativeTransport =
  | 'metro_rail'
  | 'electric_bus'
  | 'cng_bus'
  | 'carpool'
  | 'cycling'
  | 'walking'
  | 'trip_avoided_wfh';

export type ActionCategory =
  | 'transportation'
  | 'household_energy'
  | 'community_action'
  | 'waste_reduction';

export interface TransportCalculationResult {
  distanceKm: number;
  baselineVehicle: VehicleType;
  alternativeTransport: AlternativeTransport;
  baselineCo2eGrams: number;
  alternativeCo2eGrams: number;
  avoidedCo2eKg: number;
  avoidedPm25Grams: number;
  avoidedNoxGrams: number;
  percentCo2eReduction: number;
  percentPm25Reduction: number;
  assumptions: string[];
  emissionFactorSources: {
    dataset: string;
    version: string;
    publishedYear: number;
    authority: string;
  };
  methodologyDistinction: string;
}

export interface EnergyCalculationResult {
  kwhSaved: number;
  deviceType: string;
  gridFactorKgCo2ePerKwh: number;
  avoidedCo2eKg: number;
  coalPoundsEquivalent: number;
  assumptions: string[];
  emissionFactorSources: {
    dataset: string;
    version: string;
    publishedYear: number;
    authority: string;
  };
}

export interface SustainableAction {
  id: string;
  userId: string;
  category: ActionCategory;
  title: string;
  description?: string;
  date: string;
  avoidedCo2eKg: number;
  avoidedPm25Grams: number;
  baselineScenario: string;
  sustainableScenario: string;
  methodology: string;
  details?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface LogSustainableActionPayload {
  category: ActionCategory;
  title: string;
  description?: string;
  date: string;
  transportDetails?: {
    distanceKm: number;
    baselineVehicle: VehicleType;
    alternativeTransport: AlternativeTransport;
    carpoolPassengers?: number;
  };
  energyDetails?: {
    kwhSaved: number;
    deviceType?: string;
  };
  communityDetails?: {
    activityType: 'campaign_pledge' | 'clean_air_rally' | 'tree_care' | 'neighborhood_advocacy' | 'air_haven_host';
    hoursVolunteered?: number;
  };
}

export interface UserSustainabilityGoals {
  weeklyCo2eGoalKg: number;
  weeklyPm25GoalGrams: number;
  weeklyActionsGoalCount: number;
  transportModeTarget: string;
}

export interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  unlockedAt: string;
  isUnlocked: boolean;
  progressPct: number;
}

export interface ImpactDashboardData {
  metrics: {
    totalAvoidedCo2eKg: number;
    totalAvoidedPm25Grams: number;
    totalActionsCount: number;
    transportAvoidedCo2eKg: number;
    energyAvoidedCo2eKg: number;
    communityActionsCount: number;
    sustainabilityScore: number;
    currentStreakDays: number;
  };
  goalProgress: {
    weeklyCo2eTargetKg: number;
    weeklyCo2eActualKg: number;
    weeklyCo2ePercent: number;
    weeklyActionsTarget: number;
    weeklyActionsActual: number;
    weeklyActionsPercent: number;
  };
  charts: {
    dailyTrends: Array<{ date: string; dayLabel: string; avoidedCo2eKg: number; actionsCount: number }>;
    weeklyTrends: Array<{ weekLabel: string; avoidedCo2eKg: number; avoidedPm25Grams: number }>;
    monthlyTrends: Array<{ monthLabel: string; avoidedCo2eKg: number; actionsCount: number }>;
    categoryBreakdown: Array<{ category: string; label: string; count: number; avoidedCo2eKg: number; percentage: number }>;
  };
  recentActions: SustainableAction[];
  achievements: AchievementItem[];
  documentedSources: {
    transport: string;
    electricity: string;
    methodologyNote: string;
  };
}

export interface WeeklyEnvironmentalReport {
  id: string;
  weekRange: string;
  generatedAt: string;
  isAiGenerated: boolean;
  modelUsed: string;
  summaryTitle: string;
  executiveSummary: string;
  headlineMetrics: {
    totalCo2eAvoidedKg: number;
    totalPm25SootAvoidedGrams: number;
    actionsLoggedCount: number;
    cleanCommuteKm: number;
    treesEquivalentAnnualAbsorption: number;
  };
  keyHighlights: string[];
  climateHealthAnalysis: string;
  smartHabitRecommendations: Array<{
    category: string;
    recommendation: string;
    expectedImpact: string;
    difficulty: 'easy' | 'moderate' | 'challenging';
  }>;
  methodologyVerification: string;
}

export const impactService = {
  async getDashboard(): Promise<ImpactDashboardData> {
    const res = await fetch(`${API_BASE_URL}/impact/dashboard`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load impact dashboard.');
    }
    const json = await res.json();
    return json.data;
  },

  async getActions(): Promise<SustainableAction[]> {
    const res = await fetch(`${API_BASE_URL}/impact/actions`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to retrieve actions.');
    }
    const json = await res.json();
    return json.data;
  },

  async logAction(payload: LogSustainableActionPayload): Promise<SustainableAction> {
    const res = await fetch(`${API_BASE_URL}/impact/actions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to log sustainable action.');
    }
    const json = await res.json();
    return json.data;
  },

  async updateAction(actionId: string, payload: LogSustainableActionPayload): Promise<SustainableAction> {
    const res = await fetch(`${API_BASE_URL}/impact/actions/${actionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to update action.');
    }
    const json = await res.json();
    return json.data;
  },

  async deleteAction(actionId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/impact/actions/${actionId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to delete action.');
    }
    return true;
  },

  async calculateTransport(payload: {
    distanceKm: number;
    baselineVehicle: VehicleType;
    alternativeTransport: AlternativeTransport;
    carpoolPassengers?: number;
    frequencyPerWeek?: number;
  }): Promise<TransportCalculationResult> {
    const res = await fetch(`${API_BASE_URL}/impact/calculate-transport`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to calculate transport emissions.');
    }
    const json = await res.json();
    return json.data;
  },

  async calculateEnergy(payload: {
    kwhSaved: number;
    deviceType: string;
  }): Promise<EnergyCalculationResult> {
    const res = await fetch(`${API_BASE_URL}/impact/calculate-energy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to calculate energy emissions.');
    }
    const json = await res.json();
    return json.data;
  },

  async getGoals(): Promise<UserSustainabilityGoals> {
    const res = await fetch(`${API_BASE_URL}/impact/goals`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to fetch goals.');
    }
    const json = await res.json();
    return json.data;
  },

  async updateGoals(goals: UserSustainabilityGoals): Promise<UserSustainabilityGoals> {
    const res = await fetch(`${API_BASE_URL}/impact/goals`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goals),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to update goals.');
    }
    const json = await res.json();
    return json.data;
  },

  async getAchievements(): Promise<AchievementItem[]> {
    const res = await fetch(`${API_BASE_URL}/impact/achievements`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to fetch achievements.');
    }
    const json = await res.json();
    return json.data;
  },

  async getWeeklyReport(): Promise<WeeklyEnvironmentalReport> {
    const res = await fetch(`${API_BASE_URL}/impact/weekly-report`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to generate weekly environmental report.');
    }
    const json = await res.json();
    return json.data;
  },
};
