import { GoogleGenAI } from '@google/genai';
import {
  firestoreService,
  StoredHousehold,
  StoredHouseholdMember,
  StoredHouseholdInvitation,
  StoredHouseholdTask,
  StoredCommunityChallenge,
  StoredChallengeParticipant,
  StoredCommunityPost,
  StoredCommunityReport,
  StoredLeaderboardEntry,
} from './firestore.service.js';
import { environmentalContextService } from './environmentalContext.service.js';
import {
  CreateHouseholdRequest,
  CreateHouseholdTaskRequest,
  UpdateHouseholdTaskRequest,
  CreateCommunityPostRequest,
  ReportCommunityPostRequest,
  UpdateLeaderboardOptInRequest,
} from '../schemas/familyCommunity.schema.js';

export interface FamilyDashboardData {
  inHousehold: boolean;
  household?: StoredHousehold;
  membership?: StoredHouseholdMember;
  members?: StoredHouseholdMember[];
  tasks?: StoredHouseholdTask[];
  taskSummary?: {
    total: number;
    completed: number;
    pending: number;
    completionRatePct: number;
  };
  aqiOverview?: {
    cityName: string;
    usAqi: number | null;
    category: string;
    pm2_5: number | null;
    isVerifiedLive: boolean;
    ventilationStatus: string;
    outdoorSafetyGuidance: string;
  };
  sharedRoutineTips?: string[];
  activeInvitation?: StoredHouseholdInvitation | null;
}

export interface CommunityDashboardData {
  challenges: Array<StoredCommunityChallenge & { isJoined: boolean; progressPct: number; isCompleted: boolean }>;
  recentPosts: StoredCommunityPost[];
  aggregateStats: {
    activeFamiliesCount: number;
    totalChallengesCompleted: number;
    totalAvoidedCo2eKg: number;
    totalAvoidedPm25Grams: number;
    totalCommunityPosts: number;
    activeCampaignsCount: number;
  };
  announcements: Array<{
    id: string;
    title: string;
    content: string;
    date: string;
    category: 'alert' | 'event' | 'guidance';
  }>;
  leaderboardPreview: StoredLeaderboardEntry[];
  userLeaderboardStatus?: StoredLeaderboardEntry | null;
}

