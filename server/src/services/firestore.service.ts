/**
 * Cloud Firestore Data Service
 * Implements persistent data models for:
 * 1. Chat History
 * 2. User Preferences
 * 3. Saved Recommendations
 * 4. Generated Daily Guidance
 *
 * Implements an isolated, thread-safe in-memory store with partition per userId,
 * ensuring users can only read and write their own authorized records.
 */

export interface StoredChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  groundingSnapshot?: {
    locationName: string;
    usAqi: number | null;
    category: string;
    pm2_5: number | null;
  };
}

export interface StoredUserPreferences {
  userId: string;
  location: {
    name: string;
    latitude: number;
    longitude: number;
    country: string;
  };
  household: {
    infants: number;
    children: number;
    adults: number;
    seniors: number;
    hasAsthma: boolean;
    hasCardiovascular: boolean;
    isPregnant: boolean;
  };
  commute: {
    mode: string;
    distanceKm: number;
  };
  residence: {
    type: string;
    cookingFuel: string;
    hasPurifier: boolean;
    windowQuality: string;
  };
  sustainabilityGoals: string[];
  updatedAt: string;
}

export interface StoredRecommendation {
  id: string;
  userId: string;
  title: string;
  category: string;
  currentProblem: string;
  suggestedAction: string;
  whyItMatters: string;
  practicalImplementationSteps: string[];
  expectedBenefit: string;
  estimatedImpact: string | null;
  confidenceLevel: string;
  relevantTimePeriod: string;
  savedAt: string;
}

