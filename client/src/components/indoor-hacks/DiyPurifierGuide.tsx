import React, { useState } from 'react';
import {
  Wind,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Shield,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { IndoorHackGuide } from '../../types';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export interface DiyPurifierGuideProps {
  guide: IndoorHackGuide;
}

export const DiyPurifierGuide: React.FC<DiyPurifierGuideProps> = ({ guide }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [checkedMaterials, setCheckedMaterials] = useState<Record<number, boolean>>({});

  const toggleMaterial = (index: number) => {
    setCheckedMaterials((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <Card variant="default" padding="lg" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-charcoal-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Wind className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-charcoal-900">{guide.title}</h3>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">{guide.summary}</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {guide.difficulty} Difficulty
          </Badge>
          <Badge variant="forest" size="sm">
            {guide.estimatedCost}
          </Badge>
        </div>
      </div>

      {/* CADR Performance Box & Visual Architecture */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 p-5 rounded-2xl bg-canvas border border-charcoal-100/90 text-center space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-white border border-charcoal-100 shadow-subtle text-forest-800">
            <Layers className="w-8 h-8 stroke-[1.5]" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-charcoal-900">
              4-Sided MERV-13 Cube Architecture
            </h4>
            <p className="mt-1 text-xs text-charcoal-500 leading-relaxed">
              Air drawn inwards through four 20x20 filters; clean air exhausted vertically.
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-emerald-900">
            Clean Air Delivery Rate (CADR): ~550 m³/h (Matches $400 HEPA Units)
          </div>
        </div>

        {/* Materials Checklist */}
        <div className="md:col-span-7 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500">
            Required Bill of Materials (Check off as gathered)
          </h4>
          <div className="space-y-2">
            {guide.materialsNeeded.map((mat, idx) => (
              <button
                key={idx}
                onClick={() => toggleMaterial(idx)}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all ${
                  checkedMaterials[idx]
                    ? 'bg-emerald-50/50 border-emerald-200 text-charcoal-500 line-through'
                    : 'bg-white border-charcoal-100 text-charcoal-800 hover:border-forest-200'
                }`}
              >
                <span>{mat}</span>
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    checkedMaterials[idx]
                      ? 'text-emerald-600'
                      : 'text-charcoal-200'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Step by Step Interactive Accordion / Timeline */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500">
          Assembly Steps
        </h4>
        <div className="space-y-2.5">
          {guide.steps.map((step, idx) => {
            const isActive = activeStep === idx;
            return (
              <div
                key={idx}
                onClick={() => setActiveStep(idx)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  isActive
                    ? 'bg-forest-50/60 border-forest-300 shadow-subtle'
                    : 'bg-white border-charcoal-100 hover:bg-canvas'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 ${
                      isActive
                        ? 'bg-forest-800 text-white'
                        : 'bg-charcoal-100 text-charcoal-600'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isActive
                          ? 'font-semibold text-charcoal-900'
                          : 'text-charcoal-700'
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Caution Box */}
      {guide.cautions && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Maintenance & Safety Note: </strong>
            {guide.cautions}
          </div>
        </div>
      )}
    </Card>
  );
};
