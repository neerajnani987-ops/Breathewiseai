const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface RoutineActivity {
  id: string;
  section: 'morning' | 'commute' | 'afternoon' | 'evening' | 'night';
  title: string;
  recommendedTime: string;
  description: string;
  pollutionReason: string;
  recommendedAction: string;
  expectedBenefit: string;
  alternativeActivity: string;
  estimatedImpact: string;
  priority: 'high' | 'medium' | 'low';
  isCompleted: boolean;
  isSkipped: boolean;
  isSaved: boolean;
  completedAt?: string;
}

export interface SmartComparison {
  originalRoutineSummary: string;
  cleanerRoutineSummary: string;
  vehicleTripsAvoided: number;
  emissionsAvoidedGrams: number;
  co2eAvoidedKg: number;
  exposureReductionPct: number;
  assumptions: string[];
  methodologyNote: string;
}

export interface DailyRoutinePlan {
  id: string;
  userId: string;
  date: string;
  cityName: string;
  country: string;
  currentAqi: number | null;
  aqiCategory: string;
  pm2_5: number | null;
  isVerifiedTelemetry: boolean;
  peakInversionWindow: string;
  optimalVentilationWindow: string;
  activities: RoutineActivity[];
  smartComparison: SmartComparison;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineProgress {
  userId: string;
  date: string;
  totalActivities: number;
  completedActivityIds: string[];
  skippedActivityIds: string[];
  sustainableHabitsCompleted: number;
  completionRatePct: number;
  estimatedPm25GramsAvoided: number;
  updatedAt: string;
}

export interface WeeklyProgressData {
  dailyHistory: RoutineProgress[];
  weeklyAverageCompletionPct: number;
  totalCompletedCount: number;
  totalEmissionsAvoidedGrams: number;
}

export interface UserRoutinePreferences {
  location: {
    cityName: string;
    latitude: number;
    longitude: number;
    country: string;
  };
  workSchedule: {
    startTime: string;
    endTime: string;
    isWorkFromHome: boolean;
  };
  wakeTime: string;
  sleepTime: string;
  commuteMethod: 'car_solo' | 'carpool' | 'public_transit' | 'two_wheeler' | 'walking_cycling' | 'none';
  commuteDistanceKm: number;
  outdoorPreferences: string[];
  householdActivities: string[];
  familyProfile: {
    infants: number;
    children: number;
    adults: number;
    seniors: number;
    hasAsthma: boolean;
    hasCardiovascular: boolean;
    isPregnant: boolean;
  };
  sustainabilityGoals: string[];
}

export const routineApiService = {
  getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('bw_auth_token') || 'demo_user_breathewise';
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  },

  async getPreferences(): Promise<UserRoutinePreferences> {
    const res = await fetch(`${API_BASE_URL}/routines/preferences`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch user routine preferences');
    const json = await res.json();
    return json.data;
  },

  async updatePreferences(prefs: Partial<UserRoutinePreferences>): Promise<UserRoutinePreferences> {
    const res = await fetch(`${API_BASE_URL}/routines/preferences`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(prefs),
    });
    if (!res.ok) throw new Error('Failed to update routine preferences');
    const json = await res.json();
    return json.data;
  },

  async getTodayPlan(lat?: number, lon?: number, city?: string): Promise<DailyRoutinePlan> {
    const params = new URLSearchParams();
    if (lat !== undefined) params.append('lat', lat.toString());
    if (lon !== undefined) params.append('lon', lon.toString());
    if (city) params.append('city', city);

    const res = await fetch(`${API_BASE_URL}/routines/today?${params.toString()}`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch today daily plan');
    const json = await res.json();
    return json.data;
  },

  async generatePlan(params: {
    date?: string;
    location?: { latitude: number; longitude: number; cityName?: string; country?: string };
    preferences?: Partial<UserRoutinePreferences>;
  }): Promise<DailyRoutinePlan> {
    const res = await fetch(`${API_BASE_URL}/routines/generate`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to generate daily routine plan');
    const json = await res.json();
    return json.data;
  },

  async regenerateActivity(
    planId: string,
    activityId: string,
    section: string,
    reason?: string
  ): Promise<DailyRoutinePlan> {
    const res = await fetch(`${API_BASE_URL}/routines/regenerate-activity`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ planId, activityId, section, reason }),
    });
    if (!res.ok) throw new Error('Failed to regenerate activity');
    const json = await res.json();
    return json.data;
  },

  async toggleActivity(
    planId: string,
    activityId: string,
    completed: boolean
  ): Promise<{ progress: RoutineProgress; plan: DailyRoutinePlan | null }> {
    const res = await fetch(`${API_BASE_URL}/routines/complete`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ planId, activityId, completed }),
    });
    if (!res.ok) throw new Error('Failed to toggle activity completion');
    const json = await res.json();
    return json.data;
  },

  async skipActivity(
    planId: string,
    activityId: string,
    skipped: boolean
  ): Promise<{ progress: RoutineProgress; plan: DailyRoutinePlan | null }> {
    const res = await fetch(`${API_BASE_URL}/routines/skip`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ planId, activityId, skipped }),
    });
    if (!res.ok) throw new Error('Failed to skip activity');
    const json = await res.json();
    return json.data;
  },

  async saveActivity(activity: RoutineActivity): Promise<RoutineActivity> {
    const res = await fetch(`${API_BASE_URL}/routines/save-activity`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ activity }),
    });
    if (!res.ok) throw new Error('Failed to save activity');
    const json = await res.json();
    return json.data;
  },

  async getSavedActivities(): Promise<RoutineActivity[]> {
    const res = await fetch(`${API_BASE_URL}/routines/saved-activities`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to get saved activities');
    const json = await res.json();
    return json.data;
  },

  async getProgress(): Promise<{ today: RoutineProgress; weekly: WeeklyProgressData }> {
    const res = await fetch(`${API_BASE_URL}/routines/progress`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch progress metrics');
    const json = await res.json();
    return json.data;
  },
};
