import { Request, Response } from 'express';
import { impactService } from '../services/impact.service.js';
import {
  calculateTransportEmissionsSchema,
  calculateEnergyEmissionsSchema,
  logSustainableActionSchema,
  userSustainabilityGoalsSchema,
} from '../schemas/impact.schema.js';

export const calculateTransport = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = calculateTransportEmissionsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid transport emissions calculation request.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const result = impactService.calculateTransport(parseResult.data);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CALCULATION_ERROR', message: error.message },
    });
  }
};

export const calculateEnergy = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = calculateEnergyEmissionsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid energy emissions calculation request.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const result = impactService.calculateEnergy(parseResult.data);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CALCULATION_ERROR', message: error.message },
    });
  }
};

export const getDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const dashboard = await impactService.getDashboard(userId);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'DASHBOARD_ERROR', message: error.message },
    });
  }
};

export const getActions = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const actions = await impactService.getActions(userId);

    res.status(200).json({
      success: true,
      data: actions,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ACTIONS_RETRIEVAL_ERROR', message: error.message },
    });
  }
};

export const logAction = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = logSustainableActionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid sustainable action data.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const saved = await impactService.logAction(userId, parseResult.data);
    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('already been logged') ? 409 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: statusCode === 409 ? 'DUPLICATE_ACTION' : 'ACTION_LOGGING_ERROR', message: error.message },
    });
  }
};

export const updateAction = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const actionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const parseResult = logSustainableActionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid action payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const updated = await impactService.updateAction(userId, actionId, parseResult.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    const statusCode = error.message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: statusCode === 404 ? 'ACTION_NOT_FOUND' : 'ACTION_UPDATE_ERROR', message: error.message },
    });
  }
};

export const deleteAction = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const actionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await impactService.deleteAction(userId, actionId);
    res.status(200).json({
      success: true,
      data: { id: actionId, deleted: true },
    });
  } catch (error: any) {
    const statusCode = error.message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: { code: statusCode === 404 ? 'ACTION_NOT_FOUND' : 'ACTION_DELETE_ERROR', message: error.message },
    });
  }
};

export const getGoals = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const goals = await impactService.getGoals(userId);

    res.status(200).json({
      success: true,
      data: goals,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'GOALS_ERROR', message: error.message },
    });
  }
};

export const updateGoals = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = userSustainabilityGoalsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid sustainability goals.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const updated = await impactService.updateGoals(userId, parseResult.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'GOALS_UPDATE_ERROR', message: error.message },
    });
  }
};

export const getAchievements = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const achievements = await impactService.evaluateAchievements(userId);

    res.status(200).json({
      success: true,
      data: achievements,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ACHIEVEMENTS_ERROR', message: error.message },
    });
  }
};

export const getWeeklyReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const report = await impactService.generateWeeklyReport(userId);

    res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'WEEKLY_REPORT_ERROR', message: error.message },
    });
  }
};
