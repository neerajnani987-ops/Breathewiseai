import { Router } from 'express';
import {
  getCurrentAirQuality,
  getForecast,
  searchLocations,
} from '../controllers/aqi.controller.js';

const router = Router();

// GET /api/v1/aqi/current?latitude=..&longitude=..
router.get('/current', getCurrentAirQuality);

// GET /api/v1/aqi/forecast?latitude=..&longitude=..&days=..
router.get('/forecast', getForecast);

// GET /api/v1/aqi/search?query=..&count=..
router.get('/search', searchLocations);

export default router;
