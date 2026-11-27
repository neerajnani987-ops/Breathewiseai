import React, { useState } from 'react';
import {
  User,
  Baby,
  HeartPulse,
  Home,
  Car,
  Save,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { UserProfile } from '../types';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { useToast } from '../context/ToastContext';

export interface ProfilePageProps {
  profile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const { addToast } = useToast();
  const [formData, setFormData] = useState<UserProfile>(profile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(formData);
    addToast({
      type: 'success',
      title: 'Profile Updated',
      message: 'Household vulnerability preferences saved successfully.',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-charcoal-100 shadow-premium">
        <div>
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-forest-800" />
            <h1 className="text-xl font-bold text-charcoal-900">
              Household Vulnerability Profile
            </h1>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Tailors AI routines and health mechanism explanations according to your family members
          </p>
        </div>

        <Button
          onClick={handleSubmit}
          variant="primary"
          size="md"
          leftIcon={<Save className="w-4 h-4" />}
        >
          Save Changes
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Household Demographics */}
        <Card variant="default" padding="lg" className="space-y-4">
          <div className="flex items-center gap-2">
            <Baby className="w-5 h-5 text-forest-700" />
            <h3 className="text-base font-bold text-charcoal-900">
              Household Demographics
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Infants (0-2y)
              </label>
              <input
                type="number"
                min={0}
                value={formData.household.infants}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    household: {
                      ...formData.household,
                      infants: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Children (3-12y)
              </label>
              <input
                type="number"
                min={0}
                value={formData.household.children}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    household: {
                      ...formData.household,
                      children: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Adults (13-64y)
              </label>
              <input
                type="number"
                min={1}
                value={formData.household.adults}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    household: {
                      ...formData.household,
                      adults: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Seniors (65+)
              </label>
              <input
                type="number"
                min={0}
                value={formData.household.seniors}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    household: {
                      ...formData.household,
                      seniors: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Medical Vulnerabilities */}
          <div className="pt-2">
            <span className="block text-xs font-semibold text-charcoal-700 mb-2 uppercase tracking-wide">
              Medical & Respiratory Sensitivity Flags
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.household.hasAsthma}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      household: {
                        ...formData.household,
                        hasAsthma: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <span className="text-xs font-bold text-charcoal-800">
                  Asthma / Hyper-reactivity
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.household.hasCardiovascular}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      household: {
                        ...formData.household,
                        hasCardiovascular: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <span className="text-xs font-bold text-charcoal-800">
                  Cardiovascular Condition
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-charcoal-100 bg-canvas cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.household.isPregnant}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      household: {
                        ...formData.household,
                        isPregnant: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <span className="text-xs font-bold text-charcoal-800">
                  Pregnancy
                </span>
              </label>
            </div>
          </div>
        </Card>

        {/* Housing & Commute */}
        <Card variant="default" padding="lg" className="space-y-4">
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-forest-700" />
            <h3 className="text-base font-bold text-charcoal-900">
              Residence & Commute Environment
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Residence Architecture
              </label>
              <select
                value={formData.residence.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    residence: {
                      ...formData.residence,
                      type: e.target.value as any,
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              >
                <option value="apartment">Multi-story Apartment</option>
                <option value="detached_house">Detached Independent House</option>
                <option value="floor_unit">Row House / Ground Floor</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1 uppercase tracking-wide">
                Primary Commute Mode
              </label>
              <select
                value={formData.commute.mode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    commute: {
                      ...formData.commute,
                      mode: e.target.value as any,
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              >
                <option value="public_transit">Metro / Electric Bus</option>
                <option value="car_solo">Solo Car Driving</option>
                <option value="carpool">Neighborhood Carpool</option>
                <option value="two_wheeler">Two-Wheeler (Motorcycle/Scooter)</option>
                <option value="walking_cycling">Walking / Cycling</option>
              </select>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
};
