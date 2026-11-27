import { z } from 'zod';

export const chatRequestSchema = z.object({
  message: z
    .string({ required_error: 'A message prompt is required.' })
    .min(1, 'Message cannot be empty.')
    .max(2000, 'Message is too long (maximum 2000 characters).'),
  location: z.object({
    name: z.string().default('Current Location'),
    country: z.string().default(''),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  environmentalSnapshot: z
    .object({
      indices: z.object({
        usAqi: z.object({
          value: z.number().nullable(),
          category: z.string(),
        }),
        europeanAqi: z.object({
          value: z.number().nullable(),
          category: z.string(),
        }),
      }),
      pollutants: z.object({
        pm2_5: z.object({
          value: z.number().nullable(),
          unit: z.string(),
          exceedanceMultiple: z.number().nullable(),
        }),
        pm10: z.object({
          value: z.number().nullable(),
          unit: z.string(),
        }),
        carbonMonoxide: z.object({
          value: z.number().nullable(),
          unit: z.string(),
        }).optional(),
        nitrogenDioxide: z.object({
          value: z.number().nullable(),
          unit: z.string(),
        }).optional(),
        sulphurDioxide: z.object({
          value: z.number().nullable(),
          unit: z.string(),
        }).optional(),
        ozone: z.object({
          value: z.number().nullable(),
          unit: z.string(),
        }).optional(),
      }),
      weather: z.object({
        temperatureC: z.number().nullable().optional(),
        humidityPct: z.number().nullable().optional(),
        windSpeedKph: z.number().nullable().optional(),
        thermalInversionLikely: z.boolean().optional(),
      }).optional(),
      provenance: z.object({
        providerName: z.string(),
        modelAttribution: z.string(),
      }).optional(),
    })
    .optional(),
  userProfile: z
    .object({
      household: z.object({
        infants: z.number().default(0),
        children: z.number().default(0),
        adults: z.number().default(1),
        seniors: z.number().default(0),
        hasAsthma: z.boolean().default(false),
        hasCardiovascular: z.boolean().default(false),
        isPregnant: z.boolean().default(false),
      }).optional(),
      residence: z.object({
        type: z.string().default('apartment'),
        cookingFuel: z.string().default('piped_gas'),
        hasPurifier: z.boolean().default(false),
        windowQuality: z.string().default('standard'),
      }).optional(),
      commute: z.object({
        mode: z.string().default('car_solo'),
        distanceKm: z.number().default(10),
      }).optional(),
      sustainabilityGoals: z.array(z.string()).default([]),
    })
    .optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string().max(3000),
      })
    )
    .max(20)
    .default([]),
});

export type ChatRequestBody = z.infer<typeof chatRequestSchema>;
export type UserProfile = NonNullable<ChatRequestBody['userProfile']>;
