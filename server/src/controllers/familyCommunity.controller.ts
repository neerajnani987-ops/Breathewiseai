import { Request, Response } from 'express';
import { familyCommunityService } from '../services/familyCommunity.service.js';
import {
  createHouseholdSchema,
  joinHouseholdSchema,
  updateMemberRoleSchema,
  createHouseholdTaskSchema,
  updateHouseholdTaskSchema,
  createCommunityPostSchema,
  reportCommunityPostSchema,
  updateLeaderboardOptInSchema,
  aiFamilySuggestionsSchema,
} from '../schemas/familyCommunity.schema.js';

// --- HOUSEHOLD CONTROLLERS ---

export const createHousehold = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = createHouseholdSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid household creation parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const result = await familyCommunityService.createHousehold(userId, parseResult.data);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('already a member') ? 409 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: statusCode === 409 ? 'ALREADY_IN_HOUSEHOLD' : 'HOUSEHOLD_CREATE_ERROR', message: error.message },
    });
  }
};

export const getHouseholdDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const dashboard = await familyCommunityService.getHouseholdDashboard(userId);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'HOUSEHOLD_DASHBOARD_ERROR', message: error.message },
    });
  }
};

export const createInvitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const householdId = req.body.householdId;
    if (!householdId) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_HOUSEHOLD_ID', message: 'householdId is required.' },
      });
      return;
    }

    const invitation = await familyCommunityService.createInvitation(userId, householdId);
    res.status(201).json({
      success: true,
      data: invitation,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'INVITATION_ERROR', message: error.message },
    });
  }
};

export const joinHousehold = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = joinHouseholdSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid join household payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const result = await familyCommunityService.joinHousehold(
      userId,
      parseResult.data.displayName,
      parseResult.data.code
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('already in another household') || error.message.includes('already a member')
      ? 409
      : error.message.includes('expired') || error.message.includes('Invalid')
      ? 400
      : 500;

    res.status(statusCode).json({
      success: false,
      error: { code: 'JOIN_HOUSEHOLD_ERROR', message: error.message },
    });
  }
};

export const updateMemberRole = async (req: Request, res: Response): Promise<void> => {
  try {
    const requestUserId = req.user?.uid || 'guest_anonymous_user';
    const targetUserId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    const householdId = req.body.householdId;

    const parseResult = updateMemberRoleSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid role update payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const updated = await familyCommunityService.updateMemberRole(
      requestUserId,
      householdId,
      targetUserId,
      parseResult.data.newRole
    );

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'ROLE_UPDATE_ERROR', message: error.message },
    });
  }
};

export const removeMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const requestUserId = req.user?.uid || 'guest_anonymous_user';
    const targetUserId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    const householdId = (req.query.householdId as string) || req.body.householdId;

    if (!householdId) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_HOUSEHOLD_ID', message: 'householdId query parameter or body is required.' },
      });
      return;
    }

    const success = await familyCommunityService.removeMember(requestUserId, householdId, targetUserId);
    res.status(200).json({
      success,
      data: { userId: targetUserId, removed: success },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'REMOVE_MEMBER_ERROR', message: error.message },
    });
  }
};

export const deleteHousehold = async (req: Request, res: Response): Promise<void> => {
  try {
    const requestUserId = req.user?.uid || 'guest_anonymous_user';
    const householdId = Array.isArray(req.params.householdId) ? req.params.householdId[0] : req.params.householdId;

    const success = await familyCommunityService.deleteHousehold(requestUserId, householdId);
    res.status(200).json({
      success,
      data: { householdId, deleted: success },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'DELETE_HOUSEHOLD_ERROR', message: error.message },
    });
  }
};

// --- HOUSEHOLD TASKS CONTROLLERS ---

export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const householdId = Array.isArray(req.params.householdId) ? req.params.householdId[0] : req.params.householdId;
    const parseResult = createHouseholdTaskSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid task parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const task = await familyCommunityService.createTask(userId, householdId, parseResult.data);
    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'CREATE_TASK_ERROR', message: error.message },
    });
  }
};

export const toggleTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const householdId = Array.isArray(req.params.householdId) ? req.params.householdId[0] : req.params.householdId;
    const taskId = Array.isArray(req.params.taskId) ? req.params.taskId[0] : req.params.taskId;

    const task = await familyCommunityService.toggleTask(userId, householdId, taskId);
    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'TOGGLE_TASK_ERROR', message: error.message },
    });
  }
};

export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const householdId = Array.isArray(req.params.householdId) ? req.params.householdId[0] : req.params.householdId;
    const taskId = Array.isArray(req.params.taskId) ? req.params.taskId[0] : req.params.taskId;

    const success = await familyCommunityService.deleteTask(userId, householdId, taskId);
    res.status(200).json({
      success,
      data: { taskId, deleted: success },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'DELETE_TASK_ERROR', message: error.message },
    });
  }
};

