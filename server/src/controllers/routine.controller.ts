import { Request, Response } from 'express';
import { routineService } from '../services/routine.service.js';
import {
  generatePlanSchema,
  regenerateActivitySchema,
  toggleActivitySchema,
  skipActivitySchema,
  userRoutinePreferencesSchema,
} from '../schemas/routine.schema.js';

export const getRoutinePreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const prefs = await routineService.getPreferences(userId);

    res.status(200).json({
      success: true,
      data: prefs,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'PREFERENCES_ERROR', message: error.message },
    });
  }
};

export const updateRoutinePreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = userRoutinePreferencesSchema.partial().safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid routine preferences payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const updated = await routineService.savePreferences(userId, parseResult.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'PREFERENCES_UPDATE_ERROR', message: error.message },
    });
  }
};

export const getTodayPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const dateStr = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lon = req.query.lon ? Number(req.query.lon) : undefined;
    const city = req.query.city as string | undefined;

    // Check if plan already exists for today
    const existing = await routineService.generateDailyPlan(
      userId,
      lat !== undefined && lon !== undefined ? { latitude: lat, longitude: lon, cityName: city } : undefined,
      undefined,
      dateStr
    );

    res.status(200).json({
      success: true,
      data: existing,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ROUTINE_PLAN_ERROR', message: error.message },
    });
  }
};

export const generatePlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = generatePlanSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid plan generation parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { date, location, preferences } = parseResult.data;
    const plan = await routineService.generateDailyPlan(userId, location, preferences, date);

    res.status(200).json({
      success: true,
      data: plan,
      metadata: {
        timestamp: new Date().toISOString(),
        engine: plan.isVerifiedTelemetry ? 'Verified Environmental Grounding' : 'General Atmospheric Baseline',
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'PLAN_GENERATION_FAILED', message: error.message },
    });
  }
};

export const regenerateActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = regenerateActivitySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid activity regeneration payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { planId, activityId, section, reason } = parseResult.data;
    const updatedPlan = await routineService.regenerateActivity(userId, planId, activityId, section, reason);

    if (!updatedPlan) {
      res.status(404).json({
        success: false,
        error: { code: 'PLAN_NOT_FOUND', message: 'Target daily plan was not found.' },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: updatedPlan,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ACTIVITY_REGEN_FAILED', message: error.message },
    });
  }
};

export const toggleActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = toggleActivitySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid activity completion payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { planId, activityId, completed } = parseResult.data;
    const result = await routineService.toggleActivityCompletion(userId, planId, activityId, completed);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'TOGGLE_ACTIVITY_FAILED', message: error.message },
    });
  }
};

export const skipActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = skipActivitySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid activity skip payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { planId, activityId, skipped } = parseResult.data;
    const result = await routineService.skipActivity(userId, planId, activityId, skipped);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SKIP_ACTIVITY_FAILED', message: error.message },
    });
  }
};

export const saveRoutineActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const activity = req.body.activity;
    if (!activity || !activity.id) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Activity object is required.' },
      });
      return;
    }

    const saved = await routineService.saveActivity(userId, activity);
    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SAVE_ACTIVITY_FAILED', message: error.message },
    });
  }
};

export const getSavedRoutineActivities = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const activities = await routineService.getSavedActivities(userId);

    res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'GET_SAVED_ACTIVITIES_FAILED', message: error.message },
    });
  }
};

export const getProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const progress = await routineService.getProgress(userId);

    res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'GET_PROGRESS_FAILED', message: error.message },
    });
  }
};
