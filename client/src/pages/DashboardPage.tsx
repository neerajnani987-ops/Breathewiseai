import React from 'react';
import {
  EnvironmentalSnapshot,
  HourlyForecastItem,
  DailyForecastSummary,
} from '../types/environmental';
import { DailyRoutinePlan } from '../types';
import { AqiOverviewCard } from '../components/air-quality/AqiOverviewCard';
import { PollutantGrid } from '../components/air-quality/PollutantGrid';
import { HourlyAirQualityChart } from '../components/air-quality/HourlyAirQualityChart';
import { HealthRiskBanner } from '../components/air-quality/HealthRiskBanner';
import { AiAssistantPreview } from '../components/ai-advisor/AiAssistantPreview';
import { DailyRecommendationsCard } from '../components/routines/DailyRecommendationsCard';
import { SustainabilityImpactCard } from '../components/community/SustainabilityImpactCard';
import { AppPage } from '../components/layout/Sidebar';

export interface DashboardPageProps {
  snapshot: EnvironmentalSnapshot | null;
  forecast: {
    hourly: HourlyForecastItem[];
    daily: DailyForecastSummary[];
  } | null;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  lastRefreshedAt: Date | null;
  isLiveConnected: boolean;
  routine: DailyRoutinePlan;
  onToggleTask: (taskId: string) => void;
  onNavigate: (page: AppPage) => void;
  onOpenAssistantWithPrompt: (prompt?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  snapshot,
  forecast,
  isLoading,
  isRefreshing,
  onRefresh,
  lastRefreshedAt,
  isLiveConnected,
  routine,
  onToggleTask,
  onNavigate,
  onOpenAssistantWithPrompt,
}) => {
  const currentUsAqi = snapshot?.indices.usAqi.value || 150;
  const currentCategory = (snapshot?.indices.usAqi.category as any) || 'Hazardous';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. Page Header Landmark (WCAG 1.3.1 Info & Relationships / 2.4.6 Headings) */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-charcoal-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal-900">
            Live Air Quality Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-500 mt-0.5">
            Real-time urban atmospheric intelligence, diurnal forecasting, and protective routine guidance.
          </p>
        </div>
      </header>

      {/* Top Health Risk Guidance Banner */}
      <HealthRiskBanner
        category={currentCategory}
        usAqi={currentUsAqi}
      />

      {/* Live AQI Overview Card with Radial Gauge, Weather, and Real Provenance */}
      <AqiOverviewCard
        snapshot={snapshot}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        onRefresh={onRefresh}
        lastRefreshedAt={lastRefreshedAt}
        isLiveConnected={isLiveConnected}
      />

      {/* Pollutant Speciation Grid with all 6 pollutants (PM2.5, PM10, CO, NO2, SO2, O3) */}
      {snapshot?.pollutants && (
        <PollutantGrid pollutants={snapshot.pollutants} />
      )}

      {/* 24-Hour to Multi-Day Diurnal Inversion Smog & Trends Chart */}
      <HourlyAirQualityChart
        forecast={forecast}
        isLoading={isLoading}
      />

      {/* Grounded AI Assistant Copilot Preview */}
      <AiAssistantPreview
        currentAqi={currentUsAqi}
        onOpenFullAssistant={(prompt) => {
          onOpenAssistantWithPrompt(prompt);
          onNavigate('ai-assistant');
        }}
      />

      {/* Daily Routine Recommendations */}
      <DailyRecommendationsCard
        routine={routine}
        onToggleTask={onToggleTask}
        onOpenPlanner={() => onNavigate('daily-planner')}
      />

      {/* Sustainability Impact Ledger Card */}
      <SustainabilityImpactCard
        personalExposurePct={routine.aggregateMetrics.personalRiskReductionPct}
        emissionsAvoidedGrams={routine.aggregateMetrics.emissionsAvoidedGrams}
        co2eAvoidedKg={routine.aggregateMetrics.co2eAvoidedKg}
        communityMembersCount={7820}
        onOpenImpactTracker={() => onNavigate('impact-tracker')}
      />
    </div>
  );
};
