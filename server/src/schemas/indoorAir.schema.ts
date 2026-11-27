import { z } from 'zod';

export const roomTypeEnum = z.enum([
  'living_room',
  'bedroom',
  'kitchen',
  'study',
  'children_room',
]);

export type RoomType = z.infer<typeof roomTypeEnum>;

export const roomDimensionsSchema = z.object({
  lengthMeters: z.number().min(1).max(30).default(5),
  widthMeters: z.number().min(1).max(30).default(4),
  heightMeters: z.number().min(2).max(6).default(2.7),
  areaSqM: z.number().min(1).max(300).optional(),
});

export const cadrCalculationSchema = z.object({
  roomType: roomTypeEnum.default('living_room'),
  areaSqM: z.number().min(2).max(200).default(20),
  ceilingHeightMeters: z.number().min(2).max(5).default(2.7),
  hasAirPurifier: z.boolean().default(false),
  currentPurifierCadr: z.number().min(0).max(1500).optional(),
  filterCondition: z.enum(['new', 'good', 'needs_inspection', 'replace_soon', 'expired']).default('good'),
  dailyOperatingHours: z.number().min(1).max(24).default(12),
});

export type CadrCalculationRequest = z.infer<typeof cadrCalculationSchema>;

export const roomAdviceRequestSchema = z.object({
  roomType: roomTypeEnum,
  areaSqM: z.number().min(2).max(200).default(20),
  ceilingHeightMeters: z.number().min(2).max(5).default(2.7),
  hasAirPurifier: z.boolean().default(false),
  purifierType: z.enum(['hepa_commercial', 'corsi_rosenthal_diy', 'ionizer', 'none']).default('none'),
  windowCondition: z.enum(['tightly_sealed', 'standard', 'drafty']).default('standard'),
  cookingFuel: z.enum(['piped_gas', 'induction', 'lpg', 'none']).default('none'),
  hasExhaustFan: z.boolean().default(true),
  hasAsthmaOccupant: z.boolean().default(false),
  outdoorAqi: z.number().nullable().optional(),
  outdoorPm25: z.number().nullable().optional(),
  locationName: z.string().optional(),
});

export type RoomAdviceRequest = z.infer<typeof roomAdviceRequestSchema>;

const booleanQueryParam = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true' || val === '1';
  }
  return Boolean(val);
}, z.boolean().default(false));

export const ventilationQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  cityName: z.string().optional(),
  hasIndoorSmoke: booleanQueryParam,
  hasActiveCooking: booleanQueryParam,
});

export type VentilationQueryRequest = z.infer<typeof ventilationQuerySchema>;

export const checklistToggleSchema = z.object({
  taskId: z.string().min(1, 'Task ID is required'),
  completed: z.boolean(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type ChecklistToggleRequest = z.infer<typeof checklistToggleSchema>;

export const maintenanceReminderSchema = z.object({
  id: z.string().optional(),
  reminderType: z.enum([
    'hepa_filter_replace',
    'prefilter_wash',
    'exhaust_fan_degrease',
    'window_seal_inspection',
    'damp_mop_cleaning',
    'custom',
  ]),
  title: z.string().min(2).max(100),
  roomType: roomTypeEnum.optional(),
  intervalDays: z.number().min(1).max(365).default(30),
  lastCompletedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().max(300).optional(),
});

export type MaintenanceReminder = z.infer<typeof maintenanceReminderSchema>;
