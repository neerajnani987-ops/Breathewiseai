import React from 'react';
import {
  TrendingDown,
  Shield,
  Leaf,
  Users,
  Award,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

export interface SustainabilityImpactCardProps {
  personalExposurePct: number;
  emissionsAvoidedGrams: number;
  co2eAvoidedKg: number;
  communityMembersCount: number;
  onOpenImpactTracker: () => void;
}

export const SustainabilityImpactCard: React.FC<SustainabilityImpactCardProps> = ({
  personalExposurePct,
  emissionsAvoidedGrams,
  co2eAvoidedKg,
  communityMembersCount,
  onOpenImpactTracker,
}) => {
  return (
    <Card
      variant="default"
      padding="lg"
      className="space-y-6 bg-gradient-to-br from-white via-white to-forest-50/30"
    >
      <div className="flex items-center justify-between pb-4 border-b border-charcoal-100">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold text-charcoal-900">
              Causal Sustainability & Health Impact
            </h3>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Real-time verified tally of personal respiratory protection and community emissions avoided
          </p>
        </div>

        <Button
          onClick={onOpenImpactTracker}
          variant="outline"
          size="sm"
          rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
        >
          View Milestone Ledger
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Personal Risk Reduction */}
        <div className="p-4 rounded-2xl bg-forest-50/70 border border-forest-100 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-forest-800">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Personal Risk Abatement</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-forest-900">
            -{personalExposurePct}%
          </div>
          <p className="mt-1 text-[11px] text-forest-700/80 leading-relaxed">
            Inhaled particulate alveolar deposition mass avoided today.
          </p>
        </div>

        {/* Particulate Emissions Avoided */}
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-emerald-800">
            <Leaf className="w-4 h-4 text-emerald-600" />
            <span>Tailpipe PM2.5 Prevented</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-emerald-950">
            {emissionsAvoidedGrams} <span className="text-sm font-bold">grams</span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-700/80 leading-relaxed">
            From anti-idling at school runs and transit mode-shift.
          </p>
        </div>

        {/* Collective Community Power */}
        <div className="p-4 rounded-2xl bg-charcoal-50 border border-charcoal-100 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-charcoal-700">
            <Users className="w-4 h-4 text-forest-700" />
            <span>Community Collective</span>
          </div>
          <div className="mt-2 text-3xl font-extrabold font-mono text-charcoal-900">
            {communityMembersCount.toLocaleString()} <span className="text-sm font-bold">families</span>
          </div>
          <p className="mt-1 text-[11px] text-charcoal-500 leading-relaxed">
            Pledged to zero biomass burning & anti-idling in your district.
          </p>
        </div>
      </div>
    </Card>
  );
};
