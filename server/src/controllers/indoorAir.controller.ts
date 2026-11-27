import { Request, Response } from 'express';
import { indoorAirService } from '../services/indoorAir.service.js';
import { firestoreService } from '../services/firestore.service.js';
import {
  cadrCalculationSchema,
  roomAdviceRequestSchema,
  ventilationQuerySchema,
  checklistToggleSchema,
  maintenanceReminderSchema,
} from '../schemas/indoorAir.schema.js';

export const calculateCadr = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = cadrCalculationSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid CADR calculation parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const result = indoorAirService.calculateCadrRequirements(parseResult.data);
    res.status(200).json({
      success: true,
      data: result,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CADR_CALCULATION_ERROR', message: error.message },
    });
  }
};

export const getVentilationGuidance = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = ventilationQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid ventilation query parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { latitude, longitude, cityName, hasIndoorSmoke, hasActiveCooking } = parseResult.data;
    const result = await indoorAirService.getVentilationGuidance(
      latitude,
      longitude,
      cityName,
      undefined,
      hasIndoorSmoke,
      hasActiveCooking
    );

    res.status(200).json({
      success: true,
      data: result,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'VENTILATION_GUIDANCE_ERROR', message: error.message },
    });
  }
};

export const getRoomAdvice = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = roomAdviceRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid room advice request.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const recommendations = await indoorAirService.generateRoomRecommendations(parseResult.data);
    res.status(200).json({
      success: true,
      data: {
        roomType: parseResult.data.roomType,
        recommendations,
      },
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ROOM_ADVICE_ERROR', message: error.message },
    });
  }
};

export const getHouseholdChecklist = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const dateStr = req.query.date as string | undefined;
    const checklist = await indoorAirService.getHouseholdChecklist(userId, dateStr);

    res.status(200).json({
      success: true,
      data: checklist,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CHECKLIST_ERROR', message: error.message },
    });
  }
};

export const toggleChecklistTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = checklistToggleSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid checklist toggle request.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { taskId, completed, date } = parseResult.data;
    const result = await indoorAirService.toggleChecklistTask(userId, taskId, completed, date);

    res.status(200).json({
      success: true,
      data: result,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CHECKLIST_TOGGLE_ERROR', message: error.message },
    });
  }
};

export const getMaintenanceReminders = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const reminders = await indoorAirService.getReminders(userId);

    res.status(200).json({
      success: true,
      data: reminders,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'REMINDERS_ERROR', message: error.message },
    });
  }
};

export const saveMaintenanceReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const parseResult = maintenanceReminderSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid maintenance reminder data.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const saved = await indoorAirService.saveReminder(userId, parseResult.data);
    res.status(201).json({
      success: true,
      data: saved,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SAVE_REMINDER_ERROR', message: error.message },
    });
  }
};

export const deleteMaintenanceReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const reminderId = String(req.params.id);
    const deleted = await indoorAirService.deleteReminder(userId, reminderId);

    res.status(200).json({
      success: true,
      data: { deleted, reminderId },
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_REMINDER_ERROR', message: error.message },
    });
  }
};

export const getPollutionProtocols = async (_req: Request, res: Response): Promise<void> => {
  try {
    const protocols = indoorAirService.getPollutionPreventionProtocols();
    res.status(200).json({
      success: true,
      data: protocols,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'PROTOCOLS_ERROR', message: error.message },
    });
  }
};

export const getRoomPreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const prefs = await firestoreService.getRoomPreferences(userId);
    res.status(200).json({
      success: true,
      data: prefs || {},
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ROOM_PREFS_ERROR', message: error.message },
    });
  }
};

export const saveRoomPreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const saved = await firestoreService.saveRoomPreferences(userId, req.body);
    res.status(200).json({
      success: true,
      data: saved,
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SAVE_ROOM_PREFS_ERROR', message: error.message },
    });
  }
};
