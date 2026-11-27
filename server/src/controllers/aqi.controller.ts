import { Request, Response } from 'express';
import { aqiService } from '../services/aqi.service.js';
import {
  coordsQuerySchema,
  forecastQuerySchema,
  searchQuerySchema,
} from '../schemas/aqi.schema.js';

export const getCurrentAirQuality = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = coordsQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid coordinate parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { latitude, longitude, city, country } = parseResult.data;
    const data = await aqiService.getCurrentAirQuality(latitude, longitude, city, country);

    const isCached = data.provenance?.isCached ?? false;
    const cacheAgeSeconds = data.provenance?.cacheAgeSeconds ?? 0;

    res.setHeader('X-Cache-Status', isCached ? 'HIT' : 'MISS');
    res.setHeader('Cache-Control', 'public, max-age=900, stale-while-revalidate=60');

    res.status(200).json({
      success: true,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        provider: aqiService.getProviderName(),
        isCached,
        cacheAgeSeconds,
        lastUpdated: data.provenance?.lastUpdated || new Date().toISOString(),
      },
    });
  } catch (error: any) {
    res.status(502).json({
      success: false,
      error: {
        code: 'UPSTREAM_API_ERROR',
        message: error.message || 'Failed to fetch environmental data from upstream provider.',
      },
    });
  }
};

export const getForecast = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = forecastQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid forecast parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { latitude, longitude, days } = parseResult.data;
    const data = await aqiService.getForecast(latitude, longitude, days);

    res.status(200).json({
      success: true,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        provider: aqiService.getProviderName(),
      },
    });
  } catch (error: any) {
    res.status(502).json({
      success: false,
      error: {
        code: 'UPSTREAM_API_ERROR',
        message: error.message || 'Failed to retrieve atmospheric forecast.',
      },
    });
  }
};

export const searchLocations = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = searchQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid search parameters.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const { query, count } = parseResult.data;
    const results = await aqiService.searchLocations(query, count);

    res.status(200).json({
      success: true,
      data: {
        query,
        count: results.length,
        results,
        locations: results,
      },
      metadata: {
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    res.status(502).json({
      success: false,
      error: {
        code: 'GEOCODING_ERROR',
        message: error.message || 'Failed to search locations.',
      },
    });
  }
};
