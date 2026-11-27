import React from 'react';
import { ShieldAlert, AlertCircle, Info, Wind } from 'lucide-react';
import { EnvironmentalSnapshot } from '../../types/environmental';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

export interface PollutantGridProps {
  pollutants: EnvironmentalSnapshot['pollutants'];
}

export const PollutantGrid: React.FC<PollutantGridProps> = ({ pollutants }) => {
  const items = [
    {
      key: 'pm2_5',
      data: pollutants.pm2_5,
      shortName: 'PM2.5',
      fullName: 'Fine Particulates',
      whoLimitText: '15 µg/m³ (WHO 24h Ceiling)',
      isSevere: (pollutants.pm2_5.value || 0) > 150,
    },
    {
      key: 'pm10',
      data: pollutants.pm10,
      shortName: 'PM10',
      fullName: 'Coarse Dust & Soot',
      whoLimitText: '45 µg/m³ (WHO 24h Ceiling)',
      isSevere: (pollutants.pm10.value || 0) > 250,
    },
    {
      key: 'nitrogenDioxide',
      data: pollutants.nitrogenDioxide,
      shortName: 'NO2',
      fullName: 'Nitrogen Dioxide',
      whoLimitText: '25 µg/m³ (WHO 24h Ceiling)',
      isSevere: (pollutants.nitrogenDioxide.value || 0) > 50,
    },
    {
      key: 'ozone',
      data: pollutants.ozone,
      shortName: 'O3',
      fullName: 'Tropospheric Ozone',
      whoLimitText: '100 µg/m³ (WHO 8h Ceiling)',
      isSevere: (pollutants.ozone.value || 0) > 100,
    },
    {
      key: 'carbonMonoxide',
      data: pollutants.carbonMonoxide,
      shortName: 'CO',
      fullName: 'Carbon Monoxide',
      whoLimitText: '4000 µg/m³ (WHO 24h Ceiling)',
      isSevere: (pollutants.carbonMonoxide.value || 0) > 4000,
    },
    {
      key: 'sulphurDioxide',
      data: pollutants.sulphurDioxide,
      shortName: 'SO2',
      fullName: 'Sulphur Dioxide',
      whoLimitText: '40 µg/m³ (WHO 24h Ceiling)',
      isSevere: (pollutants.sulphurDioxide.value || 0) > 40,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-charcoal-900">
            Speciated Atmospheric Pollutant Concentrations
          </h3>
          <p className="text-xs text-charcoal-500">
            Physical mass concentrations in µg/m³ benchmarked against World Health Organization (WHO) safety thresholds
          </p>
        </div>

        <div className="flex flex-col sm:items-end text-[11px] font-mono text-charcoal-400">
          <span>*Physical mass concentration (µg/m³) ≠ Calculated AQI index</span>
          <span className="text-[10px] text-charcoal-500">CAMS 0.1° regional reanalysis variance: ±10–15%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const isUnavailable = item.data.status === 'unavailable' || item.data.value === null;
          const ratio = Math.min((item.data.exceedanceMultiple || 0) * 10, 100);

          return (
            <Card
              key={item.key}
              variant="default"
              padding="md"
              className="flex flex-col justify-between relative overflow-hidden group hover:border-forest-300 transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-charcoal-400">
                      {item.shortName}
                    </span>
                    <h4 className="text-sm font-semibold text-charcoal-800 line-clamp-1">
                      {item.fullName}
                    </h4>
                  </div>

                  {isUnavailable ? (
                    <Badge variant="outline" size="sm">
                      Not Monitored
                    </Badge>
                  ) : (
                    <Badge
                      variant={
                        item.isSevere
                          ? 'red'
                          : (item.data.exceedanceMultiple || 0) > 1
                          ? 'amber'
                          : 'emerald'
                      }
                      size="sm"
                    >
                      {item.data.exceedanceMultiple}x WHO
                    </Badge>
                  )}
                </div>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold font-mono text-charcoal-900 tracking-tight">
                    {isUnavailable ? 'N/A' : item.data.value?.toFixed(1)}
                  </span>
                  <span className="text-xs text-charcoal-400 font-medium font-mono">
                    {item.data.unit}
                  </span>
                </div>

                {/* Exceedance Visual Bar */}
                <div className="mt-3">
                  <div className="h-1.5 w-full bg-charcoal-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        isUnavailable
                          ? 'bg-charcoal-300 w-0'
                          : item.isSevere
                          ? 'bg-red-500'
                          : (item.data.exceedanceMultiple || 0) > 1
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                  <span className="mt-1 block text-[10px] text-charcoal-400 font-medium">
                    Limit: {item.whoLimitText}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-charcoal-100/70 text-[11px] text-charcoal-600 leading-relaxed">
                {item.data.biologicalNote}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
