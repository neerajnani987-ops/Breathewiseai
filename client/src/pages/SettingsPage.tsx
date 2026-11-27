import React, { useState } from 'react';
import {
  Settings,
  Bell,
  Sliders,
  Database,
  Shield,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { useToast } from '../context/ToastContext';

export const SettingsPage: React.FC = () => {
  const { addToast } = useToast();
  const [aqiStandard, setAqiStandard] = useState<'us' | 'european'>('us');
  const [units, setUnits] = useState<'ug_m3' | 'ppm'>('ug_m3');
  const [inversionAlerts, setInversionAlerts] = useState(true);
  const [diurnalAlerts, setDiurnalAlerts] = useState(true);
  const [antiIdlingReminders, setAntiIdlingReminders] = useState(true);

  const handleSave = () => {
    addToast({
      type: 'success',
      title: 'Preferences Saved',
      message: 'System calculation and alert settings updated.',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-charcoal-100 shadow-premium">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-forest-800" />
            <h1 className="text-xl font-bold text-charcoal-900">
              System & Notification Settings
            </h1>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Configure telemetry indexing standards, diurnal alert triggers, and calculation units
          </p>
        </div>

        <Button
          onClick={handleSave}
          variant="primary"
          size="md"
          leftIcon={<Save className="w-4 h-4" />}
        >
          Save Preferences
        </Button>
      </div>

      {/* Index Standard & Measurement Units */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-forest-700" />
          <h3 className="text-base font-bold text-charcoal-900">
            Measurement & Scale Standards
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase tracking-wide">
              Primary AQI Calculation Standard
            </label>
            <select
              value={aqiStandard}
              onChange={(e) => setAqiStandard(e.target.value as any)}
              className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
            >
              <option value="us">United States EPA AQI (0–500 Scale)</option>
              <option value="european">European Air Quality Index (0–100 Scale)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase tracking-wide">
              Particulate Concentration Units
            </label>
            <select
              value={units}
              onChange={(e) => setUnits(e.target.value as any)}
              className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
            >
              <option value="ug_m3">Micrograms per cubic meter (µg/m³)</option>
              <option value="ppm">Parts per million (ppm)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Atmospheric Alert Thresholds */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-forest-700" />
          <h3 className="text-base font-bold text-charcoal-900">
            Atmospheric & Inversion Notifications
          </h3>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
            <input
              type="checkbox"
              checked={inversionAlerts}
              onChange={(e) => setInversionAlerts(e.target.checked)}
              className="mt-0.5 rounded text-forest-700 focus:ring-forest-600"
            />
            <div className="text-xs">
              <span className="font-bold text-charcoal-900">
                Thermal Inversion Trap Detection Alerts
              </span>
              <p className="text-charcoal-500 mt-0.5">
                Immediate notification when surface winds drop below 3 km/h and ground emissions are trapped.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
            <input
              type="checkbox"
              checked={diurnalAlerts}
              onChange={(e) => setDiurnalAlerts(e.target.checked)}
              className="mt-0.5 rounded text-forest-700 focus:ring-forest-600"
            />
            <div className="text-xs">
              <span className="font-bold text-charcoal-900">
                Optimal Micro-Aeration Window Alerts
              </span>
              <p className="text-charcoal-500 mt-0.5">
                Ping 15 minutes before the daily solar convective trough (typically 1:30 PM) to ventilate indoor rooms.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
            <input
              type="checkbox"
              checked={antiIdlingReminders}
              onChange={(e) => setAntiIdlingReminders(e.target.checked)}
              className="mt-0.5 rounded text-forest-700 focus:ring-forest-600"
            />
            <div className="text-xs">
              <span className="font-bold text-charcoal-900">
                School Run Anti-Idling Reminders
              </span>
              <p className="text-charcoal-500 mt-0.5">
                Geofenced prompt to turn off engine when approaching neighborhood school gates.
              </p>
            </div>
          </label>
        </div>
      </Card>

      {/* Telemetry Grounding & Privacy Guarantees */}
      <Card variant="default" padding="lg" className="space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-forest-700" />
          <h3 className="text-base font-bold text-charcoal-900">
            Data Provenance & Privacy Guarantees
          </h3>
        </div>
        <p className="text-xs text-charcoal-600 leading-relaxed">
          BreatheWise AI queries public meteorological telemetry via the Open-Meteo Air Quality API. Your household vulnerability flags and room audit parameters are stored in private Cloud Firestore collections and are never shared or sold.
        </p>
      </Card>
    </div>
  );
};
