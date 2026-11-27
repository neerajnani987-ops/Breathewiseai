import { useState, useEffect, useCallback } from 'react';
import { aqiApiService } from '../services/aqiService';
import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
} from '../types/environmental';
import { useToast } from '../context/ToastContext';

export interface LocationState {
  name: string;
  admin1?: string;
  country: string;
  lat: number;
  lon: number;
  isUserGeolocation?: boolean;
}

const DEFAULT_LOCATION: LocationState = {
  name: 'New Delhi',
  admin1: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lon: 77.2090,
  isUserGeolocation: false,
};

export function useAirQuality() {
  const { addToast } = useToast();

  const [location, setLocation] = useState<LocationState>(() => {
    try {
      const saved = localStorage.getItem('bw_location');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const [snapshot, setSnapshot] = useState<EnvironmentalSnapshot | null>(null);
  const [forecast, setForecast] = useState<{
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);
  const [geolocationStatus, setGeolocationStatus] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');

  // Save location changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('bw_location', JSON.stringify(location));
    } catch {
      // Ignore storage errors
    }
  }, [location]);

  // Core Data Fetcher
  const loadData = useCallback(
    async (loc: LocationState, showToastOnSuccess: boolean = false) => {
      setError(null);

      try {
        const [snapData, forecastData] = await Promise.all([
          aqiApiService.getCurrentAirQuality(loc.lat, loc.lon, loc.name, loc.country),
          aqiApiService.getForecast(loc.lat, loc.lon, 3),
        ]);

        setSnapshot(snapData);
        setForecast(forecastData);
        setIsLiveConnected(true);
        setLastRefreshedAt(new Date());

        if (showToastOnSuccess) {
          addToast({
            type: 'success',
            title: 'Live Telemetry Ingested',
            message: `Updated atmospheric data for ${loc.name} from Open-Meteo.`,
          });
        }
      } catch (err: any) {
        console.warn('Real API unavailable, falling back:', err);
        setIsLiveConnected(false);
        setError(err.message || 'Unable to connect to live environmental provider.');
        addToast({
          type: 'warning',
          title: 'Live Server Connection Issue',
          message: 'Using validated fallback state. Ensure backend is running on port 5000.',
        });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [addToast]
  );

  // Initial load and whenever location changes
  useEffect(() => {
    setIsLoading(true);
    loadData(location, false);
  }, [location, loadData]);

  // Automatic 15-Minute Polling (Sensible Interval to prevent quota waste)
  useEffect(() => {
    const intervalMs = 15 * 60 * 1000; // 15 mins
    const interval = setInterval(() => {
      console.log('[Auto-Refresh] Polling atmospheric updates...');
      loadData(location, false);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [location, loadData]);

  // Manual Refresh
  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadData(location, true);
  }, [location, loadData]);

  // Select Location
  const handleSelectLocation = useCallback(
    (newLoc: LocationState) => {
      setLocation(newLoc);
      setIsLoading(true);
      addToast({
        type: 'info',
        title: 'Station Switched',
        message: `Querying atmospheric grid for ${newLoc.name}, ${newLoc.country}...`,
      });
    },
    [addToast]
  );

  // Browser Geolocation with Explicit Permission
  const requestBrowserGeolocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeolocationStatus('unsupported');
      addToast({
        type: 'error',
        title: 'Geolocation Unsupported',
        message: 'Your browser does not support HTML5 geolocation.',
      });
      return;
    }

    addToast({
      type: 'info',
      title: 'Requesting Location Permission',
      message: 'Please allow access to your device location in the browser prompt.',
    });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setGeolocationStatus('granted');

        const userLoc: LocationState = {
          name: 'My Current Location',
          country: 'Local GPS Station',
          lat: latitude,
          lon: longitude,
          isUserGeolocation: true,
        };

        setLocation(userLoc);
        setIsLoading(true);

        addToast({
          type: 'success',
          title: 'Location Acquired',
          message: `Grid locked to ${latitude.toFixed(3)}°N, ${longitude.toFixed(3)}°E. Ingesting live air quality...`,
        });
      },
      (geoError) => {
        setGeolocationStatus('denied');
        console.warn('Geolocation permission denied or error:', geoError.message);
        addToast({
          type: 'warning',
          title: 'Location Access Denied',
          message: 'Permission was declined. Remaining on your selected city station.',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [addToast]);

  return {
    location,
    snapshot,
    forecast,
    isLoading,
    isRefreshing,
    isLiveConnected,
    lastRefreshedAt,
    error,
    geolocationStatus,
    refresh: handleManualRefresh,
    selectLocation: handleSelectLocation,
    requestGeolocation: requestBrowserGeolocation,
  };
}
