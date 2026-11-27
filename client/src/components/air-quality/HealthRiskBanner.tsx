import React from 'react';
import { AlertTriangle, Baby, HeartPulse, UserCheck, Shield } from 'lucide-react';
import { AqiCategory } from '../../types';
import { Card } from '../common/Card';

export interface HealthRiskBannerProps {
  category: AqiCategory;
  usAqi: number;
}

export const HealthRiskBanner: React.FC<HealthRiskBannerProps> = ({
  category,
  usAqi,
}) => {
  const isSevere = usAqi > 200;

  return (
    <Card
      variant="default"
      padding="md"
      className={
        isSevere
          ? 'bg-rose-50/60 border-rose-200/80'
          : 'bg-amber-50/60 border-amber-200/80'
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-xl shrink-0 ${
            isSevere ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <h4
              className={`text-sm font-bold ${
                isSevere ? 'text-rose-950' : 'text-amber-950'
              }`}
            >
              Tailored Vulnerability Action Guidelines
            </h4>
            <span className="text-[11px] font-semibold text-charcoal-500">
              Household Demographic Rules
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs text-charcoal-700">
            <div className="p-2.5 rounded-xl bg-white/80 border border-charcoal-100/60 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-charcoal-900">
                <Baby className="w-4 h-4 text-forest-700" />
                <span>Infants & Toddlers</span>
              </div>
              <p className="text-[11px] leading-relaxed text-charcoal-600">
                Alveoli are actively developing. Keep cribs elevated above floor level (where cool dust settles) and run HEPA filter 24/7.
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-white/80 border border-charcoal-100/60 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-charcoal-900">
                <HeartPulse className="w-4 h-4 text-rose-600" />
                <span>Asthmatics & COPD</span>
              </div>
              <p className="text-[11px] leading-relaxed text-charcoal-600">
                Pre-medicate if advised by physician before essential transit. Keep reliever inhaler in warm pocket to prevent cold air airway spasm.
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-white/80 border border-charcoal-100/60 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-charcoal-900">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>Seniors & Active Adults</span>
              </div>
              <p className="text-[11px] leading-relaxed text-charcoal-600">
                Postpone morning brisk walks until the 1:30 PM solar mixing window. Wear a verified N95 respirator sealed tightly across nasal bridge.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
