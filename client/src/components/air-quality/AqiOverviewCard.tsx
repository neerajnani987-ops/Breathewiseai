import React from 'react';
import {
  Thermometer,
  Droplets,
  Wind,
  Layers,
  Sparkles,
  RefreshCw,
  Database,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { EnvironmentalSnapshot } from '../../types/environmental';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export interface AqiOverviewCardProps {
  snapshot: EnvironmentalSnapshot | null;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  lastRefreshedAt: Date | null;
  isLiveConnected: boolean;
}

export const AqiOverviewCard: React.FC<AqiOverviewCardProps> = ({
  snapshot,
  isLoading,
  isRefreshing,
  onRefresh,
  lastRefreshedAt,
  isLiveConnected,
}) => {
  if (isLoading || !snapshot) {
    return (
      <Card variant="default" padding="lg" className="animate-pulse space-y-6">
        <div className="h-6 w-1/3 bg-charcoal-100 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 flex justify-center">
            <div className="w-48 h-48 rounded-full bg-charcoal-100" />
          </div>
          <div className="md:col-span-7 space-y-3">
            <div className="h-6 w-3/4 bg-charcoal-100 rounded-lg" />
            <div className="h-4 w-full bg-charcoal-100 rounded-lg" />
            <div className="grid grid-cols-4 gap-2 pt-2">
              <div className="h-14 bg-charcoal-100 rounded-xl" />
              <div className="h-14 bg-charcoal-100 rounded-xl" />
              <div className="h-14 bg-charcoal-100 rounded-xl" />
              <div className="h-14 bg-charcoal-100 rounded-xl" />
            </div>
          </div>
        </div>
      </Card>
    );
  }

  const { indices, pollutants, weather, provenance, location } = snapshot;
  const usAqi = indices.usAqi;
  const euAqi = indices.europeanAqi;

  // Arc calculations for 270 deg radial gauge
  const radius = 80;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const val = Math.min(Math.max(usAqi.value || 0, 0), 500);
  const strokeDashoffset = arcLength - (val / 500) * arcLength;

  return (
    <Card
      variant="default"
      padding="lg"
      className="relative overflow-hidden bg-gradient-to-br from-white via-white to-canvas/80"
    >
      {/* Screen Reader Accessible Status Summary (WCAG 1.1.1 Non-text Content) */}
      <div className="sr-only">
        Current air quality status for {location?.cityName || 'selected location'}:
        US EPA AQI is {usAqi.value}, categorized as {usAqi.category}.
        European AQI is {euAqi.value}, categorized as {euAqi.category}.
        Dominant particulate pollutant is {(usAqi.dominantPollutant || 'pm2_5').toUpperCase()}.
        Current weather: {weather.temperatureC ?? 'N/A'}°C, {weather.humidityPct ?? 'N/A'}% relative humidity, wind speed {weather.windSpeedKph ?? 'N/A'} km/h.
        {weather.thermalInversionLikely ? 'Surface thermal inversion active, trapping ground exhaust.' : 'Standard convective atmospheric dispersion.'}
      </div>

      {/* Top Provenance & Live Attribution Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-charcoal-100">
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 relative">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: usAqi.colorHex }}
            />
            <span
              className="relative inline-flex rounded-full h-2.5 w-2.5"
              style={{ backgroundColor: usAqi.colorHex }}
            />
          </span>

          <span className="text-xs font-semibold text-charcoal-700">
            {provenance.providerName}
          </span>
          <span className="text-xs text-charcoal-400">
            • Updated: {new Date(provenance.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* Live Provider & Refresh Action */}
        <div className="flex items-center gap-2">
          {/* Scientific Model Provenance Badge */}
          <div
            title="Copernicus CAMS atmospheric chemical reanalysis model at 0.1° resolution. Not an individual point ground monitoring station."
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-forest-50 border border-forest-200/60 text-[11px] font-semibold text-forest-800"
          >
            <Database className="w-3 h-3 text-emerald-600" />
            <span>Atmospheric Model Reanalysis (CAMS)</span>
          </div>

          <Button
            onClick={onRefresh}
            variant="ghost"
            size="sm"
            isLoading={isRefreshing}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
            className="text-xs px-2.5 py-1 text-charcoal-600 hover:text-forest-800"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Metric Visualizer */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* Radial SVG Gauge */}
        <div className="md:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center">
            <svg
              className="w-full h-full transform -rotate-[135deg]"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#e2e5e3"
                strokeWidth={strokeWidth}
                strokeDasharray={`${arcLength} ${circumference}`}
                strokeLinecap="round"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={usAqi.colorHex}
                strokeWidth={strokeWidth}
                strokeDasharray={`${arcLength} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>

            {/* Inner Center Metrics */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                Calculated US EPA AQI
              </span>
              <span
                className="text-4xl sm:text-5xl font-extrabold tracking-tight font-mono my-1"
                style={{ color: usAqi.colorHex }}
              >
                {usAqi.value !== null ? usAqi.value : 'N/A'}
              </span>
              <Badge
                variant={
                  usAqi.category === 'Hazardous'
                    ? 'rose'
                    : usAqi.category === 'Very Unhealthy'
                    ? 'purple'
                    : usAqi.category === 'Unhealthy'
                    ? 'red'
                    : usAqi.category === 'Unhealthy for Sensitive' || usAqi.category === 'Moderate'
                    ? 'amber'
                    : 'emerald'
                }
                size="sm"
              >
                {usAqi.category}
              </Badge>
              <span className="text-[10px] text-charcoal-400 mt-1 font-mono">
                EU EAQI: {euAqi.value !== null ? euAqi.value : 'N/A'}
              </span>
            </div>
          </div>

          <div className="text-center mt-1 text-[11px] text-charcoal-500 font-medium">
            Index Standard: <strong className="text-charcoal-800">{usAqi.scaleName}</strong> ({usAqi.scaleRange})
          </div>
        </div>

        {/* Advisory & Meteorological Metrics */}
        <div className="md:col-span-7 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-charcoal-900 leading-snug">
                {location.cityName ? `${location.cityName} Atmospheric Snapshot` : 'Atmospheric Conditions'}
              </h3>
            </div>
            <p className="mt-1.5 text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              {usAqi.healthAdvisory}
            </p>
          </div>

          {/* Meteorological Surface Telemetry */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
            <div className="p-2.5 rounded-xl bg-canvas border border-charcoal-100/70">
              <div className="flex items-center gap-1.5 text-charcoal-400 text-xs font-medium">
                <Thermometer className="w-3.5 h-3.5 text-forest-700" />
                <span>Surface Temp</span>
              </div>
              <p className="mt-1 text-sm font-bold font-mono text-charcoal-800">
                {weather.temperatureC !== null ? `${weather.temperatureC}°C` : 'N/A'}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-canvas border border-charcoal-100/70">
              <div className="flex items-center gap-1.5 text-charcoal-400 text-xs font-medium">
                <Droplets className="w-3.5 h-3.5 text-forest-700" />
                <span>Rel Humidity</span>
              </div>
              <p className="mt-1 text-sm font-bold font-mono text-charcoal-800">
                {weather.humidityPct !== null ? `${weather.humidityPct}%` : 'N/A'}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-canvas border border-charcoal-100/70">
              <div className="flex items-center gap-1.5 text-charcoal-400 text-xs font-medium">
                <Wind className="w-3.5 h-3.5 text-forest-700" />
                <span>Wind Speed</span>
              </div>
              <p className="mt-1 text-sm font-bold font-mono text-charcoal-800">
                {weather.windSpeedKph !== null ? `${weather.windSpeedKph} km/h` : 'N/A'}
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-canvas border border-charcoal-100/70">
              <div className="flex items-center gap-1.5 text-charcoal-400 text-xs font-medium">
                <Layers className="w-3.5 h-3.5 text-forest-700" />
                <span>Elevation</span>
              </div>
              <p className="mt-1 text-sm font-bold font-mono text-charcoal-800">
                {location.elevationMeters ? `${location.elevationMeters}m` : 'Sea level'}
              </p>
            </div>
          </div>

          {/* Thermal Inversion Detection Flag */}
          {weather.thermalInversionLikely && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-900 text-xs leading-relaxed">
              <Layers className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Thermal Stagnation Inversion Detected:</span> Low surface wind ({weather.windSpeedKph} km/h) combined with high humidity prevents vertical smoke dispersion, creating hazardous particulate trapping.
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
