import React from 'react';
import {
  Users,
  Check,
  Plus,
  Leaf,
  ShieldCheck,
  TrendingDown,
  Sparkles,
} from 'lucide-react';
import { CommunityPledge, CommunityAggregates } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export interface EmissionPledgeBoardProps {
  pledges: CommunityPledge[];
  aggregates: CommunityAggregates;
  onTogglePledge: (pledgeId: string) => void;
}

export const EmissionPledgeBoard: React.FC<EmissionPledgeBoardProps> = ({
  pledges,
  aggregates,
  onTogglePledge,
}) => {
  return (
    <div className="space-y-6">
      {/* Global Community Statistics Banner */}
      <Card
        variant="default"
        padding="lg"
        className="bg-gradient-to-r from-forest-900 via-forest-800 to-emerald-900 text-white shadow-premium"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-lg">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Urban Clean Air Collective
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
              Community Smog Abatement Ledger
            </h3>
            <p className="text-xs sm:text-sm text-forest-100/80 leading-relaxed">
              Every anti-idling commitment, transit shift, and sealed window directly reduces localized micro-particulates in neighborhood school and residential blocks.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 text-center">
              <div className="text-2xl font-extrabold font-mono text-emerald-300">
                {aggregates.pm25AvoidedKg.toFixed(1)} <span className="text-xs">kg</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-forest-200 mt-1 block">
                PM2.5 Abated
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 text-center">
              <div className="text-2xl font-extrabold font-mono text-white">
                {aggregates.co2eAvoidedMetricTons.toFixed(1)} <span className="text-xs">tons</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-forest-200 mt-1 block">
                CO2e Saved
              </span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 text-center">
              <div className="text-2xl font-extrabold font-mono text-emerald-300">
                {aggregates.activePledges.toLocaleString()}
              </div>
              <span className="text-[10px] uppercase font-bold text-forest-200 mt-1 block">
                Active Pledges
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Pledges List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pledges.map((pledge) => (
          <Card
            key={pledge.id}
            variant="default"
            padding="md"
            className={`flex flex-col justify-between transition-all duration-200 ${
              pledge.isPledgedByUser
                ? 'bg-forest-50/40 border-forest-300 shadow-subtle'
                : 'hover:border-charcoal-200'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700 bg-forest-100/60 px-2 py-0.5 rounded-md">
                  {pledge.category.replace('_', ' ')}
                </span>
                <Badge variant={pledge.isPledgedByUser ? 'emerald' : 'default'} size="sm">
                  {pledge.activePledgers.toLocaleString()} Pledgers
                </Badge>
              </div>

              <h4 className="mt-3 text-sm font-bold text-charcoal-900">
                {pledge.title}
              </h4>

              <p className="mt-1 text-xs text-charcoal-600 leading-relaxed">
                {pledge.description}
              </p>

              {/* Projected Monthly Savings */}
              <div className="mt-3.5 p-2.5 rounded-xl bg-canvas border border-charcoal-100/70 flex items-center justify-between text-xs font-mono">
                <span className="text-charcoal-600 font-sans text-[11px]">
                  Estimated Household Savings:
                </span>
                <span className="font-bold text-forest-900">
                  +{pledge.estimatedMonthlyPm25Grams}g PM2.5 / +{pledge.estimatedMonthlyCo2eKg}kg CO2e
                </span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-charcoal-100 flex items-center justify-between">
              <span className="text-[11px] text-charcoal-400">
                {pledge.isPledgedByUser ? 'Active in your daily routine' : 'Not committed yet'}
              </span>

              <Button
                onClick={() => onTogglePledge(pledge.id)}
                variant={pledge.isPledgedByUser ? 'secondary' : 'primary'}
                size="sm"
                leftIcon={
                  pledge.isPledgedByUser ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )
                }
              >
                {pledge.isPledgedByUser ? 'Pledged' : 'Join Pledge'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
