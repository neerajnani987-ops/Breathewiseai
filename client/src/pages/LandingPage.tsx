import React from 'react';
import {
  Wind,
  ShieldCheck,
  CalendarDays,
  Home,
  TrendingDown,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Users,
  Compass,
  Cpu,
} from 'lucide-react';
import { AppPage } from '../components/layout/Sidebar';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';

export interface LandingPageProps {
  onNavigate: (page: AppPage) => void;
  currentAqi: number;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  currentAqi,
}) => {
  return (
    <div className="space-y-20 pb-16">
      {/* Hero Section */}
      <section className="relative pt-8 sm:pt-14 pb-12 overflow-hidden text-center max-w-4xl mx-auto space-y-6">
        {/* Top Tag */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-forest-100/80 border border-forest-200 text-xs font-bold text-forest-900 tracking-wide animate-fade-in">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>Virtual Prompt Wars Challenge 6 • Urban Air Quality Assistant</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-charcoal-900 leading-[1.12]">
          Navigate Severe Winter Smog With{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-forest-800 via-forest-700 to-emerald-600">
            Grounded AI Intelligence
          </span>
        </h1>

        {/* Subhead */}
        <p className="text-base sm:text-xl text-charcoal-600 max-w-2xl mx-auto leading-relaxed">
          BreatheWise AI transforms live atmospheric telemetry into low-emission daily routines, scientific indoor air quality hacks, and measurable community emission reductions.
        </p>

        {/* Hero CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <Button
            onClick={() => onNavigate('dashboard')}
            size="lg"
            variant="primary"
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full sm:w-auto shadow-card"
          >
            Launch Live Dashboard
          </Button>

          <Button
            onClick={() => onNavigate('daily-planner')}
            size="lg"
            variant="outline"
            leftIcon={<CalendarDays className="w-4 h-4 text-forest-700" />}
            className="w-full sm:w-auto"
          >
            View Low-Emission Schedule
          </Button>
        </div>

        {/* Grounding Trust Callout */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-charcoal-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Open-Meteo Verified Data</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Zero Hallucinated Metrics</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Tailored for Vulnerable Households</span>
          </div>
        </div>
      </section>

      {/* Problem & Inversion Explainer Grid */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-forest-700">
            The Winter Atmospheric Trap
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-charcoal-900">
            Why Generic AQI Warnings Fail Families
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-charcoal-500">
            During winter thermal inversions, static alerts like "Air is Unhealthy" fail to provide actionable temporal and lifestyle protection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="default" padding="lg" className="space-y-3">
            <div className="p-3 w-fit rounded-xl bg-rose-50 text-rose-700">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-charcoal-900">
              Thermal Inversion Trapping
            </h3>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              Cold nocturnal ground air is capped beneath a warm layer, trapping diesel exhaust and smoke at street level. Particulates accumulate until solar convective mixing begins at midday.
            </p>
          </Card>

          <Card variant="default" padding="lg" className="space-y-3">
            <div className="p-3 w-fit rounded-xl bg-amber-50 text-amber-700">
              <Home className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-charcoal-900">
              Indoor Infiltration Blindspot
            </h3>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              Standard residential doors and windows allow 40% to 70% of outdoor PM2.5 to infiltrate. Without active sealing and filtration, bedrooms remain highly toxic environments.
            </p>
          </Card>

          <Card variant="default" padding="lg" className="space-y-3">
            <div className="p-3 w-fit rounded-xl bg-forest-50 text-forest-700">
              <TrendingDown className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-charcoal-900">
              Lack of Causal Feedback
            </h3>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              When residents don't see the direct health outcome of carpooling or shifting gym times, participation wanes. BreatheWise AI calculates exact lung-dose reductions.
            </p>
          </Card>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="p-8 sm:p-12 rounded-3xl bg-forest-900 text-white shadow-premium relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Platform Capabilities
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Designed for Families, Built with Scientific Rigor
          </h2>
          <p className="text-xs sm:text-sm text-forest-100/80 leading-relaxed">
            Every feature connects verifiable atmospheric telemetry to pragmatic household interventions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <CalendarDays className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-white">
                  Diurnal Routine Scheduling
                </h4>
                <p className="text-xs text-forest-200 mt-0.5">
                  Shifts high-ventilation workouts and school runs away from the 6:00 AM inversion peak to solar troughs.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Home className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-white">
                  Indoor DIY Purifier Protocols
                </h4>
                <p className="text-xs text-forest-200 mt-0.5">
                  Scientifically validated Corsi-Rosenthal box builder and micro-aeration timing guides for home safety.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-white">
                  Grounded Gemini Advisor
                </h4>
                <p className="text-xs text-forest-200 mt-0.5">
                  Real-time conversational copilot that explains the biological rationale behind every choice.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Users className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-white">
                  Community Clean Air Collective
                </h4>
                <p className="text-xs text-forest-200 mt-0.5">
                  Neighborhood anti-idling and transit pledges aggregating kilograms of prevented particulate pollution.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6">
            <Button
              onClick={() => onNavigate('dashboard')}
              variant="secondary"
              size="lg"
              className="bg-emerald-400 hover:bg-emerald-300 text-forest-950 font-bold"
            >
              Enter Application Dashboard
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
