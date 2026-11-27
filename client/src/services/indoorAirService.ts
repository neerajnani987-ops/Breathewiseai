const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export type RoomType = 'living_room' | 'bedroom' | 'kitchen' | 'study' | 'children_room';

export interface CadrCalculationResult {
  roomType: string;
  roomAreaSqM: number;
  ceilingHeightMeters: number;
  roomVolumeM3: number;
  recommendedAch: number;
  requiredCadrM3h: number;
  requiredCadrCfm: number;
  existingPurifierEvaluation?: {
    hasPurifier: boolean;
    currentCadrM3h: number;
    effectiveCadrM3h: number;
    filterCondition: string;
    achDelivered: number;
    isAdequate: boolean;
    deficitOrSurplusM3h: number;
  };
  purifierPlacementGuideline: string;
  filterMaintenanceSchedule: {
    preFilterWashDays: number;
    hepaFilterReplacementMonths: number;
    estimatedOperatingHoursBeforeReplacement: number;
  };
  plantMythDisclaimer: string;
}

export interface VentilationGuidanceResult {
  outdoorStatus: {
    cityName: string;
    country: string;
    usAqi: number | null;
    category: string;
    pm2_5: number | null;
    pm10: number | null;
    isVerifiedLive: boolean;
    lastUpdated: string;
    inversionActive: boolean;
  };
  ventilationRecommendation: {
    status: 'strictly_closed' | 'micro_aerate_only' | 'ventilate_freely';
    badgeLabel: string;
    actionHeadline: string;
    detailedGuidance: string;
    optimalWindow: string;
    convectiveWindowRationale: string;
    indoorPollutionMitigation: string;
  };
  honestSensoryDisclosure: string;
}

export interface RoomAdviceItem {
  id: string;
  roomType: RoomType;
  title: string;
  problemIdentified: string;
  recommendedAction: string;
  explanation: string;
  expectedBenefit: string;
  priority: 'high' | 'medium' | 'low';
  estimatedEffort: 'low' | 'medium' | 'high';
  maintenanceFrequency: string;
}

export interface HouseholdChecklistItem {
  id: string;
  category: 'daily' | 'weekly';
  roomType: string;
  title: string;
  description: string;
  impactScore: number;
  isCompleted: boolean;
}

export interface MaintenanceReminder {
  id?: string;
  reminderType: 'hepa_filter_replace' | 'prefilter_wash' | 'exhaust_fan_degrease' | 'window_seal_inspection' | 'damp_mop_cleaning' | 'custom';
  title: string;
  roomType?: RoomType;
  intervalDays: number;
  lastCompletedDate?: string;
  nextDueDate?: string;
  notes?: string;
}

export interface PollutionProtocol {
  category: string;
  hazardDescription: string;
  practicalAlternatives: string[];
  avoidAction: string;
}

export const indoorAirApiService = {
  getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('bw_auth_token') || 'demo_user_breathewise';
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  },

  async calculateCadr(params: {
    roomType: RoomType;
    areaSqM: number;
    ceilingHeightMeters?: number;
    hasAirPurifier: boolean;
    currentPurifierCadr?: number;
    filterCondition?: string;
    dailyOperatingHours?: number;
  }): Promise<CadrCalculationResult> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/cadr`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to calculate CADR requirements');
    const json = await res.json();
    return json.data;
  },

  async getVentilationGuidance(params?: {
    latitude?: number;
    longitude?: number;
    cityName?: string;
    hasIndoorSmoke?: boolean;
    hasActiveCooking?: boolean;
  }): Promise<VentilationGuidanceResult> {
    const query = new URLSearchParams();
    if (params?.latitude !== undefined) query.append('latitude', params.latitude.toString());
    if (params?.longitude !== undefined) query.append('longitude', params.longitude.toString());
    if (params?.cityName) query.append('cityName', params.cityName);
    if (params?.hasIndoorSmoke) query.append('hasIndoorSmoke', 'true');
    if (params?.hasActiveCooking) query.append('hasActiveCooking', 'true');

    const res = await fetch(`${API_BASE_URL}/indoor-air/ventilation?${query.toString()}`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch ventilation guidance');
    const json = await res.json();
    return json.data;
  },

  async getRoomAdvice(params: {
    roomType: RoomType;
    areaSqM: number;
    ceilingHeightMeters?: number;
    hasAirPurifier?: boolean;
    purifierType?: string;
    windowCondition?: string;
    cookingFuel?: string;
    hasExhaustFan?: boolean;
    hasAsthmaOccupant?: boolean;
    outdoorAqi?: number | null;
    outdoorPm25?: number | null;
    locationName?: string;
  }): Promise<{ roomType: RoomType; recommendations: RoomAdviceItem[] }> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/room-advice`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to fetch room recommendations');
    const json = await res.json();
    return json.data;
  },

  async getChecklist(date?: string): Promise<{
    date: string;
    completedTaskIds: string[];
    completionRatePct: number;
    tasks: HouseholdChecklistItem[];
  }> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await fetch(`${API_BASE_URL}/indoor-air/checklist${query}`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch household checklist');
    const json = await res.json();
    return json.data;
  },

  async toggleChecklistTask(taskId: string, completed: boolean, date?: string) {
    const res = await fetch(`${API_BASE_URL}/indoor-air/checklist/toggle`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ taskId, completed, date }),
    });
    if (!res.ok) throw new Error('Failed to toggle checklist task');
    const json = await res.json();
    return json.data;
  },

  async getReminders(): Promise<MaintenanceReminder[]> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/reminders`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch maintenance reminders');
    const json = await res.json();
    return json.data;
  },

  async saveReminder(reminder: MaintenanceReminder): Promise<MaintenanceReminder> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/reminders`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(reminder),
    });
    if (!res.ok) throw new Error('Failed to save maintenance reminder');
    const json = await res.json();
    return json.data;
  },

  async deleteReminder(reminderId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/reminders/${encodeURIComponent(reminderId)}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete maintenance reminder');
    const json = await res.json();
    return json.data.deleted;
  },

  async getProtocols(): Promise<PollutionProtocol[]> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/protocols`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch pollution protocols');
    const json = await res.json();
    return json.data;
  },

  async getRoomPreferences(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/preferences`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) return {};
    const json = await res.json();
    return json.data;
  },

  async saveRoomPreferences(prefs: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/indoor-air/preferences`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(prefs),
    });
    if (!res.ok) throw new Error('Failed to save room preferences');
    const json = await res.json();
    return json.data;
  },
};
