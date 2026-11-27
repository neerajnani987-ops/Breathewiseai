import { z } from 'zod';

export const coordsQuerySchema = z.preprocess((obj: any) => {
  if (obj && typeof obj === 'object') {
    return {
      ...obj,
      latitude: obj.latitude !== undefined ? obj.latitude : obj.lat,
      longitude: obj.longitude !== undefined ? obj.longitude : obj.lon,
    };
  }
  return obj;
}, z.object({
  latitude: z.coerce
    .number({ invalid_type_error: 'Latitude must be a valid numeric coordinate.' })
    .min(-90, 'Latitude must be between -90 and 90.')
    .max(90, 'Latitude must be between -90 and 90.'),
  longitude: z.coerce
    .number({ invalid_type_error: 'Longitude must be a valid numeric coordinate.' })
    .min(-180, 'Longitude must be between -180 and 180.')
    .max(180, 'Longitude must be between -180 and 180.'),
  city: z.string().optional(),
  country: z.string().optional(),
}));

export const forecastQuerySchema = z.preprocess((obj: any) => {
  if (obj && typeof obj === 'object') {
    return {
      ...obj,
      latitude: obj.latitude !== undefined ? obj.latitude : obj.lat,
      longitude: obj.longitude !== undefined ? obj.longitude : obj.lon,
    };
  }
  return obj;
}, z.object({
  latitude: z.coerce
    .number()
    .min(-90, 'Latitude must be between -90 and 90.')
    .max(90, 'Latitude must be between -90 and 90.'),
  longitude: z.coerce
    .number()
    .min(-180, 'Longitude must be between -180 and 180.')
    .max(180, 'Longitude must be between -180 and 180.'),
  days: z.coerce.number().min(1).max(5).default(3),
}));

export const searchQuerySchema = z.preprocess((obj: any) => {
  if (obj && typeof obj === 'object') {
    return {
      ...obj,
      query: obj.query !== undefined ? obj.query : obj.q,
    };
  }
  return obj;
}, z.object({
  query: z
    .string()
    .trim()
    .min(2, 'Search query must be at least 2 characters long.')
    .max(100, 'Search query is too long.'),
  count: z.coerce.number().min(1).max(20).default(8),
}));
