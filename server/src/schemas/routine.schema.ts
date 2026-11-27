import { z } from 'zod';

export const userRoutinePreferencesSchema = z.object({
  location: z.object({
    cityName: z.string().default('Delhi'),
    latitude: z.number().min(-90).max(90).default(28.6139),
    longitude: z.number().min(-180).max(180).default(77.2090),
    country: z.string().default('India'),
  }),
  workSchedule: z.object({
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid start time format (HH:MM)').default('09:00'),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid end time format (HH:MM)').default('17:30'),
    isWorkFromHome: z.boolean().default(false),
  }).default({ startTime: '09:00', endTime: '17:30', isWorkFromHome: false }),
  wakeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid wake time format (HH:MM)').default('06:30'),
  sleepTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid sleep time format (HH:MM)').default('22:30'),
  commuteMethod: z.enum([
    'car_solo',
    'carpool',
    'public_transit',
    'two_wheeler',
    'walking_cycling',
    'none',
  ]).default('car_solo'),
  commuteDistanceKm: z.number().min(0).max(100).default(12),
  outdoorPreferences: z.array(z.string()).default(['morning_run', 'evening_walk']),
  householdActivities: z.array(z.string()).default(['gas_cooking', 'daily_cleaning', 'ventilation']),
  familyProfile: z.object({
    infants: z.number().min(0).default(0),
    children: z.number().min(0).default(1),
    adults: z.number().min(1).default(2),
    seniors: z.number().min(0).default(0),
    hasAsthma: z.boolean().default(true),
    hasCardiovascular: z.boolean().default(false),
    isPregnant: z.boolean().default(false),
  }).default({
    infants: 0,
    children: 1,
    adults: 2,
    seniors: 0,
    hasAsthma: true,
    hasCardiovascular: false,
    isPregnant: false,
  }),
  sustainabilityGoals: z.array(z.string()).default(['anti_idling', 'public_transit', 'energy_efficiency']),
});

export type UserRoutinePreferences = z.infer<typeof userRoutinePreferencesSchema>;

export const generatePlanSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    cityName: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  preferences: userRoutinePreferencesSchema.partial().optional(),
});

export type GeneratePlanRequest = z.infer<typeof generatePlanSchema>;

export const regenerateActivitySchema = z.object({
  planId: z.string().min(1, 'Plan ID is required'),
  activityId: z.string().min(1, 'Activity ID is required'),
  section: z.enum(['morning', 'commute', 'afternoon', 'evening', 'night']),
  reason: z.string().max(300).optional(),
});

export type RegenerateActivityRequest = z.infer<typeof regenerateActivitySchema>;

export const toggleActivitySchema = z.object({
  planId: z.string().min(1, 'Plan ID is required'),
  activityId: z.string().min(1, 'Activity ID is required'),
  completed: z.boolean(),
});

export type ToggleActivityRequest = z.infer<typeof toggleActivitySchema>;

export const skipActivitySchema = z.object({
  planId: z.string().min(1, 'Plan ID is required'),
  activityId: z.string().min(1, 'Activity ID is required'),
  skipped: z.boolean(),
});

export type SkipActivityRequest = z.infer<typeof skipActivitySchema>;
