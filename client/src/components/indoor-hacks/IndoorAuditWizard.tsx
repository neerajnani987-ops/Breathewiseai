import React, { useState } from 'react';
import {
  Home,
  CheckCircle2,
  Wind,
  ShieldAlert,
  ArrowRight,
  Flame,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import { IndoorAuditResult } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export interface IndoorAuditWizardProps {
  initialResult: IndoorAuditResult;
  onAuditSubmitted: (result: IndoorAuditResult) => void;
}

export const IndoorAuditWizard: React.FC<IndoorAuditWizardProps> = ({
  initialResult,
  onAuditSubmitted,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [roomName, setRoomName] = useState(initialResult.roomName);
  const [roomArea, setRoomArea] = useState(initialResult.roomAreaSqM);
  const [windowSealed, setWindowSealed] = useState(false);
  const [hasPurifier, setHasPurifier] = useState(false);
  const [cookingFuel, setCookingFuel] = useState<'piped_gas' | 'induction' | 'lpg'>('piped_gas');
  const [hasExhaust, setHasExhaust] = useState(true);

  // Compute live infiltration model
  const calculateInfiltration = () => {
    let ratio = 0.55; // baseline infiltration for urban apartments
    if (windowSealed) ratio -= 0.18;
    if (hasPurifier) ratio -= 0.22;
    if (cookingFuel === 'piped_gas' && !hasExhaust) ratio += 0.15;
    return Math.max(Math.min(Number(ratio.toFixed(2)), 0.85), 0.12);
  };

  const calculatedRatio = calculateInfiltration();
  const estimatedIndoorAqi = Math.round(initialResult.outdoorAqi * calculatedRatio);

  const handleRecalculate = () => {
    const updated: IndoorAuditResult = {
      ...initialResult,
      roomName,
      roomAreaSqM: roomArea,
      infiltrationRatio: calculatedRatio,
      estimatedIndoorAqi,
      riskRating:
        estimatedIndoorAqi > 200
          ? 'Critical'
          : estimatedIndoorAqi > 100
          ? 'High'
          : estimatedIndoorAqi > 50
          ? 'Moderate'
          : 'Low',
    };
    onAuditSubmitted(updated);
    setStep(2);
  };

  return (
    <Card variant="default" padding="lg" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-charcoal-100">
        <div>
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4 text-forest-700" />
            <h3 className="text-base font-bold text-charcoal-900">
              Indoor Air Vulnerability & Infiltration Audit
            </h3>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Calculates how much hazardous outdoor smog is penetrating your living quarters
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-charcoal-500">Outdoor AQI:</span>
          <span className="text-xs font-mono font-bold text-rose-700 px-2 py-0.5 rounded-md bg-rose-50">
            {initialResult.outdoorAqi} (Hazardous)
          </span>
        </div>
      </div>

      {step === 1 ? (
        <div className="space-y-5">
          {/* Room Name & Area */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase tracking-wide">
                Target Room
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full rounded-xl border border-charcoal-200 px-3.5 py-2.5 text-xs text-charcoal-900 focus:border-forest-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase tracking-wide">
                Floor Area (sq. meters)
              </label>
              <input
                type="number"
                value={roomArea}
                onChange={(e) => setRoomArea(Number(e.target.value))}
                className="w-full rounded-xl border border-charcoal-200 px-3.5 py-2.5 text-xs text-charcoal-900 focus:border-forest-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive Checkbox Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                windowSealed
                  ? 'bg-forest-50/70 border-forest-300'
                  : 'bg-white border-charcoal-100 hover:bg-canvas'
              }`}
            >
              <input
                type="checkbox"
                checked={windowSealed}
                onChange={(e) => setWindowSealed(e.target.checked)}
                className="mt-0.5 text-forest-700 rounded focus:ring-forest-600"
              />
              <div className="text-xs">
                <span className="font-bold text-charcoal-900">
                  Windows Weatherstripped / Damp-Towel Sealed
                </span>
                <p className="text-charcoal-500 mt-0.5">
                  Reduces baseline crack infiltration by ~35%.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                hasPurifier
                  ? 'bg-forest-50/70 border-forest-300'
                  : 'bg-white border-charcoal-100 hover:bg-canvas'
              }`}
            >
              <input
                type="checkbox"
                checked={hasPurifier}
                onChange={(e) => setHasPurifier(e.target.checked)}
                className="mt-0.5 text-forest-700 rounded focus:ring-forest-600"
              />
              <div className="text-xs">
                <span className="font-bold text-charcoal-900">
                  Dedicated Air Purifier Operating in Room
                </span>
                <p className="text-charcoal-500 mt-0.5">
                  HEPA or Corsi-Rosenthal running continuously.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                hasExhaust
                  ? 'bg-forest-50/70 border-forest-300'
                  : 'bg-white border-charcoal-100 hover:bg-canvas'
              }`}
            >
              <input
                type="checkbox"
                checked={hasExhaust}
                onChange={(e) => setHasExhaust(e.target.checked)}
                className="mt-0.5 text-forest-700 rounded focus:ring-forest-600"
              />
              <div className="text-xs">
                <span className="font-bold text-charcoal-900">
                  Functional Kitchen Exhaust Hood with Outdoor Vent
                </span>
                <p className="text-charcoal-500 mt-0.5">
                  Evacuates cooking gas combustion products.
                </p>
              </div>
            </label>

            <div className="p-3.5 rounded-xl border border-charcoal-100 bg-white">
              <span className="block text-xs font-bold text-charcoal-900 mb-1">
                Primary Cooking Fuel
              </span>
              <select
                value={cookingFuel}
                onChange={(e) => setCookingFuel(e.target.value as any)}
                className="w-full rounded-lg border border-charcoal-200 px-2.5 py-1.5 text-xs text-charcoal-800 focus:outline-none"
              >
                <option value="induction">Electric Induction (Zero Combustion)</option>
                <option value="piped_gas">Piped Natural Gas (NO2 byproduct)</option>
                <option value="lpg">LPG Cylinder</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <Button
              onClick={handleRecalculate}
              variant="primary"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Calculate Indoor Risk & Load Tailored Hacks
            </Button>
          </div>
        </div>
      ) : (
        /* Audit Output Summary */
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-canvas border border-charcoal-100 text-center">
              <span className="text-xs font-semibold text-charcoal-500">
                Estimated Indoor AQI
              </span>
              <div className="mt-1 text-3xl font-extrabold font-mono text-charcoal-900">
                {estimatedIndoorAqi}
              </div>
              <Badge
                variant={
                  estimatedIndoorAqi > 150
                    ? 'red'
                    : estimatedIndoorAqi > 100
                    ? 'amber'
                    : 'emerald'
                }
                size="sm"
                className="mt-1.5"
              >
                {estimatedIndoorAqi > 150
                  ? 'High Risk'
                  : estimatedIndoorAqi > 100
                  ? 'Moderate Infiltration'
                  : 'Well Buffered'}
              </Badge>
            </div>

            <div className="p-4 rounded-2xl bg-canvas border border-charcoal-100 text-center">
              <span className="text-xs font-semibold text-charcoal-500">
                Infiltration Ratio
              </span>
              <div className="mt-1 text-3xl font-extrabold font-mono text-charcoal-900">
                {(calculatedRatio * 100).toFixed(0)}%
              </div>
              <span className="block mt-1 text-[11px] text-charcoal-400">
                of outdoor smog penetrates
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-forest-50/70 border border-forest-100 text-center">
              <span className="text-xs font-semibold text-forest-800">
                Potential Clean Air Gain
              </span>
              <div className="mt-1 text-3xl font-extrabold font-mono text-forest-900">
                -{( (1 - calculatedRatio) * 100).toFixed(0)}%
              </div>
              <span className="block mt-1 text-[11px] text-forest-700">
                with Corsi-Rosenthal + seal
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <Button
              onClick={() => setStep(1)}
              variant="outline"
              size="sm"
            >
              Adjust Room Parameters
            </Button>
            <span className="text-xs text-charcoal-500 font-medium">
              See tailored hacks below ↓
            </span>
          </div>
        </div>
      )}
    </Card>
  );
};
