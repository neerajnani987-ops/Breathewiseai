const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface HouseholdMember {
  id: string;
  householdId: string;
  userId: string;
  displayName: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
}

export interface Household {
  id: string;
  name: string;
  ownerId: string;
  cityName: string;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdInvitation {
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

export interface HouseholdTask {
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

export interface FamilyDashboardData {
  inHousehold: boolean;
  household?: Household;
  membership?: HouseholdMember;
  members?: HouseholdMember[];
  tasks?: HouseholdTask[];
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
  activeInvitation?: HouseholdInvitation | null;
}

export interface CommunityChallenge {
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
  isJoined?: boolean;
  progressPct?: number;
  isCompleted?: boolean;
}

export interface CommunityPost {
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

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  isOptedIn: boolean;
  verifiedChallengesCount: number;
  completedActivitiesCount: number;
  points: number;
  badgesCount: number;
  updatedAt: string;
}

export interface CommunityDashboardData {
  challenges: CommunityChallenge[];
  recentPosts: CommunityPost[];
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
  leaderboardPreview: LeaderboardEntry[];
  userLeaderboardStatus?: LeaderboardEntry | null;
}

export const familyCommunityService = {
  // Household
  async getHouseholdDashboard(): Promise<FamilyDashboardData> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/dashboard`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load household dashboard.');
    }
    const json = await res.json();
    return json.data;
  },

  async createHousehold(payload: { name: string; cityName?: string; ownerDisplayName?: string }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/household`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to create household.');
    }
    const json = await res.json();
    return json.data;
  },

  async createInvitation(householdId: string): Promise<HouseholdInvitation> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/invitation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to generate invitation.');
    }
    const json = await res.json();
    return json.data;
  },

  async joinHousehold(payload: { code: string; displayName: string }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to join household.');
    }
    const json = await res.json();
    return json.data;
  },

  async updateMemberRole(householdId: string, userId: string, newRole: 'admin' | 'member'): Promise<HouseholdMember> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/members/${userId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdId, newRole }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to update member role.');
    }
    const json = await res.json();
    return json.data;
  },

  async removeMember(householdId: string, userId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/members/${userId}?householdId=${householdId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to remove member.');
    }
    return true;
  },

  async deleteHousehold(householdId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/${householdId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to delete household.');
    }
    return true;
  },

  // Tasks
  async createTask(householdId: string, task: Partial<HouseholdTask>): Promise<HouseholdTask> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/${householdId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to create task.');
    }
    const json = await res.json();
    return json.data;
  },

  async toggleTask(householdId: string, taskId: string): Promise<HouseholdTask> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/${householdId}/tasks/${taskId}/toggle`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to toggle task.');
    }
    const json = await res.json();
    return json.data;
  },

  async deleteTask(householdId: string, taskId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/family-community/household/${householdId}/tasks/${taskId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to delete task.');
    }
    return true;
  },

  // Community
  async getCommunityDashboard(): Promise<CommunityDashboardData> {
    const res = await fetch(`${API_BASE_URL}/family-community/community/dashboard`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load community dashboard.');
    }
    const json = await res.json();
    return json.data;
  },

  async getChallenges(): Promise<CommunityChallenge[]> {
    const res = await fetch(`${API_BASE_URL}/family-community/challenges`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load challenges.');
    }
    const json = await res.json();
    return json.data;
  },

  async joinChallenge(challengeId: string, displayName: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/challenges/${challengeId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to join challenge.');
    }
    const json = await res.json();
    return json.data;
  },

  async leaveChallenge(challengeId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/family-community/challenges/${challengeId}/leave`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to leave challenge.');
    }
    return true;
  },

  async logChallengeProgress(challengeId: string, increment: number = 34): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/challenges/${challengeId}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressIncrement: increment }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to log challenge progress.');
    }
    const json = await res.json();
    return json.data;
  },

  // Posts
  async getPosts(category?: string, page?: number, limit?: number): Promise<{ posts: CommunityPost[]; total: number }> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (page) params.append('page', String(page));
    if (limit) params.append('limit', String(limit));

    const res = await fetch(`${API_BASE_URL}/family-community/posts?${params.toString()}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load posts.');
    }
    const json = await res.json();
    return { posts: json.data, total: json.meta?.total || json.data.length };
  },

  async createPost(payload: { title: string; content: string; category: string; authorName?: string }): Promise<CommunityPost> {
    const res = await fetch(`${API_BASE_URL}/family-community/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to create post.');
    }
    const json = await res.json();
    return json.data;
  },

  async toggleLikePost(postId: string): Promise<{ post: CommunityPost; liked: boolean }> {
    const res = await fetch(`${API_BASE_URL}/family-community/posts/${postId}/like`, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to like post.');
    }
    const json = await res.json();
    return json.data;
  },

  async reportPost(postId: string, payload: { reason: string; details?: string }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/posts/${postId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to report post.');
    }
    const json = await res.json();
    return json.data;
  },

  async deletePost(postId: string): Promise<boolean> {
    const res = await fetch(`${API_BASE_URL}/family-community/posts/${postId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to delete post.');
    }
    return true;
  },

  // Leaderboard
  async getLeaderboard(limit: number = 25): Promise<LeaderboardEntry[]> {
    const res = await fetch(`${API_BASE_URL}/family-community/leaderboard?limit=${limit}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to load leaderboard.');
    }
    const json = await res.json();
    return json.data;
  },

  async updateLeaderboardOptIn(isOptedIn: boolean, displayName?: string): Promise<LeaderboardEntry> {
    const res = await fetch(`${API_BASE_URL}/family-community/leaderboard/opt-in`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isOptedIn, displayName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to update leaderboard settings.');
    }
    const json = await res.json();
    return json.data;
  },

  // AI Family Suggestions
  async getAiFamilySuggestions(cityName: string = 'Delhi', hasVulnerableMembers: boolean = false, commuteMode: string = 'public_transit'): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/family-community/ai-suggestions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cityName, hasVulnerableMembers, commuteMode }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Failed to get AI family suggestions.');
    }
    const json = await res.json();
    return json.data;
  },
};