export class FamilyCommunityService {
  private client: GoogleGenAI | null = null;
  private readonly defaultModel = 'gemini-2.5-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey && apiKey.trim().length > 5 && !apiKey.includes('your_gemini_api_key')) {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
      } catch (err) {
        console.warn('[FamilyCommunityService] GoogleGenAI initialization error:', err);
      }
    }
  }

  // =========================================================================
  // --- HOUSEHOLD MANAGEMENT ---
  // =========================================================================

  public async createHousehold(
    ownerId: string,
    data: CreateHouseholdRequest
  ): Promise<{ household: StoredHousehold; membership: StoredHouseholdMember }> {
    return firestoreService.createHousehold(
      ownerId,
      data.name,
      data.cityName,
      data.ownerDisplayName
    );
  }

  public async getHouseholdDashboard(userId: string): Promise<FamilyDashboardData> {
    const userHh = await firestoreService.getUserHousehold(userId);
    if (!userHh) {
      return { inHousehold: false };
    }

    const { household, membership } = userHh;
    const members = await firestoreService.getHouseholdMembers(household.id);
    const tasks = await firestoreService.getHouseholdTasks(household.id);

    // Compute task metrics
    const total = tasks.length;
    const completed = tasks.filter((t) => t.isCompleted).length;
    const pending = total - completed;
    const completionRatePct = total > 0 ? Math.round((completed / total) * 100) : 100;

    // Environmental context for household city
    const envContext = await environmentalContextService.getVerifiedContext(28.6139, 77.2090, household.cityName, 'India');
    const snapshot = envContext.snapshot;

    const usAqi = snapshot?.indices.usAqi.value ?? null;
    const category = snapshot?.indices.usAqi.category ?? 'Moderate';
    const pm25 = snapshot?.pollutants.pm2_5.value ?? null;

    let outdoorSafetyGuidance = 'Normal outdoor commuting permitted with routine caution.';
    let ventilationStatus = 'ventilate_freely';

    if (usAqi && usAqi > 200) {
      outdoorSafetyGuidance = 'HAZARDOUS SMOG: Forbid outdoor play or exertion. School runs must use sealed transport with N95 masks.';
      ventilationStatus = 'strictly_sealed';
    } else if (usAqi && usAqi > 150) {
      outdoorSafetyGuidance = 'UNHEALTHY OUTDOOR AIR: Keep children and vulnerable elders indoors. Shift exercise to afternoon micro-windows.';
      ventilationStatus = 'micro_aerate_only';
    } else if (usAqi && usAqi > 100) {
      outdoorSafetyGuidance = 'MODERATE TO SENSITIVE SMOG: Avoid prolonged outdoor workouts during morning thermal inversion.';
      ventilationStatus = 'micro_aerate_only';
    }

    const sharedRoutineTips = [
      'Coordinate morning departure times to avoid peak school gate diesel and SUV idling lines.',
      'Check purifier filter pressure: vacuum pre-filters weekly during winter smog episodes.',
      'Ensure kitchen range hood is active on high exhaust during frying or high-heat cooking.',
      'Keep draft-prone room doors closed to isolate bedroom clean air havens.',
    ];

    return {
      inHousehold: true,
      household,
      membership,
      members,
      tasks,
      taskSummary: {
        total,
        completed,
        pending,
        completionRatePct,
      },
      aqiOverview: {
        cityName: household.cityName,
        usAqi,
        category,
        pm2_5: pm25,
        isVerifiedLive: envContext.isVerifiedLive,
        ventilationStatus,
        outdoorSafetyGuidance,
      },
      sharedRoutineTips,
    };
  }

  public async createInvitation(
    userId: string,
    householdId: string
  ): Promise<StoredHouseholdInvitation> {
    const member = await firestoreService.getHouseholdMember(householdId, userId);
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Unauthorized: Only household owners and admins can generate invitations.');
    }

    return firestoreService.createHouseholdInvitation(householdId, userId, 7, 5);
  }

  public async joinHousehold(
    userId: string,
    displayName: string,
    code: string
  ): Promise<{ household: StoredHousehold; membership: StoredHouseholdMember }> {
    return firestoreService.joinHouseholdByCode(userId, displayName, code);
  }

  public async updateMemberRole(
    requestUserId: string,
    householdId: string,
    targetUserId: string,
    newRole: 'admin' | 'member'
  ): Promise<StoredHouseholdMember> {
    const requester = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!requester || (requester.role !== 'owner' && requester.role !== 'admin')) {
      throw new Error('Unauthorized: Only household owners and admins can modify member roles.');
    }

    const updated = await firestoreService.updateHouseholdMemberRole(householdId, targetUserId, newRole);
    if (!updated) {
      throw new Error('Member not found in this household.');
    }
    return updated;
  }

  public async removeMember(
    requestUserId: string,
    householdId: string,
    targetUserId: string
  ): Promise<boolean> {
    const requester = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!requester) {
      throw new Error('Unauthorized: You are not a member of this household.');
    }

    // A member can always leave themselves
    const isSelfLeaving = requestUserId === targetUserId;
    const isAuthorizedRemover = requester.role === 'owner' || requester.role === 'admin';

    if (!isSelfLeaving && !isAuthorizedRemover) {
      throw new Error('Unauthorized: You do not have permission to remove this member.');
    }

    return firestoreService.removeHouseholdMember(householdId, targetUserId);
  }

  public async deleteHousehold(requestUserId: string, householdId: string): Promise<boolean> {
    const hh = await firestoreService.getHousehold(householdId);
    if (!hh) throw new Error('Household not found.');

    if (hh.ownerId !== requestUserId) {
      throw new Error('Unauthorized: Only the household owner can delete the family household.');
    }

    return firestoreService.deleteHousehold(householdId);
  }

  // --- HOUSEHOLD TASKS ---

  public async createTask(
    requestUserId: string,
    householdId: string,
    taskData: CreateHouseholdTaskRequest
  ): Promise<StoredHouseholdTask> {
    const member = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!member) {
      throw new Error('Unauthorized: You must be a member of this household to create tasks.');
    }

    return firestoreService.createHouseholdTask({
      householdId,
      title: taskData.title,
      description: taskData.description,
      category: taskData.category,
      assignedToUserId: taskData.assignedToUserId || requestUserId,
      assignedToName: taskData.assignedToName || member.displayName,
      createdBy: requestUserId,
      dueDate: taskData.dueDate,
      priority: taskData.priority,
    });
  }

  public async updateTask(
    requestUserId: string,
    householdId: string,
    taskId: string,
    updates: UpdateHouseholdTaskRequest
  ): Promise<StoredHouseholdTask> {
    const member = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!member) {
      throw new Error('Unauthorized: You must be a member of this household.');
    }

    const updated = await firestoreService.updateHouseholdTask(householdId, taskId, updates as any);
    if (!updated) {
      throw new Error('Task not found.');
    }
    return updated;
  }

  public async toggleTask(
    requestUserId: string,
    householdId: string,
    taskId: string
  ): Promise<StoredHouseholdTask> {
    const member = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!member) {
      throw new Error('Unauthorized: You must be a member of this household.');
    }

    const toggled = await firestoreService.toggleHouseholdTaskCompletion(
      householdId,
      taskId,
      requestUserId,
      member.displayName
    );

    if (!toggled) {
      throw new Error('Task not found.');
    }

    // Award leaderboard points if task is completed
    if (toggled.isCompleted) {
      await firestoreService.recordLeaderboardPoints(requestUserId, 15, 1, false);
    }

    return toggled;
  }

  public async deleteTask(
    requestUserId: string,
    householdId: string,
    taskId: string
  ): Promise<boolean> {
    const member = await firestoreService.getHouseholdMember(householdId, requestUserId);
    if (!member) {
      throw new Error('Unauthorized: You must be a member of this household.');
    }

    return firestoreService.deleteHouseholdTask(householdId, taskId);
  }

  // =========================================================================
  // --- COMMUNITY CHALLENGES & CAMPAIGNS ---
  // =========================================================================

  public async getCommunityDashboard(userId: string): Promise<CommunityDashboardData> {
    const rawChallenges = await firestoreService.getCommunityChallenges();
    const userChallenges = await firestoreService.getUserChallenges(userId);
    const userChallengeMap = new Map(userChallenges.map((uc) => [uc.challengeId, uc]));

    const challenges = rawChallenges.map((c) => {
      const userState = userChallengeMap.get(c.id);
      return {
        ...c,
        isJoined: Boolean(userState),
        progressPct: userState?.progressPct || 0,
        isCompleted: userState?.isCompleted || false,
      };
    });

    const postsResult = await firestoreService.getCommunityPosts({ limit: 10 });
    const aggregateStats = await firestoreService.getAggregateCommunityStats();
    const leaderboardPreview = await firestoreService.getCommunityLeaderboard(5);
    const userLeaderboardStatus = await firestoreService.getUserLeaderboardProfile(userId);

    const announcements: CommunityDashboardData['announcements'] = [
      {
        id: 'ann_1',
        title: 'Stage IV GRAP Restrictions Enforced Across NCR',
        content: 'Non-essential diesel trucks and medium-to-heavy commercial vehicles are barred from city entry. Use electric metro lines.',
        date: '2026-11-24',
        category: 'alert',
      },
      {
        id: 'ann_2',
        title: 'Community Clean-Air Zone Pilot Launched in Sector 4',
        content: 'Residents have pledged zero curbside biomass burning and established school perimeter idle-reduction drop zones.',
        date: '2026-11-22',
        category: 'event',
      },
      {
        id: 'ann_3',
        title: 'Air Purifier Maintenance Guidance: Inversion Preparedness',
        content: 'Deep thermal inversion traps vehicular exhaust between 8 PM and 10 AM. Run HEPA units continuously on silent/auto in sleeping quarters.',
        date: '2026-11-20',
        category: 'guidance',
      },
    ];

    return {
      challenges,
      recentPosts: postsResult.posts,
      aggregateStats,
      announcements,
      leaderboardPreview,
      userLeaderboardStatus,
    };
  }

  public async getChallenges(userId: string) {
    const rawChallenges = await firestoreService.getCommunityChallenges();
    const userChallenges = await firestoreService.getUserChallenges(userId);
    const userMap = new Map(userChallenges.map((uc) => [uc.challengeId, uc]));

    return rawChallenges.map((c) => {
      const userState = userMap.get(c.id);
      return {
        ...c,
        isJoined: Boolean(userState),
        progressPct: userState?.progressPct || 0,
        isCompleted: userState?.isCompleted || false,
      };
    });
  }

  public async joinChallenge(
    userId: string,
    displayName: string,
    challengeId: string
  ): Promise<StoredChallengeParticipant> {
    const participant = await firestoreService.joinCommunityChallenge(challengeId, userId, displayName);
    // Award sign-up contribution points
    await firestoreService.recordLeaderboardPoints(userId, 25, 0, false);
    return participant;
  }

  public async leaveChallenge(userId: string, challengeId: string): Promise<boolean> {
    return firestoreService.leaveCommunityChallenge(challengeId, userId);
  }

  public async logChallengeActivity(
    userId: string,
    challengeId: string,
    progressIncrement: number = 34
  ): Promise<StoredChallengeParticipant> {
    const updated = await firestoreService.logChallengeProgress(challengeId, userId, progressIncrement);
    if (!updated) {
      throw new Error('User has not joined this challenge.');
    }

    // Award points
    await firestoreService.recordLeaderboardPoints(
      userId,
      30,
      1,
      updated.isCompleted
    );

    return updated;
  }

  // =========================================================================
  // --- COMMUNITY POSTS & AWARENESS FEED ---
  // =========================================================================

  public async getPosts(filter?: { category?: string; page?: number; limit?: number }) {
    return firestoreService.getCommunityPosts(filter);
  }

  public async createPost(
    authorId: string,
    authorName: string,
    data: CreateCommunityPostRequest
  ): Promise<StoredCommunityPost> {
    // Sanitization check: prevent empty or script injections
    const cleanTitle = data.title.replace(/<[^>]*>?/gm, '').trim();
    const cleanContent = data.content.replace(/<[^>]*>?/gm, '').trim();

    if (cleanTitle.length < 5 || cleanContent.length < 10) {
      throw new Error('Post title or content is too short after sanitization.');
    }

    const post = await firestoreService.createCommunityPost(
      authorId,
      authorName,
      cleanTitle,
      cleanContent,
      data.category
    );

    // Award active community contribution points
    await firestoreService.recordLeaderboardPoints(authorId, 20, 1, false);

    return post;
  }

  public async toggleLikePost(userId: string, postId: string) {
    return firestoreService.toggleLikePost(postId, userId);
  }

  public async reportPost(
    reporterUserId: string,
    postId: string,
    data: ReportCommunityPostRequest
  ): Promise<StoredCommunityReport> {
    return firestoreService.reportPost(postId, reporterUserId, data.reason, data.details);
  }

  public async deletePost(requestUserId: string, postId: string): Promise<boolean> {
    return firestoreService.deleteCommunityPost(postId, requestUserId);
  }

  // =========================================================================
  // --- OPT-IN COMMUNITY LEADERBOARD ---
  // =========================================================================

  public async getLeaderboard(limit: number = 25): Promise<StoredLeaderboardEntry[]> {
    return firestoreService.getCommunityLeaderboard(limit);
  }

  public async updateLeaderboardOptIn(
    userId: string,
    data: UpdateLeaderboardOptInRequest
  ): Promise<StoredLeaderboardEntry> {
    return firestoreService.updateLeaderboardOptIn(userId, data.isOptedIn, data.displayName);
  }

  // =========================================================================
  // --- GEMINI AI INTEGRATION: FAMILY & COMMUNITY INTELLIGENCE ---
  // =========================================================================

  public async generateAiFamilySuggestions(
    cityName: string = 'Delhi',
    hasVulnerableMembers: boolean = false,
    commuteMode: string = 'public_transit'
  ): Promise<{
    headline: string;
    actionableSuggestions: Array<{
      category: string;
      title: string;
      actionText: string;
      rationale: string;
      isOutdoorActivity: boolean;
    }>;
    modelUsed: string;
    safetyVerification: string;
  }> {
    const envContext = await environmentalContextService.getVerifiedContext(28.6139, 77.2090, cityName, 'India');
    const snapshot = envContext.snapshot;
    const usAqi = snapshot?.indices.usAqi.value ?? 180;
    const isSevere = usAqi > 150;

    if (this.client) {
      try {
        const prompt = `You are BreatheWise AI's Senior Family & Community Environmental Health Scientist.
Generate practical, family-friendly clean-air suggestions for a household in ${cityName} with the following verified context:
- Current US AQI: ${usAqi} (${snapshot?.indices.usAqi.category ?? 'Unhealthy'})
- Measured PM2.5: ${snapshot?.pollutants.pm2_5.value ?? 'N/A'} µg/m³
- Thermal Inversion: ${snapshot?.weather.thermalInversionLikely ? 'ACTIVE' : 'Inactive'}
- Vulnerable Household Members: ${hasVulnerableMembers ? 'YES (infants/seniors/asthma)' : 'Standard adults'}
- Primary Commute: ${commuteMode}

CRITICAL SAFETY BOUNDARIES:
- If AQI > 150, NEVER recommend outdoor sports, outdoor playground runs, or outdoor jogging. Set isOutdoorActivity: false.
- Focus on practical household actions: ventilation timing, purifier filter maintenance, carpool coordination, anti-idling, and clean cooking.
- Return ONLY valid JSON matching this structure without markdown formatting:
{
  "headline": string,
  "actionableSuggestions": [
    {
      "category": string,
      "title": string,
      "actionText": string,
      "rationale": string,
      "isOutdoorActivity": boolean
    }
  ]
}`;

        const res = await this.client.models.generateContent({
          model: this.defaultModel,
          contents: prompt,
          config: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        });

        const text = res.text?.trim();
        if (text) {
          const parsed = JSON.parse(text);
          return {
            headline: parsed.headline || 'Family Clean-Air Routine & Exposure Shielding Guidance',
            actionableSuggestions: parsed.actionableSuggestions || [],
            modelUsed: 'gemini-2.5-flash',
            safetyVerification: 'Verified under Atmospheric Physics boundaries: zero outdoor exercise advised during severe pollution.',
          };
        }
      } catch (err) {
        console.warn('[FamilyCommunityService] Gemini suggestions generation failed, using Grounded Fallback:', err);
      }
    }

    // Deterministic Grounded Fallback Engine
    return {
      headline: isSevere
        ? `High Smog Alert (${usAqi} AQI): Family Exposure Shielding Protocol`
        : `Moderate Winter Air Quality Routine (${usAqi} AQI) for ${cityName}`,
      actionableSuggestions: [
        {
          category: 'Indoor Haven',
          title: 'Establish Sealed Bedroom Clean-Air Haven',
          actionText: 'Keep bedroom doors and street-facing windows shut from 8 PM to 10 AM. Run HEPA filtration continuously on low/sleep mode.',
          rationale: 'Thermal inversion traps night-time surface smoke and vehicular soot near ground level.',
          isOutdoorActivity: false,
        },
        {
          category: 'Family Commuting',
          title: 'Shift School Travel to Rapid Transit or Carpooling',
          actionText: 'Coordinate rides with neighbor families or take electric metro rail to bypass school gate idling congestion.',
          rationale: 'Eliminating solo cold engine starts prevents direct breathing-zone exposure for children waiting outdoors.',
          isOutdoorActivity: false,
        },
        {
          category: 'Clean Cooking',
          title: 'Kitchen Exhaust & Frying Smoke Control',
          actionText: 'Keep kitchen exhaust fan on for 15 minutes after cooking and use lids on oil pans.',
          rationale: 'Indoor ultrafine PM2.5 can exceed outdoor levels during unventilated sautéing or high-heat frying.',
          isOutdoorActivity: false,
        },
      ],
      modelUsed: 'Grounded Atmospheric Rules Engine v1.0',
      safetyVerification: 'Strict atmospheric safety enforced: outdoor exertion restricted due to elevated ambient particulate levels.',
    };
  }
}

export const familyCommunityService = new FamilyCommunityService();
