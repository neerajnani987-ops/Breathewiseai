import { z } from 'zod';

export const vehicleTypeEnum = z.enum([
  'petrol_car',
  'diesel_car',
  'hybrid_car',
  'suv_petrol',
  'suv_diesel',
  'two_wheeler',
  'auto_rickshaw',
]);

export type VehicleType = z.infer<typeof vehicleTypeEnum>;

export const alternativeTransportEnum = z.enum([
  'metro_rail',
  'electric_bus',
  'cng_bus',
  'carpool',
  'cycling',
  'walking',
  'trip_avoided_wfh',
]);

export type AlternativeTransport = z.infer<typeof alternativeTransportEnum>;

export const actionCategoryEnum = z.enum([
  'transportation',
  'household_energy',
  'community_action',
  'waste_reduction',
]);

export type ActionCategory = z.infer<typeof actionCategoryEnum>;

export const calculateTransportEmissionsSchema = z.object({
  distanceKm: z.number().min(0.1, 'Distance must be at least 0.1 km').max(1000, 'Distance exceeds maximum single trip threshold (1000 km)'),
  baselineVehicle: vehicleTypeEnum.default('petrol_car'),
  alternativeTransport: alternativeTransportEnum.default('metro_rail'),
  carpoolPassengers: z.number().min(2).max(8).default(3),
  frequencyPerWeek: z.number().min(1).max(14).default(1),
});

export type CalculateTransportEmissionsRequest = z.infer<typeof calculateTransportEmissionsSchema>;

export const calculateEnergyEmissionsSchema = z.object({
  kwhSaved: z.number().min(0.1, 'Electricity reduction must be at least 0.1 kWh').max(5000, 'Electricity reduction exceeds threshold'),
  deviceType: z.enum([
    'air_conditioner',
    'space_heater',
    'led_lighting',
    'air_purifier_smart_mode',
    'induction_cooking',
    'general_appliances',
  ]).default('general_appliances'),
});

export type CalculateEnergyEmissionsRequest = z.infer<typeof calculateEnergyEmissionsSchema>;

export const logSustainableActionSchema = z.object({
  id: z.string().optional(),
  category: actionCategoryEnum,
  title: z.string().min(2, 'Title must be at least 2 characters').max(120),
  description: z.string().max(300).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').default(() => new Date().toISOString().split('T')[0]),
  transportDetails: z.object({
    distanceKm: z.number().min(0.1).max(1000),
    baselineVehicle: vehicleTypeEnum,
    alternativeTransport: alternativeTransportEnum,
    carpoolPassengers: z.number().min(2).max(8).optional(),
  }).optional(),
  energyDetails: z.object({
    kwhSaved: z.number().min(0.1).max(5000),
    deviceType: z.string().optional(),
  }).optional(),
  communityDetails: z.object({
    activityType: z.enum(['campaign_pledge', 'clean_air_rally', 'tree_care', 'neighborhood_advocacy', 'air_haven_host']),
    hoursVolunteered: z.number().min(0.5).max(24).optional(),
  }).optional(),
});

export type LogSustainableActionRequest = z.infer<typeof logSustainableActionSchema>;

export const userSustainabilityGoalsSchema = z.object({
  weeklyCo2eGoalKg: z.number().min(1).max(200).default(25),
  weeklyPm25GoalGrams: z.number().min(1).max(1000).default(80),
  weeklyActionsGoalCount: z.number().min(1).max(50).default(7),
  transportModeTarget: z.string().default('metro_rail'),
});

export type UserSustainabilityGoals = z.infer<typeof userSustainabilityGoalsSchema>;