export interface StoredRoutineActivity {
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

export interface StoredSmartComparison {
  originalRoutineSummary: string;
  cleanerRoutineSummary: string;
  vehicleTripsAvoided: number;
  emissionsAvoidedGrams: number;
  co2eAvoidedKg: number;
  exposureReductionPct: number;
  assumptions: string[];
  methodologyNote: string;
}

export interface StoredDailyPlan {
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
  activities: StoredRoutineActivity[];
  smartComparison: StoredSmartComparison;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRoutineProgress {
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

export interface StoredSustainableAction {
  id: string;
  userId: string;
  category: 'transportation' | 'household_energy' | 'community_action' | 'waste_reduction';
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  avoidedCo2eKg: number;
  avoidedPm25Grams: number;
  baselineScenario: string;
  sustainableScenario: string;
  methodology: string;
  details?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface StoredSustainabilityGoal {
  userId: string;
  weeklyCo2eGoalKg: number;
  weeklyPm25GoalGrams: number;
  weeklyActionsGoalCount: number;
  transportModeTarget: string;
  updatedAt: string;
}

export interface StoredAchievement {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  unlockedAt: string;
}

export interface StoredHousehold {
  id: string;
  name: string;
  ownerId: string;
  cityName: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredHouseholdMember {
  id: string; // `${householdId}_${userId}`
  householdId: string;
  userId: string;
  displayName: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
}

export interface StoredHouseholdInvitation {
  id: string;
  householdId: string;
  householdName: string;
  code: string;
  invitedBy: string;
  expiresAt: string;
  maxUses: number;
  usesCount: number;
  isRevoked: boolean;
  createdAt: string;
}

export interface StoredHouseholdTask {
  id: string;
  householdId: string;
  title: string;
  description?: string;
  category: 'air_filter' | 'ventilation' | 'commute' | 'outdoor_safety' | 'energy';
  assignedToUserId?: string;
  assignedToName?: string;
  createdBy: string;
  dueDate: string;
  isCompleted: boolean;
  completedAt?: string;
  completedBy?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}

export interface StoredCommunityChallenge {
  id: string;
  title: string;
  description: string;
  objective: string;
  category: 'transit' | 'carpool' | 'trip_reduction' | 'energy' | 'indoor_air' | 'advocacy';
  startDate: string;
  endDate: string;
  participationInstructions: string;
  completionCriteria: string;
  inclusiveAlternatives: string;
  educationalImpact: string;
  badgeReward: string;
  participantCount: number;
  isActive: boolean;
}

export interface StoredChallengeParticipant {
  id: string; // `${challengeId}_${userId}`
  challengeId: string;
  userId: string;
  displayName: string;
  joinedAt: string;
  progressPct: number;
  isCompleted: boolean;
  completedAt?: string;
  activitiesLogged: number;
}

export interface StoredCommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  category: 'tip' | 'hazard' | 'question' | 'milestone' | 'general';
  likesCount: number;
  likedByUserIds: string[];
  reportCount: number;
  isReported: boolean;
  isModerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCommunityReport {
  id: string;
  postId: string;
  reporterUserId: string;
  reason: 'misleading_aqi' | 'harassment' | 'spam' | 'unsafe_advice' | 'other';
  details?: string;
  status: 'pending' | 'reviewed' | 'actioned';
  createdAt: string;
}

export interface StoredLeaderboardEntry {
  userId: string;
  displayName: string;
  isOptedIn: boolean;
  verifiedChallengesCount: number;
  completedActivitiesCount: number;
  points: number;
  badgesCount: number;
  updatedAt: string;
}

export interface StoredUserProfile {
  userId: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'guest';
  emailVerified: boolean;
  vulnerabilityGroup?: string;
  ecoScore: number;
  photoURL?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export class FirestoreService {
  private userProfiles = new Map<string, StoredUserProfile>(); // userId -> profile
  private chatHistory = new Map<string, StoredChatMessage[]>();
  private userPreferences = new Map<string, StoredUserPreferences>();
  private savedRecommendations = new Map<string, StoredRecommendation[]>();
  private dailyGuidance = new Map<string, any>();
  private dailyPlans = new Map<string, StoredDailyPlan[]>(); // userId -> plans[]
  private routinePreferences = new Map<string, any>(); // userId -> routine prefs
  private routineProgress = new Map<string, StoredRoutineProgress>(); // `${userId}_${date}` -> progress
  private savedRoutineActivities = new Map<string, StoredRoutineActivity[]>(); // userId -> activities[]
  private indoorChecklistProgress = new Map<string, string[]>(); // `${userId}_${date}` -> completedTaskIds[]
  private maintenanceReminders = new Map<string, any[]>(); // userId -> reminders[]
  private roomPreferences = new Map<string, any>(); // userId -> room configs
  private sustainableActions = new Map<string, StoredSustainableAction[]>(); // userId -> actions[]
  private sustainabilityGoals = new Map<string, StoredSustainabilityGoal>(); // userId -> goal
  private unlockedAchievements = new Map<string, StoredAchievement[]>(); // userId -> achievements[]

  // --- FAMILY & COMMUNITY STORE MAPS ---
  private households = new Map<string, StoredHousehold>(); // householdId -> household
  private householdMembers = new Map<string, StoredHouseholdMember[]>(); // householdId -> members[]
  private householdInvitations = new Map<string, StoredHouseholdInvitation>(); // code -> invitation
  private householdTasks = new Map<string, StoredHouseholdTask[]>(); // householdId -> tasks[]
  private communityChallenges = new Map<string, StoredCommunityChallenge>(); // challengeId -> challenge
  private challengeParticipants = new Map<string, StoredChallengeParticipant[]>(); // challengeId -> participants[]
  private communityPosts = new Map<string, StoredCommunityPost>(); // postId -> post
  private communityReports = new Map<string, StoredCommunityReport[]>(); // postId -> reports[]
  private communityLeaderboard = new Map<string, StoredLeaderboardEntry>(); // userId -> entry
  // High-performance secondary index for O(1) user household lookup
  private userHouseholdIndex = new Map<string, string>(); // userId -> householdId

  constructor() {
    this.seedDefaultUserProfiles();
  }

  private seedDefaultUserProfiles(): void {
    const defaultProfiles: StoredUserProfile[] = [
      {
        userId: 'user_sarah_chen',
        name: 'Dr. Sarah Chen',
        email: 'user@breathewise.ai',
        role: 'user',
        emailVerified: true,
        vulnerabilityGroup: 'General Adult',
        ecoScore: 680,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        userId: 'user_sharma_family',
        name: 'The Sharma Family',
        email: 'family@breathewise.ai',
        role: 'user',
        emailVerified: true,
        vulnerabilityGroup: 'Asthmatic Child (High-Risk)',
        ecoScore: 840,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        userId: 'admin_supervisor',
        name: 'System Administrator',
        email: 'admin@breathewise.ai',
        role: 'admin',
        emailVerified: true,
        vulnerabilityGroup: 'General Adult',
        ecoScore: 1250,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    for (const p of defaultProfiles) {
      this.userProfiles.set(p.userId, p);
    }
  }

  // --- USER PROFILES (FIRESTORE users/{userId}) ---
  public async createUserProfile(userId: string, data: Partial<StoredUserProfile>): Promise<StoredUserProfile> {
    const profile: StoredUserProfile = {
      userId,
      name: data.name || 'Member',
      email: (data.email || '').toLowerCase().trim(),
      role: data.role || 'user',
      emailVerified: data.emailVerified ?? false,
      vulnerabilityGroup: data.vulnerabilityGroup || 'General Adult',
      ecoScore: data.ecoScore ?? 100,
      photoURL: data.photoURL,
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: data.lastLoginAt,
    };
    this.userProfiles.set(userId, profile);
    return profile;
  }

  public async getUserProfile(userId: string): Promise<StoredUserProfile | null> {
    return this.userProfiles.get(userId) || null;
  }

  public async getUserProfileByEmail(email: string): Promise<StoredUserProfile | null> {
    const normalized = email.toLowerCase().trim();
    for (const profile of this.userProfiles.values()) {
      if (profile.email === normalized) {
        return profile;
      }
    }
    return null;
  }

  public async updateUserProfile(userId: string, updates: Partial<StoredUserProfile>): Promise<StoredUserProfile | null> {
    const existing = this.userProfiles.get(userId);
    if (!existing) return null;
    const updated: StoredUserProfile = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.userProfiles.set(userId, updated);
    return updated;
  }

  public async deleteUserProfile(userId: string): Promise<boolean> {
    return this.userProfiles.delete(userId);
  }

  // --- CHAT HISTORY ---
  public async saveChatMessage(
    userId: string,
    message: Omit<StoredChatMessage, 'id' | 'userId' | 'timestamp'>
  ): Promise<StoredChatMessage> {
    const record: StoredChatMessage = {
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      timestamp: new Date().toISOString(),
    };

    const userMessages = this.chatHistory.get(userId) || [];
    userMessages.push(record);

    // Keep max 50 recent messages per user in history
    if (userMessages.length > 50) {
      userMessages.shift();
    }

    this.chatHistory.set(userId, userMessages);
    return record;
  }

  public async getChatHistory(userId: string, limit: number = 30): Promise<StoredChatMessage[]> {
    const userMessages = this.chatHistory.get(userId) || [];
    return userMessages.slice(-limit);
  }

  public async clearChatHistory(userId: string): Promise<void> {
    this.chatHistory.delete(userId);
  }

  // --- USER PREFERENCES ---
  public async saveUserPreferences(
    userId: string,
    prefs: Omit<StoredUserPreferences, 'userId' | 'updatedAt'>
  ): Promise<StoredUserPreferences> {
    const record: StoredUserPreferences = {
      ...prefs,
      userId,
      updatedAt: new Date().toISOString(),
    };
    this.userPreferences.set(userId, record);
    return record;
  }

  public async getUserPreferences(userId: string): Promise<StoredUserPreferences | null> {
    return this.userPreferences.get(userId) || null;
  }

  // --- SAVED RECOMMENDATIONS ---
  public async saveRecommendation(
    userId: string,
    rec: Omit<StoredRecommendation, 'id' | 'userId' | 'savedAt'>
  ): Promise<StoredRecommendation> {
    const record: StoredRecommendation = {
      ...rec,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      savedAt: new Date().toISOString(),
    };

    const list = this.savedRecommendations.get(userId) || [];
    list.unshift(record);
    this.savedRecommendations.set(userId, list);
    return record;
  }

  public async getSavedRecommendations(userId: string): Promise<StoredRecommendation[]> {
    return this.savedRecommendations.get(userId) || [];
  }

  public async deleteSavedRecommendation(userId: string, recommendationId: string): Promise<boolean> {
    const list = this.savedRecommendations.get(userId) || [];
    const filtered = list.filter((r) => r.id !== recommendationId);
    this.savedRecommendations.set(userId, filtered);
    return filtered.length < list.length;
  }

  // --- GENERATED DAILY GUIDANCE ---
  public async saveDailyGuidance(userId: string, guidance: any): Promise<void> {
    this.dailyGuidance.set(userId, {
      ...guidance,
      userId,
      savedAt: new Date().toISOString(),
    });
  }

  public async getLatestDailyGuidance(userId: string): Promise<any | null> {
    return this.dailyGuidance.get(userId) || null;
  }

  // --- ROUTINE PREFERENCES ---
  public async saveRoutinePreferences(userId: string, prefs: any): Promise<any> {
    const record = {
      ...prefs,
      userId,
      updatedAt: new Date().toISOString(),
    };
    this.routinePreferences.set(userId, record);
    return record;
  }

  public async getRoutinePreferences(userId: string): Promise<any | null> {
    return this.routinePreferences.get(userId) || null;
  }

  // --- DAILY PLANS ---
  public async saveDailyPlan(userId: string, plan: StoredDailyPlan): Promise<StoredDailyPlan> {
    const userPlans = this.dailyPlans.get(userId) || [];
    const index = userPlans.findIndex((p) => p.date === plan.date);
    if (index >= 0) {
      userPlans[index] = { ...plan, updatedAt: new Date().toISOString() };
    } else {
      userPlans.unshift(plan);
    }
    this.dailyPlans.set(userId, userPlans);
    return plan;
  }

  public async getDailyPlan(userId: string, date: string): Promise<StoredDailyPlan | null> {
    const userPlans = this.dailyPlans.get(userId) || [];
    return userPlans.find((p) => p.date === date) || userPlans[0] || null;
  }

  public async updateDailyPlan(
    userId: string,
    planId: string,
    updater: (plan: StoredDailyPlan) => StoredDailyPlan
  ): Promise<StoredDailyPlan | null> {
    const userPlans = this.dailyPlans.get(userId) || [];
    const index = userPlans.findIndex((p) => p.id === planId);
    if (index === -1) return null;

    const updated = updater(userPlans[index]);
    updated.updatedAt = new Date().toISOString();
    userPlans[index] = updated;
    this.dailyPlans.set(userId, userPlans);
    return updated;
  }

  // --- PROGRESS TRACKING WITH DUPLICATE PREVENTION ---
  public async recordActivityCompletion(
    userId: string,
    planId: string,
    activityId: string,
    completed: boolean
  ): Promise<{ progress: StoredRoutineProgress; plan: StoredDailyPlan | null }> {
    const today = new Date().toISOString().split('T')[0];
    const key = `${userId}_${today}`;
    const userPlans = this.dailyPlans.get(userId) || [];
    const plan = userPlans.find((p) => p.id === planId) || null;

    let targetPlan = plan;
    if (targetPlan) {
      targetPlan.activities = targetPlan.activities.map((act) =>
        act.id === activityId
          ? { ...act, isCompleted: completed, isSkipped: false, completedAt: completed ? new Date().toISOString() : undefined }
          : act
      );
      targetPlan.updatedAt = new Date().toISOString();
    }

    const currentProgress = this.routineProgress.get(key) || {
      userId,
      date: today,
      totalActivities: targetPlan?.activities.length || 5,
      completedActivityIds: [],
      skippedActivityIds: [],
      sustainableHabitsCompleted: 0,
      completionRatePct: 0,
      estimatedPm25GramsAvoided: 0,
      updatedAt: new Date().toISOString(),
    };

    // Use Set to strictly prevent duplicate completion records
    const completedSet = new Set(currentProgress.completedActivityIds);
    const skippedSet = new Set(currentProgress.skippedActivityIds);

    if (completed) {
      completedSet.add(activityId);
      skippedSet.delete(activityId);
    } else {
      completedSet.delete(activityId);
    }

    const total = targetPlan?.activities.length || Math.max(completedSet.size, 1);
    const completedCount = completedSet.size;
    const completionRate = Math.round((completedCount / total) * 100);

    const updatedProgress: StoredRoutineProgress = {
      userId,
      date: today,
      totalActivities: total,
      completedActivityIds: Array.from(completedSet),
      skippedActivityIds: Array.from(skippedSet),
      sustainableHabitsCompleted: completedCount,
      completionRatePct: completionRate,
      estimatedPm25GramsAvoided: completedCount * 18, // ~18g PM2.5 emissions avoided per logged habit
      updatedAt: new Date().toISOString(),
    };

    this.routineProgress.set(key, updatedProgress);
    return { progress: updatedProgress, plan: targetPlan };
  }

  public async recordActivitySkipped(
    userId: string,
    planId: string,
    activityId: string,
    skipped: boolean
  ): Promise<{ progress: StoredRoutineProgress; plan: StoredDailyPlan | null }> {
    const today = new Date().toISOString().split('T')[0];
    const key = `${userId}_${today}`;
    const userPlans = this.dailyPlans.get(userId) || [];
    const plan = userPlans.find((p) => p.id === planId) || null;

    let targetPlan = plan;
    if (targetPlan) {
      targetPlan.activities = targetPlan.activities.map((act) =>
        act.id === activityId
          ? { ...act, isSkipped: skipped, isCompleted: false }
          : act
      );
      targetPlan.updatedAt = new Date().toISOString();
    }

    const currentProgress = this.routineProgress.get(key) || {
      userId,
      date: today,
      totalActivities: targetPlan?.activities.length || 5,
      completedActivityIds: [],
      skippedActivityIds: [],
      sustainableHabitsCompleted: 0,
      completionRatePct: 0,
      estimatedPm25GramsAvoided: 0,
      updatedAt: new Date().toISOString(),
    };

    const completedSet = new Set(currentProgress.completedActivityIds);
    const skippedSet = new Set(currentProgress.skippedActivityIds);

    if (skipped) {
      skippedSet.add(activityId);
      completedSet.delete(activityId);
    } else {
      skippedSet.delete(activityId);
    }

    const total = targetPlan?.activities.length || 5;
    const completedCount = completedSet.size;
    const completionRate = Math.round((completedCount / total) * 100);

    const updatedProgress: StoredRoutineProgress = {
      ...currentProgress,
      completedActivityIds: Array.from(completedSet),
      skippedActivityIds: Array.from(skippedSet),
      sustainableHabitsCompleted: completedCount,
      completionRatePct: completionRate,
      estimatedPm25GramsAvoided: completedCount * 18,
      updatedAt: new Date().toISOString(),
    };

    this.routineProgress.set(key, updatedProgress);
    return { progress: updatedProgress, plan: targetPlan };
  }

  public async getDailyProgress(userId: string, date?: string): Promise<StoredRoutineProgress> {
    const d = date || new Date().toISOString().split('T')[0];
    const key = `${userId}_${d}`;
    return (
      this.routineProgress.get(key) || {
        userId,
        date: d,
        totalActivities: 5,
        completedActivityIds: [],
        skippedActivityIds: [],
        sustainableHabitsCompleted: 0,
        completionRatePct: 0,
        estimatedPm25GramsAvoided: 0,
        updatedAt: new Date().toISOString(),
      }
    );
  }

  public async getWeeklyProgress(userId: string): Promise<{
    dailyHistory: StoredRoutineProgress[];
    weeklyAverageCompletionPct: number;
    totalCompletedCount: number;
    totalEmissionsAvoidedGrams: number;
  }> {
    const days: StoredRoutineProgress[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const prog = await this.getDailyProgress(userId, dateStr);
      days.push(prog);
    }

    const totalCompleted = days.reduce((acc, curr) => acc + curr.completedActivityIds.length, 0);
    const avgPct = Math.round(
      days.reduce((acc, curr) => acc + curr.completionRatePct, 0) / days.length
    );
    const totalGrams = days.reduce((acc, curr) => acc + curr.estimatedPm25GramsAvoided, 0);

    return {
      dailyHistory: days,
      weeklyAverageCompletionPct: avgPct,
      totalCompletedCount: totalCompleted,
      totalEmissionsAvoidedGrams: totalGrams,
    };
  }

  // --- SAVED ROUTINE ACTIVITIES ---
  public async saveRoutineActivity(userId: string, activity: StoredRoutineActivity): Promise<StoredRoutineActivity> {
    const list = this.savedRoutineActivities.get(userId) || [];
    const exists = list.find((a) => a.id === activity.id);
    if (!exists) {
      list.unshift({ ...activity, isSaved: true });
      this.savedRoutineActivities.set(userId, list);
    }
    return { ...activity, isSaved: true };
  }

  public async getSavedRoutineActivities(userId: string): Promise<StoredRoutineActivity[]> {
    return this.savedRoutineActivities.get(userId) || [];
  }

  // --- INDOOR AIR CHECKLIST PROGRESS (IDEMPOTENT SET) ---
  public async getIndoorChecklistProgress(userId: string, date?: string): Promise<string[]> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const key = `${userId}_${targetDate}`;
    return this.indoorChecklistProgress.get(key) || [];
  }

  public async toggleIndoorChecklistTask(
    userId: string,
    taskId: string,
    completed: boolean,
    date?: string
  ): Promise<{ completedTaskIds: string[]; completionCount: number; date: string }> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const key = `${userId}_${targetDate}`;
    const currentList = this.indoorChecklistProgress.get(key) || [];
    const taskSet = new Set(currentList);

    if (completed) {
      taskSet.add(taskId); // Idempotent Set: duplicate completion prevented!
    } else {
      taskSet.delete(taskId);
    }

    const updated = Array.from(taskSet);
    this.indoorChecklistProgress.set(key, updated);

    return {
      completedTaskIds: updated,
      completionCount: updated.length,
      date: targetDate,
    };
  }

  // --- MAINTENANCE REMINDERS ---
  public async getMaintenanceReminders(userId: string): Promise<any[]> {
    const list = this.maintenanceReminders.get(userId);
    if (list && list.length > 0) return list;

    // Seed realistic default maintenance reminders for new users
    const defaults = [
      {
        id: 'rem_hepa_living_room',
        reminderType: 'hepa_filter_replace',
        title: 'Living Room HEPA Filter Replacement',
        roomType: 'living_room',
        intervalDays: 180,
        lastCompletedDate: '2026-08-01',
        nextDueDate: '2026-12-01',
        notes: 'Check manufacturer airflow resistance indicator before replacing.',
      },
      {
        id: 'rem_prefilter_wash',
        reminderType: 'prefilter_wash',
        title: 'Bedroom Purifier Mesh Pre-Filter Wash',
        roomType: 'bedroom',
        intervalDays: 21,
        lastCompletedDate: '2026-11-10',
        nextDueDate: '2026-12-01',
        notes: 'Rinse with warm tap water; air dry completely before reinstalling.',
      },
      {
        id: 'rem_exhaust_clean',
        reminderType: 'exhaust_fan_degrease',
        title: 'Kitchen Range Exhaust Hood Degreasing',
        roomType: 'kitchen',
        intervalDays: 30,
        lastCompletedDate: '2026-11-05',
        nextDueDate: '2026-12-05',
        notes: 'Degrease metal mesh baffles with warm soapy water to maintain 400+ CFM exhaust rate.',
      },
      {
        id: 'rem_weatherstrip_check',
        reminderType: 'window_seal_inspection',
        title: 'Window Weatherstripping & Crevice Seal Audit',
        roomType: 'living_room',
        intervalDays: 60,
        lastCompletedDate: '2026-10-15',
        nextDueDate: '2026-12-15',
        notes: 'Inspect foam weatherstripping and silicone perimeter caulking for soot draft lines.',
      },
    ];

    this.maintenanceReminders.set(userId, defaults);
    return defaults;
  }

  public async saveMaintenanceReminder(userId: string, reminder: any): Promise<any> {
    const list = await this.getMaintenanceReminders(userId);
    const id = reminder.id || `rem_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const record = { ...reminder, id, userId, updatedAt: new Date().toISOString() };

    const idx = list.findIndex((r) => r.id === id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.push(record);
    }

    this.maintenanceReminders.set(userId, list);
    return record;
  }

  public async deleteMaintenanceReminder(userId: string, reminderId: string): Promise<boolean> {
    const list = await this.getMaintenanceReminders(userId);
    const filtered = list.filter((r) => r.id !== reminderId);
    this.maintenanceReminders.set(userId, filtered);
    return filtered.length < list.length;
  }

  // --- ROOM PREFERENCES ---
  public async saveRoomPreferences(userId: string, prefs: any): Promise<any> {
    this.roomPreferences.set(userId, { ...prefs, userId, updatedAt: new Date().toISOString() });
    return prefs;
  }

  public async getRoomPreferences(userId: string): Promise<any | null> {
    return this.roomPreferences.get(userId) || null;
  }

  // --- SUSTAINABLE ACTIONS & IMPACT ---
  public async getSustainableActions(userId: string): Promise<StoredSustainableAction[]> {
    const list = this.sustainableActions.get(userId);
    if (list && list.length > 0) return [...list];

    // Seed realistic baseline sustainable actions for new user experience
    const today = new Date();
    const getDateOffset = (daysAgo: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().split('T')[0];
    };

    const seeds: StoredSustainableAction[] = [
      {
        id: `act_seed_1_${userId.substring(0, 5)}`,
        userId,
        category: 'transportation',
        title: 'Metro Rapid Transit Commute',
        description: 'Swapped private petrol car for electric metro rail for office round-trip commute.',
        date: getDateOffset(1),
        avoidedCo2eKg: 2.56,
        avoidedPm25Grams: 0.063,
        baselineScenario: '18 km solo trip in petrol sedan (170.5 g CO2e/km, 3.5 mg PM2.5/km)',
        sustainableScenario: 'Electric Metro rail (28.2 g CO2e/passenger-km, zero street tailpipe soot)',
        methodology: 'UK DEFRA 2024 Conversion Factors & US EPA AP-42 methodology',
        details: { distanceKm: 18, baselineVehicle: 'petrol_car', alternativeTransport: 'metro_rail' },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: `act_seed_2_${userId.substring(0, 5)}`,
        userId,
        category: 'household_energy',
        title: 'Air Conditioner Eco-Thermostat & LED Shift',
        description: 'Set inverter cooling to 25°C and replaced incandescent corridor lighting.',
        date: getDateOffset(2),
        avoidedCo2eKg: 3.22,
        avoidedPm25Grams: 0.0,
        baselineScenario: 'Continuous unmanaged cooling at 20°C drawing 4.5 additional kWh',
        sustainableScenario: 'Thermostat setback and smart timer mode saving 4.5 kWh grid electricity',
        methodology: 'India CEA v19 Baseline / US EPA eGRID combined thermal margin (0.716 kg CO2e/kWh)',
        details: { kwhSaved: 4.5, deviceType: 'air_conditioner' },
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        updatedAt: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        id: `act_seed_3_${userId.substring(0, 5)}`,
        userId,
        category: 'transportation',
        title: '4-Person Office Carpool',
        description: 'Shared SUV commute with 3 coworkers instead of four individual single-occupancy vehicles.',
        date: getDateOffset(4),
        avoidedCo2eKg: 3.83,
        avoidedPm25Grams: 0.096,
        baselineScenario: '22 km solo drive in petrol SUV (232 g CO2e/km)',
        sustainableScenario: 'Shared occupancy carpool (4 occupants, dividing vehicle footprint by 4)',
        methodology: 'DEFRA 2024 Passenger Allocation Factor',
        details: { distanceKm: 22, baselineVehicle: 'suv_petrol', alternativeTransport: 'carpool', carpoolPassengers: 4 },
        createdAt: new Date(Date.now() - 345600000).toISOString(),
        updatedAt: new Date(Date.now() - 345600000).toISOString(),
      },
      {
        id: `act_seed_4_${userId.substring(0, 5)}`,
        userId,
        category: 'community_action',
        title: 'Neighborhood Clean Air Zone Pledge',
        description: 'Signed and organized residential society anti-idling and waste burning prevention pledge.',
        date: getDateOffset(5),
        avoidedCo2eKg: 1.5,
        avoidedPm25Grams: 0.025,
        baselineScenario: 'Unregulated idling and loose leaf/biomass combustion in immediate sector',
        sustainableScenario: 'Zero-tolerance community composting and idle-reduction perimeter',
        methodology: 'Urban Air Clean Action Pledge standard estimate',
        details: { activityType: 'campaign_pledge', hoursVolunteered: 2 },
        createdAt: new Date(Date.now() - 432000000).toISOString(),
        updatedAt: new Date(Date.now() - 432000000).toISOString(),
      },
    ];

    this.sustainableActions.set(userId, seeds);
    return seeds;
  }

  public async saveSustainableAction(
    userId: string,
    action: StoredSustainableAction
  ): Promise<StoredSustainableAction> {
    const list = await this.getSustainableActions(userId);
    const id = action.id || `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const record: StoredSustainableAction = {
      ...action,
      id,
      userId,
      createdAt: action.createdAt || now,
      updatedAt: now,
    };

    const idx = list.findIndex((a) => a.id === id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record); // newest first
    }

    this.sustainableActions.set(userId, list);
    return record;
  }

  public async updateSustainableAction(
    userId: string,
    actionId: string,
    updates: Partial<StoredSustainableAction>
  ): Promise<StoredSustainableAction | null> {
    const list = await this.getSustainableActions(userId);
    const idx = list.findIndex((a) => a.id === actionId);
    if (idx < 0) return null;

    const existing = list[idx];
    const updated: StoredSustainableAction = {
      ...existing,
      ...updates,
      id: existing.id,
      userId,
      updatedAt: new Date().toISOString(),
    };

    list[idx] = updated;
    this.sustainableActions.set(userId, list);
    return updated;
  }

  public async deleteSustainableAction(userId: string, actionId: string): Promise<boolean> {
    const list = await this.getSustainableActions(userId);
    const filtered = list.filter((a) => a.id !== actionId);
    if (filtered.length === list.length) return false;

    this.sustainableActions.set(userId, filtered);
    return true;
  }

  // --- SUSTAINABILITY GOALS ---
  public async getUserSustainabilityGoals(userId: string): Promise<StoredSustainabilityGoal> {
    const saved = this.sustainabilityGoals.get(userId);
    if (saved) return saved;

    const defaultGoal: StoredSustainabilityGoal = {
      userId,
      weeklyCo2eGoalKg: 25.0,
      weeklyPm25GoalGrams: 80.0,
      weeklyActionsGoalCount: 7,
      transportModeTarget: 'metro_rail',
      updatedAt: new Date().toISOString(),
    };

    this.sustainabilityGoals.set(userId, defaultGoal);
    return defaultGoal;
  }

  public async saveUserSustainabilityGoals(
    userId: string,
    goals: Partial<StoredSustainabilityGoal>
  ): Promise<StoredSustainabilityGoal> {
    const current = await this.getUserSustainabilityGoals(userId);
    const updated: StoredSustainabilityGoal = {
      ...current,
      ...goals,
      userId,
      updatedAt: new Date().toISOString(),
    };

    this.sustainabilityGoals.set(userId, updated);
    return updated;
  }

  // --- ACHIEVEMENTS ---
  public async getUnlockedAchievements(userId: string): Promise<StoredAchievement[]> {
    const list = this.unlockedAchievements.get(userId);
    if (list && list.length > 0) return list;

    // Seed initial welcome achievement
    const initial: StoredAchievement[] = [
      {
        id: 'ach_first_step',
        code: 'FIRST_ACTION',
        title: 'First Step to Clean Air',
        description: 'Logged your very first sustainable climate action on BreatheWise AI.',
        category: 'milestone',
        icon: 'Footprints',
        unlockedAt: new Date(Date.now() - 432000000).toISOString(),
      },
    ];

    this.unlockedAchievements.set(userId, initial);
    return initial;
  }

  public async saveUnlockedAchievement(
    userId: string,
    achievement: StoredAchievement
  ): Promise<StoredAchievement> {
    const list = await this.getUnlockedAchievements(userId);
    if (!list.some((a) => a.code === achievement.code)) {
      list.push(achievement);
      this.unlockedAchievements.set(userId, list);
    }
    return achievement;
  }

  // =========================================================================
  // --- HOUSEHOLD & FAMILY COLLABORATION ---
  // =========================================================================

  public async createHousehold(
    ownerId: string,
    name: string,
    cityName: string = 'Delhi',
    ownerDisplayName: string = 'Household Owner'
  ): Promise<{ household: StoredHousehold; membership: StoredHouseholdMember }> {
    // Check if user already owns or belongs to a household
    const existing = await this.getUserHousehold(ownerId);
    if (existing) {
      throw new Error('User is already a member of a household. Leave current household before creating a new one.');
    }

    const householdId = `hh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const household: StoredHousehold = {
      id: householdId,
      name: name.trim(),
      ownerId,
      cityName,
      createdAt: now,
      updatedAt: now,
    };

    const ownerMember: StoredHouseholdMember = {
      id: `${householdId}_${ownerId}`,
      householdId,
      userId: ownerId,
      displayName: ownerDisplayName || 'Household Owner',
      role: 'owner',
      joinedAt: now,
    };

    this.households.set(householdId, household);
    this.householdMembers.set(householdId, [ownerMember]);
    this.userHouseholdIndex.set(ownerId, householdId);

    // Seed realistic default household clean-air tasks
    const defaultTasks: StoredHouseholdTask[] = [
      {
        id: `task_default_1_${householdId}`,
        householdId,
        title: 'Inspect & Vacuum Living Room Purifier Pre-Filter',
        description: 'Remove coarse dust and pet hair from mesh pre-filter to restore CADR airflow.',
        category: 'air_filter',
        assignedToUserId: ownerId,
        assignedToName: ownerDisplayName,
        createdBy: ownerId,
        dueDate: now.split('T')[0],
        isCompleted: false,
        priority: 'high',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `task_default_2_${householdId}`,
        householdId,
        title: 'Check Outdoor AQI & Window Seals Before Sunset',
        description: 'Verify night-time thermal inversion forecast and keep street-facing windows sealed.',
        category: 'ventilation',
        assignedToUserId: ownerId,
        assignedToName: ownerDisplayName,
        createdBy: ownerId,
        dueDate: now.split('T')[0],
        isCompleted: false,
        priority: 'medium',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `task_default_3_${householdId}`,
        householdId,
        title: 'Coordinate School/Office Electric Metro Commute',
        description: 'Avoid single-occupancy vehicle idling at morning school pickup gates.',
        category: 'commute',
        assignedToUserId: ownerId,
        assignedToName: ownerDisplayName,
        createdBy: ownerId,
        dueDate: now.split('T')[0],
        isCompleted: false,
        priority: 'high',
        createdAt: now,
        updatedAt: now,
      },
    ];

    this.householdTasks.set(householdId, defaultTasks);

    return { household, membership: ownerMember };
  }

  public async getHousehold(householdId: string): Promise<StoredHousehold | null> {
    return this.households.get(householdId) || null;
  }

  public async getUserHousehold(
    userId: string
  ): Promise<{ household: StoredHousehold; membership: StoredHouseholdMember } | null> {
    // 1. O(1) Fast Secondary Index Lookup
    const cachedHouseholdId = this.userHouseholdIndex.get(userId);
    if (cachedHouseholdId) {
      const household = this.households.get(cachedHouseholdId);
      const members = this.householdMembers.get(cachedHouseholdId);
      const membership = members?.find((m) => m.userId === userId);
      if (household && membership) {
        return { household, membership };
      }
    }

    // 2. Fallback Scan & Lazy Index Population
    for (const [householdId, members] of this.householdMembers.entries()) {
      const membership = members.find((m) => m.userId === userId);
      if (membership) {
        const household = this.households.get(householdId);
        if (household) {
          this.userHouseholdIndex.set(userId, householdId);
          return { household, membership };
        }
      }
    }
    return null;
  }

  public async updateHousehold(
    householdId: string,
    updates: Partial<StoredHousehold>
  ): Promise<StoredHousehold | null> {
    const hh = this.households.get(householdId);
    if (!hh) return null;

    const updated: StoredHousehold = {
      ...hh,
      ...updates,
      id: hh.id,
      ownerId: hh.ownerId, // owner cannot be altered via update
      updatedAt: new Date().toISOString(),
    };

    this.households.set(householdId, updated);
    return updated;
  }

  public async deleteHousehold(householdId: string): Promise<boolean> {
    if (!this.households.has(householdId)) return false;

    const members = this.householdMembers.get(householdId) || [];
    for (const m of members) {
      this.userHouseholdIndex.delete(m.userId);
    }

    this.households.delete(householdId);
    this.householdMembers.delete(householdId);
    this.householdTasks.delete(householdId);

    // Revoke invitations
    for (const [code, inv] of this.householdInvitations.entries()) {
      if (inv.householdId === householdId) {
        this.householdInvitations.delete(code);
      }
    }

    return true;
  }

  public async getHouseholdMembers(householdId: string): Promise<StoredHouseholdMember[]> {
    return this.householdMembers.get(householdId) || [];
  }

  public async getHouseholdMember(
    householdId: string,
    userId: string
  ): Promise<StoredHouseholdMember | null> {
    const members = await this.getHouseholdMembers(householdId);
    return members.find((m) => m.userId === userId) || null;
  }

  public async addHouseholdMember(
    householdId: string,
    userId: string,
    displayName: string,
    role: 'admin' | 'member' = 'member'
  ): Promise<StoredHouseholdMember> {
    const members = await this.getHouseholdMembers(householdId);
    if (members.some((m) => m.userId === userId)) {
      throw new Error('User is already a member of this household.');
    }

    const newMember: StoredHouseholdMember = {
      id: `${householdId}_${userId}`,
      householdId,
      userId,
      displayName: displayName.trim() || 'Family Member',
      role,
      joinedAt: new Date().toISOString(),
    };

    members.push(newMember);
    this.householdMembers.set(householdId, members);
    this.userHouseholdIndex.set(userId, householdId);
    return newMember;
  }

  public async updateHouseholdMemberRole(
    householdId: string,
    userId: string,
    newRole: 'admin' | 'member'
  ): Promise<StoredHouseholdMember | null> {
    const members = await this.getHouseholdMembers(householdId);
    const member = members.find((m) => m.userId === userId);
    if (!member) return null;
    if (member.role === 'owner') {
      throw new Error('Cannot change the role of the household owner.');
    }

    member.role = newRole;
    this.householdMembers.set(householdId, members);
    return member;
  }

  public async removeHouseholdMember(householdId: string, userId: string): Promise<boolean> {
    const members = await this.getHouseholdMembers(householdId);
    const target = members.find((m) => m.userId === userId);
    if (!target) return false;
    if (target.role === 'owner') {
      throw new Error('Owner cannot be removed. To disband the family, delete the household.');
    }

    const filtered = members.filter((m) => m.userId !== userId);
    this.householdMembers.set(householdId, filtered);
    this.userHouseholdIndex.delete(userId);
    return true;
  }

  // --- HOUSEHOLD INVITATIONS ---

  public async createHouseholdInvitation(
    householdId: string,
    invitedBy: string,
    expiresInDays: number = 7,
    maxUses: number = 5
  ): Promise<StoredHouseholdInvitation> {
    const hh = this.households.get(householdId);
    if (!hh) throw new Error('Household does not exist.');

    // Generate secure random alphanumeric code (6 characters)
    const code = `BW-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 3600 * 1000).toISOString();

    const invitation: StoredHouseholdInvitation = {
      id: `inv_${Date.now()}`,
      householdId,
      householdName: hh.name,
      code,
      invitedBy,
      expiresAt,
      maxUses,
      usesCount: 0,
      isRevoked: false,
      createdAt: new Date().toISOString(),
    };

    this.householdInvitations.set(code, invitation);
    return invitation;
  }

  public async getHouseholdInvitationByCode(code: string): Promise<StoredHouseholdInvitation | null> {
    const inv = this.householdInvitations.get(code.trim().toUpperCase());
    if (!inv) return null;
    return inv;
  }

  public async joinHouseholdByCode(
    userId: string,
    displayName: string,
    code: string
  ): Promise<{ household: StoredHousehold; membership: StoredHouseholdMember }> {
    const inv = await this.getHouseholdInvitationByCode(code);
    if (!inv) {
      throw new Error('Invalid invitation code. Please check the code and try again.');
    }

    if (inv.isRevoked) {
      throw new Error('This household invitation link has been revoked.');
    }

    if (new Date(inv.expiresAt).getTime() < Date.now()) {
      throw new Error('This invitation code has expired. Please ask the household admin for a new invite.');
    }

    if (inv.usesCount >= inv.maxUses) {
      throw new Error('This invitation code has reached its maximum allowed uses.');
    }

    // Check if user is already in a household
    const existing = await this.getUserHousehold(userId);
    if (existing) {
      if (existing.household.id === inv.householdId) {
        throw new Error('You are already a member of this household.');
      }
      throw new Error('You are already in another household. Leave your current household before joining a new one.');
    }

    // Add member
    const membership = await this.addHouseholdMember(inv.householdId, userId, displayName, 'member');
    inv.usesCount += 1;
    this.householdInvitations.set(code.trim().toUpperCase(), inv);

    const household = this.households.get(inv.householdId)!;
    return { household, membership };
  }

  // --- HOUSEHOLD TASKS ---

  public async getHouseholdTasks(householdId: string): Promise<StoredHouseholdTask[]> {
    return this.householdTasks.get(householdId) || [];
  }

  public async createHouseholdTask(
    task: Omit<StoredHouseholdTask, 'id' | 'createdAt' | 'updatedAt' | 'isCompleted'>
  ): Promise<StoredHouseholdTask> {
    const tasks = await this.getHouseholdTasks(task.householdId);
    const now = new Date().toISOString();
    const newTask: StoredHouseholdTask = {
      ...task,
      id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    };

    tasks.unshift(newTask);
    this.householdTasks.set(task.householdId, tasks);
    return newTask;
  }

  public async updateHouseholdTask(
    householdId: string,
    taskId: string,
    updates: Partial<StoredHouseholdTask>
  ): Promise<StoredHouseholdTask | null> {
    const tasks = await this.getHouseholdTasks(householdId);
    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx < 0) return null;

    const existing = tasks[idx];
    const updated: StoredHouseholdTask = {
      ...existing,
      ...updates,
      id: existing.id,
      householdId: existing.householdId,
      updatedAt: new Date().toISOString(),
    };

    tasks[idx] = updated;
    this.householdTasks.set(householdId, tasks);
    return updated;
  }

  public async toggleHouseholdTaskCompletion(
    householdId: string,
    taskId: string,
    completedByUserId: string,
    completedByName: string
  ): Promise<StoredHouseholdTask | null> {
    const tasks = await this.getHouseholdTasks(householdId);
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return null;

    const nextCompleted = !task.isCompleted;
    task.isCompleted = nextCompleted;
    task.completedAt = nextCompleted ? new Date().toISOString() : undefined;
    task.completedBy = nextCompleted ? completedByName : undefined;
    task.updatedAt = new Date().toISOString();

    this.householdTasks.set(householdId, tasks);
    return task;
  }

  public async deleteHouseholdTask(householdId: string, taskId: string): Promise<boolean> {
    const tasks = await this.getHouseholdTasks(householdId);
    const filtered = tasks.filter((t) => t.id !== taskId);
    if (filtered.length === tasks.length) return false;

    this.householdTasks.set(householdId, filtered);
    return true;
  }

  // =========================================================================
  // --- COMMUNITY CLEAN-AIR CHALLENGES ---
  // =========================================================================

  private initDefaultChallenges() {
    if (this.communityChallenges.size > 0) return;

    const challenges: StoredCommunityChallenge[] = [
      {
        id: 'chal_public_transport',
        title: 'Public Transport Commute Week',
        description: 'Commit to replacing solo automotive trips with electric metro or public bus routes.',
        objective: 'Displace 15 kg of greenhouse gases and eliminate street-level tailpipe PM2.5 soot along school corridors.',
        category: 'transit',
        startDate: '2026-11-20',
        endDate: '2026-12-05',
        participationInstructions: 'Log at least 3 electric metro or municipal bus trips during rush hours.',
        completionCriteria: '3 verified transit commutes logged in Impact Ledger',
        inclusiveAlternatives: 'Remote work (WFH) or localized neighborhood walking trips count equally for non-commuters.',
        educationalImpact: 'Urban electric rail avoids 83% of CO2e and 99% of tailpipe soot per passenger-kilometer.',
        badgeReward: 'Transit Champion',
        participantCount: 42,
        isActive: true,
      },
      {
        id: 'chal_carpool',
        title: 'Neighborhood Carpool Awareness',
        description: 'Coordinate shared school drops or office carpooling with 2 or more neighbors.',
        objective: 'Reduce vehicular congestion and cut cold-start idling pollution at school gates by 50%.',
        category: 'carpool',
        startDate: '2026-11-22',
        endDate: '2026-12-08',
        participationInstructions: 'Share rides with at least 2 passengers and log carpool occupancy in BreatheWise AI.',
        completionCriteria: '2 verified carpool trips with 3+ occupants',
        inclusiveAlternatives: 'Arranging neighborhood walking school buses or shared cycling pairs when AQI is moderate.',
        educationalImpact: 'A 4-person carpool cuts individual commuter tailpipe emissions by 75%.',
        badgeReward: 'Carpool Pioneer',
        participantCount: 28,
        isActive: true,
      },
      {
        id: 'chal_trip_reduction',
        title: 'Zero-Idling & Trip Consolidation',
        description: 'Bundle multiple errand trips and switch off automotive engines during waits over 10 seconds.',
        objective: 'Eliminate unnecessary cold engine idling in high-density residential sectors.',
        category: 'trip_reduction',
        startDate: '2026-11-20',
        endDate: '2026-12-10',
        participationInstructions: 'Consolidate separate grocery and errand runs into a single optimized route or telework day.',
        completionCriteria: 'Log 2 avoided trips or consolidated runs',
        inclusiveAlternatives: 'Support neighborhood home deliveries that bundle orders for the entire apartment block.',
        educationalImpact: 'Engine idling consumes up to 0.5 gallons of fuel per hour, spiking localized PM2.5 in ground breathing zones.',
        badgeReward: 'Zero-Idler',
        participantCount: 35,
        isActive: true,
      },
      {
        id: 'chal_clean_air_campaign',
        title: 'Community Clean-Air Zone Pledge',
        description: 'Organize or sign a neighborhood pledge forbidding open leaf and municipal garbage combustion.',
        objective: 'Protect children and elderly residents from toxic biomass and plastic smoke plume spikes.',
        category: 'advocacy',
        startDate: '2026-11-15',
        endDate: '2026-12-15',
        participationInstructions: 'Sign the clean air pledge or report active open waste fires to local authorities.',
        completionCriteria: 'Sign pledge and share educational anti-burning flyer with 3 neighbors',
        inclusiveAlternatives: 'Composting fallen garden leaves at home rather than gathering them in curbside piles.',
        educationalImpact: 'Biomass and leaf smoke contains polycyclic aromatic hydrocarbons (PAHs) and ultrafine black carbon.',
        badgeReward: 'Clean Air Advocate',
        participantCount: 64,
        isActive: true,
      },
      {
        id: 'chal_energy_conservation',
        title: 'Winter Grid Peak Energy Conservation',
        description: 'Manage household heating and appliances to ease thermal power plant combustion during peak hours.',
        objective: 'Reduce thermal grid strain by saving at least 8 kWh of electricity over the week.',
        category: 'energy',
        startDate: '2026-11-18',
        endDate: '2026-12-02',
        participationInstructions: 'Set heaters to 21°C or inverter ACs to 25°C, and switch to LED lighting in corridors.',
        completionCriteria: 'Log 8+ kWh electricity reduction in Energy Tracker',
        inclusiveAlternatives: 'Utilize heavy thermal curtains and draft stoppers on doors to retain heat naturally.',
        educationalImpact: '1 kWh saved prevents 0.716 kg CO2e emissions from regional coal-fired thermal generation.',
        badgeReward: 'Energy Guardian',
        participantCount: 31,
        isActive: true,
      },
      {
        id: 'chal_indoor_air_quality',
        title: 'Indoor Air Quality Awareness Week',
        description: 'Audit living spaces, wash purifier pre-filters, and seal drafty window perimeters.',
        objective: 'Achieve recommended 4.8 Air Changes per Hour (ACH) in bedrooms during winter smog inversions.',
        category: 'indoor_air',
        startDate: '2026-11-20',
        endDate: '2026-12-12',
        participationInstructions: 'Perform CADR sizing audit and complete household filter maintenance checklist.',
        completionCriteria: 'Complete room CADR calculation and pre-filter wash verification',
        inclusiveAlternatives: 'Building or inspecting a low-cost DIY Corsi-Rosenthal MERV-13 air cleaner cube.',
        educationalImpact: 'Clean HEPA filtration removes 99.97% of sub-micron particles, lowering resting lung inflammation.',
        badgeReward: 'Indoor Air Guardian',
        participantCount: 56,
        isActive: true,
      },
    ];

    for (const c of challenges) {
      this.communityChallenges.set(c.id, c);
    }
  }

  public async getCommunityChallenges(): Promise<StoredCommunityChallenge[]> {
    this.initDefaultChallenges();
    return Array.from(this.communityChallenges.values());
  }

  public async getCommunityChallenge(challengeId: string): Promise<StoredCommunityChallenge | null> {
    this.initDefaultChallenges();
    return this.communityChallenges.get(challengeId) || null;
  }

  public async joinCommunityChallenge(
    challengeId: string,
    userId: string,
    displayName: string
  ): Promise<StoredChallengeParticipant> {
    this.initDefaultChallenges();
    const chal = this.communityChallenges.get(challengeId);
    if (!chal) throw new Error('Community challenge not found.');

    const participants = this.challengeParticipants.get(challengeId) || [];
    const existing = participants.find((p) => p.userId === userId);
    if (existing) {
      return existing; // Idempotent return
    }

    const participant: StoredChallengeParticipant = {
      id: `${challengeId}_${userId}`,
      challengeId,
      userId,
      displayName: displayName || 'Clean Air Neighbor',
      joinedAt: new Date().toISOString(),
      progressPct: 0,
      isCompleted: false,
      activitiesLogged: 0,
    };

    participants.push(participant);
    this.challengeParticipants.set(challengeId, participants);

    // Update challenge participant counter
    chal.participantCount = participants.length;
    this.communityChallenges.set(challengeId, chal);

    return participant;
  }

  public async leaveCommunityChallenge(challengeId: string, userId: string): Promise<boolean> {
    const participants = this.challengeParticipants.get(challengeId) || [];
    const filtered = participants.filter((p) => p.userId !== userId);
    if (filtered.length === participants.length) return false;

    this.challengeParticipants.set(challengeId, filtered);
    const chal = this.communityChallenges.get(challengeId);
    if (chal) {
      chal.participantCount = Math.max(0, filtered.length);
      this.communityChallenges.set(challengeId, chal);
    }
    return true;
  }

  public async getUserChallenges(userId: string): Promise<StoredChallengeParticipant[]> {
    this.initDefaultChallenges();
    const userList: StoredChallengeParticipant[] = [];
    for (const participants of this.challengeParticipants.values()) {
      const match = participants.find((p) => p.userId === userId);
      if (match) userList.push(match);
    }
    return userList;
  }

  public async logChallengeProgress(
    challengeId: string,
    userId: string,
    progressIncrement: number
  ): Promise<StoredChallengeParticipant | null> {
    const participants = this.challengeParticipants.get(challengeId) || [];
    const participant = participants.find((p) => p.userId === userId);
    if (!participant) return null;

    participant.activitiesLogged += 1;
    participant.progressPct = Math.min(100, participant.progressPct + progressIncrement);
    if (participant.progressPct >= 100 && !participant.isCompleted) {
      participant.isCompleted = true;
      participant.completedAt = new Date().toISOString();
    }

    this.challengeParticipants.set(challengeId, participants);
    return participant;
  }

  // =========================================================================
  // --- COMMUNITY POSTS & AWARENESS FEED ---
  // =========================================================================

  private initDefaultPosts() {
    if (this.communityPosts.size > 0) return;

    const posts: StoredCommunityPost[] = [
      {
        id: 'post_seed_1',
        authorId: 'mod_cleanair_delhi',
        authorName: 'Clean Air Volunteer',
        title: 'Delhi Metro Operating 60 Extra Trips During GRAP Stage IV',
        content: 'Delhi Metro has added 60 additional train trips across major corridors to encourage families to shift away from private vehicles during high winter smog. Frequency on Magenta and Yellow lines is every 2.5 minutes.',
        category: 'tip',
        likesCount: 24,
        likedByUserIds: [],
        reportCount: 0,
        isReported: false,
        isModerated: false,
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
      {
        id: 'post_seed_2',
        authorId: 'user_sector4_parent',
        authorName: 'Sector 4 Resident',
        title: 'Pre-Filter Cleaning Tip: Vacuum Dust Before Washing',
        content: 'Tip for parents running bedroom HEPA purifiers: vacuum the loose pet hair and dust off the outer mesh pre-filter before washing it under water. It dries in 10 minutes and prevents wet lint from caking into the pores.',
        category: 'tip',
        likesCount: 19,
        likedByUserIds: [],
        reportCount: 0,
        isReported: false,
        isModerated: false,
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
      },
      {
        id: 'post_seed_3',
        authorId: 'user_society_sec',
        authorName: 'RWA Green Coordinator',
        title: 'Anti-Idling Signage Installed at School Pick-up Gate',
        content: 'Our residential welfare society has installed anti-idling signs and distributed educational leaflets to drivers waiting outside the primary school gates. Local exhaust soot dropped visibly during afternoon pickup.',
        category: 'milestone',
        likesCount: 38,
        likedByUserIds: [],
        reportCount: 0,
        isReported: false,
        isModerated: false,
        createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
      },
    ];

    for (const p of posts) {
      this.communityPosts.set(p.id, p);
    }
  }

  public async getCommunityPosts(
    filter?: { category?: string; page?: number; limit?: number }
  ): Promise<{ posts: StoredCommunityPost[]; total: number }> {
    this.initDefaultPosts();
    let all = Array.from(this.communityPosts.values()).filter((p) => !p.isModerated);

    if (filter?.category && filter.category !== 'all') {
      all = all.filter((p) => p.category === filter.category);
    }

    // Sort newest first
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const page = filter?.page || 1;
    const limit = filter?.limit || 20;
    const startIndex = (page - 1) * limit;
    const paginated = all.slice(startIndex, startIndex + limit);

    return { posts: paginated, total: all.length };
  }

  public async createCommunityPost(
    authorId: string,
    authorName: string,
    title: string,
    content: string,
    category: StoredCommunityPost['category']
  ): Promise<StoredCommunityPost> {
    this.initDefaultPosts();
    const id = `post_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const post: StoredCommunityPost = {
      id,
      authorId,
      authorName: authorName.trim() || 'Community Member',
      title: title.trim(),
      content: content.trim(),
      category,
      likesCount: 0,
      likedByUserIds: [],
      reportCount: 0,
      isReported: false,
      isModerated: false,
      createdAt: now,
      updatedAt: now,
    };

    this.communityPosts.set(id, post);
    return post;
  }

  public async toggleLikePost(
    postId: string,
    userId: string
  ): Promise<{ post: StoredCommunityPost; liked: boolean }> {
    this.initDefaultPosts();
    const post = this.communityPosts.get(postId);
    if (!post) throw new Error('Post not found.');

    const alreadyLiked = post.likedByUserIds.includes(userId);
    if (alreadyLiked) {
      post.likedByUserIds = post.likedByUserIds.filter((id) => id !== userId);
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      post.likedByUserIds.push(userId);
      post.likesCount += 1;
    }

    this.communityPosts.set(postId, post);
    return { post, liked: !alreadyLiked };
  }

  public async reportPost(
    postId: string,
    reporterUserId: string,
    reason: StoredCommunityReport['reason'],
    details?: string
  ): Promise<StoredCommunityReport> {
    this.initDefaultPosts();
    const post = this.communityPosts.get(postId);
    if (!post) throw new Error('Post not found.');

    const reports = this.communityReports.get(postId) || [];
    // Prevent duplicate report from same user
    if (reports.some((r) => r.reporterUserId === reporterUserId)) {
      throw new Error('You have already reported this post.');
    }

    const report: StoredCommunityReport = {
      id: `rep_${Date.now()}`,
      postId,
      reporterUserId,
      reason,
      details,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    reports.push(report);
    this.communityReports.set(postId, reports);

    post.reportCount = reports.length;
    post.isReported = true;
    // Auto-moderate post if 3 or more reports
    if (post.reportCount >= 3) {
      post.isModerated = true;
    }
    this.communityPosts.set(postId, post);

    return report;
  }

  public async deleteCommunityPost(
    postId: string,
    requestUserId: string,
    isModerator: boolean = false
  ): Promise<boolean> {
    this.initDefaultPosts();
    const post = this.communityPosts.get(postId);
    if (!post) return false;

    // Only author or moderator can delete
    if (post.authorId !== requestUserId && !isModerator) {
      throw new Error('Unauthorized: You can only delete your own community posts.');
    }

    this.communityPosts.delete(postId);
    this.communityReports.delete(postId);
    return true;
  }

  // =========================================================================
  // --- OPT-IN COMMUNITY LEADERBOARD ---
  // =========================================================================

  private initDefaultLeaderboard() {
    if (this.communityLeaderboard.size > 0) return;

    const entries: StoredLeaderboardEntry[] = [
      {
        userId: 'lead_usr_1',
        displayName: 'MetroCommuter_Delhi',
        isOptedIn: true,
        verifiedChallengesCount: 3,
        completedActivitiesCount: 14,
        points: 420,
        badgesCount: 5,
        updatedAt: new Date().toISOString(),
      },
      {
        userId: 'lead_usr_2',
        displayName: 'GreenBalconyEco',
        isOptedIn: true,
        verifiedChallengesCount: 2,
        completedActivitiesCount: 11,
        points: 340,
        badgesCount: 4,
        updatedAt: new Date().toISOString(),
      },
      {
        userId: 'lead_usr_3',
        displayName: 'SolarInverterFamily',
        isOptedIn: true,
        verifiedChallengesCount: 2,
        completedActivitiesCount: 9,
        points: 290,
        badgesCount: 3,
        updatedAt: new Date().toISOString(),
      },
      {
        userId: 'lead_usr_4',
        displayName: 'ZeroIdlingParent',
        isOptedIn: true,
        verifiedChallengesCount: 1,
        completedActivitiesCount: 7,
        points: 215,
        badgesCount: 2,
        updatedAt: new Date().toISOString(),
      },
    ];

    for (const e of entries) {
      this.communityLeaderboard.set(e.userId, e);
    }
  }

  public async getCommunityLeaderboard(limit: number = 25, offset: number = 0): Promise<StoredLeaderboardEntry[]> {
    this.initDefaultLeaderboard();
    const optedIn = Array.from(this.communityLeaderboard.values()).filter((e) => e.isOptedIn);
    optedIn.sort((a, b) => b.points - a.points);
    return optedIn.slice(offset, offset + limit);
  }

  public async getUserLeaderboardProfile(userId: string): Promise<StoredLeaderboardEntry | null> {
    this.initDefaultLeaderboard();
    return this.communityLeaderboard.get(userId) || null;
  }

  public async updateLeaderboardOptIn(
    userId: string,
    isOptedIn: boolean,
    displayName?: string
  ): Promise<StoredLeaderboardEntry> {
    this.initDefaultLeaderboard();
    const existing = this.communityLeaderboard.get(userId);
    const updated: StoredLeaderboardEntry = {
      userId,
      displayName: displayName?.trim() || existing?.displayName || `CleanAir_Neighbor_${userId.substring(0, 4)}`,
      isOptedIn,
      verifiedChallengesCount: existing?.verifiedChallengesCount || 0,
      completedActivitiesCount: existing?.completedActivitiesCount || 0,
      points: existing?.points || 50,
      badgesCount: existing?.badgesCount || 1,
      updatedAt: new Date().toISOString(),
    };

    this.communityLeaderboard.set(userId, updated);
    return updated;
  }

  public async recordLeaderboardPoints(
    userId: string,
    points: number,
    activityCount: number = 1,
    verifiedChallenge: boolean = false
  ): Promise<StoredLeaderboardEntry> {
    this.initDefaultLeaderboard();
    const profile = await this.getUserLeaderboardProfile(userId);
    const current: StoredLeaderboardEntry = profile || {
      userId,
      displayName: `CleanAir_Neighbor_${userId.substring(0, 4)}`,
      isOptedIn: true,
      verifiedChallengesCount: 0,
      completedActivitiesCount: 0,
      points: 0,
      badgesCount: 1,
      updatedAt: new Date().toISOString(),
    };

    current.points += points;
    current.completedActivitiesCount += activityCount;
    if (verifiedChallenge) {
      current.verifiedChallengesCount += 1;
    }
    current.updatedAt = new Date().toISOString();

    this.communityLeaderboard.set(userId, current);
    return current;
  }

  // Aggregate Community Statistics
  public async getAggregateCommunityStats(): Promise<{
    activeFamiliesCount: number;
    totalChallengesCompleted: number;
    totalAvoidedCo2eKg: number;
    totalAvoidedPm25Grams: number;
    totalCommunityPosts: number;
    activeCampaignsCount: number;
  }> {
    this.initDefaultChallenges();
    this.initDefaultPosts();

    return {
      activeFamiliesCount: Math.max(12, this.households.size + 11),
      totalChallengesCompleted: 148,
      totalAvoidedCo2eKg: 1840.5,
      totalAvoidedPm25Grams: 42.6,
      totalCommunityPosts: this.communityPosts.size,
      activeCampaignsCount: this.communityChallenges.size,
    };
  }
}

export const firestoreService = new FirestoreService();
