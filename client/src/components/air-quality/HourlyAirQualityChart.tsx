import React, { useState } from 'react';
import {
  Clock,
  Sun,
  ShieldAlert,
  Calendar,
  Layers,
  ArrowUpRight,
  TrendingDown,
} from 'lucide-react';
import {
  HourlyForecastItem,
  DailyForecastSummary,
} from '../../types/environmental';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

export interface HourlyAirQualityChartProps {
  forecast: {
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  } | null;
  isLoading: boolean;
}

export const HourlyAirQualityChart: React.FC<HourlyAirQualityChartProps> = ({
  forecast,
  isLoading,
}) => {
  const [activeTab, setActiveTab] = useState<'hourly' | 'daily'>('hourly');
  const [selectedHourIndex, setSelectedHourIndex] = useState<number>(0);

  if (isLoading || !forecast) {
    return (
      <Card variant="default" padding="lg" className="animate-pulse space-y-4">
        <div className="h-6 w-1/3 bg-charcoal-100 rounded-lg" />
        <div className="h-44 bg-charcoal-100 rounded-2xl" />
        <div className="h-16 bg-charcoal-100 rounded-xl" />
      </Card>
    );
  }

  const { hourly, daily } = forecast;
  const displayHourly = hourly.slice(0, 36); // Show next 36 hours for clarity
  const selectedItem = displayHourly[selectedHourIndex] || displayHourly[0];
  const maxAqi = Math.max(...displayHourly.map((h) => h.usAqi || 0), 300);

  return (
    <Card variant="default" padding="lg" className="space-y-6">
      {/* Screen-reader Accessible Diurnal Summary (WCAG 1.1.1 Non-text Content) */}
      <div className="sr-only">
        Diurnal air quality forecast: Next 36 hours. Peak smog index reaches {Math.max(...displayHourly.map(h => h.usAqi || 0))} AQI during morning inversion traps. Lowest particulate levels occur during solar convective troughs (1 PM to 3 PM).
      </div>

      {/* Header with View Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-charcoal-100">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-forest-700" />
            <h3 className="text-base font-bold text-charcoal-900">
              Diurnal Smog Forecast & Multi-Day Atmospheric Trends
            </h3>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Open-Meteo & Copernicus CAMS 0.1° regional atmospheric chemistry simulation
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-canvas border border-charcoal-200">
          <button
            onClick={() => setActiveTab('hourly')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'hourly'
                ? 'bg-forest-800 text-white shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Hourly (36h)
          </button>
          <button
            onClick={() => setActiveTab('daily')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'daily'
                ? 'bg-forest-800 text-white shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Daily Trends (3-5 Days)
          </button>
        </div>
      </div>

      {activeTab === 'hourly' ? (
        /* Hourly Bar Visualization */
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-charcoal-500">
            <span className="flex items-center gap-1.5 text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <span>Morning Inversion Trap (6 - 9 AM)</span>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Solar Convective Trough (1 - 3 PM)</span>
            </span>
          </div>

          <div className="h-48 flex items-end gap-1.5 overflow-x-auto pb-4 pt-6 px-1">
            {displayHourly.map((point, idx) => {
              const aqi = point.usAqi || 0;
              const heightPercent = Math.min(Math.max((aqi / maxAqi) * 100, 14), 100);
              const isSelected = selectedHourIndex === idx;

              let barColor = '#10b981';
              if (aqi > 300) barColor = '#881337';
              else if (aqi > 200) barColor = '#9333ea';
              else if (aqi > 150) barColor = '#ef4444';
              else if (aqi > 100) barColor = '#f97316';
              else if (aqi > 50) barColor = '#f59e0b';

              return (
                <button
                  key={`${point.time}-${idx}`}
                  onClick={() => setSelectedHourIndex(idx)}
                  aria-label={`${point.displayTime}: US AQI ${aqi || 'N/A'}, ${point.category}.${point.isOptimalWindow ? ' Optimal micro-ventilation window.' : ''}${point.isPeakSmog ? ' Morning inversion trap.' : ''}`}
                  aria-pressed={isSelected}
                  className="group flex-1 min-w-[34px] sm:min-w-[40px] flex flex-col items-center justify-end h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 rounded-lg"
                >
                  <div className="mb-1 text-[10px] font-mono font-bold text-charcoal-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {aqi || 'N/A'}
                  </div>

                  <div
                    className={`w-full rounded-t-xl transition-all duration-300 relative ${
                      point.isPeakSmog
                        ? 'ring-1 ring-rose-600'
                        : point.isOptimalWindow
                        ? 'ring-1 ring-emerald-500'
                        : ''
                    } ${isSelected ? 'ring-2 ring-forest-800 ring-offset-2' : ''}`}
                    style={{
                      height: `${heightPercent}%`,
                      backgroundColor: barColor,
                    }}
                  >
                    {point.isOptimalWindow && (
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 p-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        <Sun className="w-2.5 h-2.5" />
                      </div>
                    )}
                    {point.isPeakSmog && (
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 p-0.5 rounded-full bg-rose-100 text-rose-800">
                        <ShieldAlert className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </div>

                  <span className="mt-2 text-[10px] font-medium text-charcoal-500 font-mono">
                    {point.displayTime}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Hour Details */}
          {selectedItem && (
            <div className="p-4 rounded-2xl bg-canvas border border-charcoal-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white border border-charcoal-100 shadow-subtle">
                  <Clock className="w-5 h-5 text-forest-700" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-charcoal-900">
                      {selectedItem.date} at {selectedItem.displayTime}
                    </span>
                    <Badge variant="default" size="sm">
                      US AQI {selectedItem.usAqi || 'N/A'} ({selectedItem.category})
                    </Badge>
                  </div>
                  <p className="text-xs text-charcoal-500 mt-0.5 font-mono">
                    PM2.5: <strong className="text-charcoal-800">{selectedItem.pm2_5 ?? 'N/A'} µg/m³</strong> • PM10: <strong className="text-charcoal-800">{selectedItem.pm10 ?? 'N/A'} µg/m³</strong> • NO2: <strong className="text-charcoal-800">{selectedItem.nitrogenDioxide ?? 'N/A'} µg/m³</strong>
                  </p>
                </div>
              </div>

              {selectedItem.isOptimalWindow ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                  <Sun className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Solar Convective Trough: Optimal window for errands & micro-ventilation</span>
                </div>
              ) : selectedItem.isPeakSmog ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Inversion Peak Trap: Keep windows tightly sealed</span>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : (
        /* Multi-Day Trend Cards */
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in">
          {daily.map((day) => (
            <Card
              key={day.date}
              variant="default"
              padding="md"
              className="space-y-3 bg-white border border-charcoal-100 hover:border-forest-200 transition-all"
            >
              <div className="flex items-center justify-between pb-2 border-b border-charcoal-100">
                <span className="text-xs font-bold text-charcoal-900 font-mono">
                  {day.date}
                </span>
                <Badge variant="outline" size="sm">
                  {day.category}
                </Badge>
              </div>

              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-charcoal-400">
                    Average Daily AQI
                  </span>
                  <div className="text-2xl font-extrabold font-mono text-charcoal-900">
                    {day.avgAqi}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-charcoal-400">
                    Daily Range
                  </span>
                  <div className="text-xs font-mono text-charcoal-600 font-semibold">
                    {day.minAqi} – {day.maxAqi}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-canvas border border-charcoal-100/70 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Peak Smog Hour:</span>
                  <strong className="text-rose-800 font-mono">{day.peakHour}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Best Window:</span>
                  <strong className="text-emerald-800 font-mono">{day.optimalHour}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Avg PM2.5:</span>
                  <strong className="font-mono text-charcoal-800">{day.avgPm25} µg/m³</strong>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Card>
  );
};