// --- COMMUNITY CONTROLLERS ---

export const getCommunityDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const dashboard = await familyCommunityService.getCommunityDashboard(userId);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'COMMUNITY_DASHBOARD_ERROR', message: error.message },
    });
  }
};

export const getChallenges = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const challenges = await familyCommunityService.getChallenges(userId);

    res.status(200).json({
      success: true,
      data: challenges,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CHALLENGES_ERROR', message: error.message },
    });
  }
};

export const joinChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const challengeId = Array.isArray(req.params.challengeId) ? req.params.challengeId[0] : req.params.challengeId;
    const displayName = req.body.displayName || 'Clean Air Neighbor';

    const participant = await familyCommunityService.joinChallenge(userId, displayName, challengeId);
    res.status(200).json({
      success: true,
      data: participant,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'JOIN_CHALLENGE_ERROR', message: error.message },
    });
  }
};

export const leaveChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const challengeId = Array.isArray(req.params.challengeId) ? req.params.challengeId[0] : req.params.challengeId;

    const success = await familyCommunityService.leaveChallenge(userId, challengeId);
    res.status(200).json({
      success,
      data: { challengeId, left: success },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'LEAVE_CHALLENGE_ERROR', message: error.message },
    });
  }
};

export const logChallengeProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const challengeId = Array.isArray(req.params.challengeId) ? req.params.challengeId[0] : req.params.challengeId;
    const increment = Number(req.body.progressIncrement) || 34;

    const participant = await familyCommunityService.logChallengeActivity(userId, challengeId, increment);
    res.status(200).json({
      success: true,
      data: participant,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CHALLENGE_PROGRESS_ERROR', message: error.message },
    });
  }
};

// --- COMMUNITY POSTS CONTROLLERS ---

export const getPosts = async (req: Request, res: Response): Promise<void> => {
  try {
    const category = req.query.category as string | undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await familyCommunityService.getPosts({ category, page, limit });
    res.status(200).json({
      success: true,
      data: result.posts,
      meta: { total: result.total, page, limit },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'POSTS_ERROR', message: error.message },
    });
  }
};

export const createPost = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const authorName = req.body.authorName || 'Community Member';
    const parseResult = createCommunityPostSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid post content.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const post = await familyCommunityService.createPost(userId, authorName, parseResult.data);
    res.status(201).json({
      success: true,
      data: post,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CREATE_POST_ERROR', message: error.message },
    });
  }
};

export const toggleLikePost = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const postId = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;

    const result = await familyCommunityService.toggleLikePost(userId, postId);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'LIKE_POST_ERROR', message: error.message },
    });
  }
};

export const reportPost = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const postId = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
    const parseResult = reportCommunityPostSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid post report parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const report = await familyCommunityService.reportPost(userId, postId, parseResult.data);
    res.status(201).json({
      success: true,
      data: report,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('already reported') ? 409 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: statusCode === 409 ? 'ALREADY_REPORTED' : 'REPORT_POST_ERROR', message: error.message },
    });
  }
};

export const deletePost = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const postId = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;

    const success = await familyCommunityService.deletePost(userId, postId);
    res.status(200).json({
      success,
      data: { postId, deleted: success },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('Unauthorized') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: 'DELETE_POST_ERROR', message: error.message },
    });
  }
};

// --- LEADERBOARD CONTROLLERS ---

export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 25;
    const entries = await familyCommunityService.getLeaderboard(limit);

    res.status(200).json({
      success: true,
      data: entries,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'LEADERBOARD_ERROR', message: error.message },
    });
  }
};

export const updateLeaderboardOptIn = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = updateLeaderboardOptInSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid opt-in parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const updated = await familyCommunityService.updateLeaderboardOptIn(userId, parseResult.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'LEADERBOARD_OPTIN_ERROR', message: error.message },
    });
  }
};

// --- GEMINI AI FAMILY SUGGESTIONS ---

export const getAiFamilySuggestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = aiFamilySuggestionsSchema.safeParse(req.body);
    const data = parseResult.success
      ? parseResult.data
      : { cityName: 'Delhi', hasVulnerableMembers: false, commuteMode: 'public_transit' };

    const suggestions = await familyCommunityService.generateAiFamilySuggestions(
      data.cityName,
      data.hasVulnerableMembers,
      data.commuteMode
    );

    res.status(200).json({
      success: true,
      data: suggestions,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'AI_SUGGESTIONS_ERROR', message: error.message },
    });
  }
};
