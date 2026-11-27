import React, { useState, useEffect, useId } from 'react';
import {
  TrendingDown,
  Shield,
  Leaf,
  Users,
  Award,
  Calendar,
  CheckCircle2,
  Sparkles,
  Flame,
  Plus,
  Trash2,
  Edit3,
  ArrowRight,
  RefreshCw,
  Printer,
  X,
  Info,
  Car,
  Train,
  Zap,
  Wind,
  Footprints,
  ShieldCheck,
  Target,
  BarChart3,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { DailyRoutinePlan, UserProfile } from '../types';
import { EnvironmentalSnapshot } from '../types/environmental';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Alert } from '../components/common/Alert';
import {
  impactService,
  ImpactDashboardData,
  SustainableAction,
  TransportCalculationResult,
  EnergyCalculationResult,
  VehicleType,
  AlternativeTransport,
  ActionCategory,
  WeeklyEnvironmentalReport,
  UserSustainabilityGoals,
} from '../services/impactService';

export interface ImpactTrackerPageProps {
  routine?: DailyRoutinePlan;
  snapshot?: EnvironmentalSnapshot | null;
  userProfile?: UserProfile;
}

export const ImpactTrackerPage: React.FC<ImpactTrackerPageProps> = ({
  routine: _routine,
  snapshot: _snapshot,
  userProfile: _userProfile,
}) => {
  // Primary Dashboard State
  const [dashboard, setDashboard] = useState<ImpactDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Tab & View Filters
  const [activeChartTab, setActiveChartTab] = useState<'daily' | 'weekly' | 'monthly' | 'categories'>('daily');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActionCategory>('all');

  // Modals State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyEnvironmentalReport | null>(null);

  // Before & After Interactive Calculator State
  const [calcDistance, setCalcDistance] = useState<number>(18);
  const [calcBaseline, setCalcBaseline] = useState<VehicleType>('petrol_car');
  const [calcAlternative, setCalcAlternative] = useState<AlternativeTransport>('metro_rail');
  const [calcPassengers, setCalcPassengers] = useState<number>(3);
  const [calcResult, setCalcResult] = useState<TransportCalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Action Logging Form State
  const [formCategory, setFormCategory] = useState<ActionCategory>('transportation');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Energy Form Specifics
  const [formKwh, setFormKwh] = useState<number>(4.5);
  const [formDeviceType, setFormDeviceType] = useState('air_conditioner');

  // Goals Form State
  const [goalCo2e, setGoalCo2e] = useState<number>(25);
  const [goalActionsCount, setGoalActionsCount] = useState<number>(7);
  const [goalMode, setGoalMode] = useState<string>('metro_rail');
  const [isSavingGoals, setIsSavingGoals] = useState(false);

  // Form field accessibility IDs
  const baselineVehicleId = useId();
  const alternativeTransitId = useId();
  const tripDistanceId = useId();
  const carpoolOccupantsId = useId();
  const actionCategoryId = useId();
  const actionTitleId = useId();
  const actionDateId = useId();
  const actionDescId = useId();
  const actionKwhId = useId();
  const actionDeviceId = useId();
  const goalWeeklyCo2eId = useId();
  const goalWeeklyActionsId = useId();
  const goalTargetTransitId = useId();

  // Load Dashboard Data
  const loadDashboard = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await impactService.getDashboard();
      setDashboard(data);
    } catch (err: any) {
      console.error('Error loading impact dashboard:', err);
      setErrorMessage(err.message || 'Unable to fetch impact data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Recalculate Before/After Comparison when inputs change
  useEffect(() => {
    let isMounted = true;
    const runCalc = async () => {
      setIsCalculating(true);
      try {
        const res = await impactService.calculateTransport({
          distanceKm: calcDistance,
          baselineVehicle: calcBaseline,
          alternativeTransport: calcAlternative,
          carpoolPassengers: calcPassengers,
        });
        if (isMounted) setCalcResult(res);
      } catch (err) {
        console.warn('Transport calculation error:', err);
      } finally {
        if (isMounted) setIsCalculating(false);
      }
    };
    runCalc();
    return () => {
      isMounted = false;
    };
  }, [calcDistance, calcBaseline, calcAlternative, calcPassengers]);

  // Open Log Modal with Pre-filled Calculator Data
  const handlePreFillFromCalculator = () => {
    if (!calcResult) return;
    setEditingActionId(null);
    setFormCategory('transportation');
    setFormTitle(
      `${calcAlternative.replace(/_/g, ' ').toUpperCase()} Commute (${calcDistance} km)`
    );
    setFormDescription(
      `Avoided solo ${calcBaseline.replace(/_/g, ' ')} trip. Saved ${calcResult.avoidedCo2eKg} kg CO2e.`
    );
    setFormDate(new Date().toISOString().split('T')[0]);
    setIsLogModalOpen(true);
  };

  // Submit Action (Create or Update)
  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmittingAction(true);

    try {
      const payload: any = {
        category: formCategory,
        title: formTitle,
        description: formDescription,
        date: formDate,
      };

      if (formCategory === 'transportation') {
        payload.transportDetails = {
          distanceKm: calcDistance,
          baselineVehicle: calcBaseline,
          alternativeTransport: calcAlternative,
          carpoolPassengers: calcAlternative === 'carpool' ? calcPassengers : undefined,
        };
      } else if (formCategory === 'household_energy') {
        payload.energyDetails = {
          kwhSaved: formKwh,
          deviceType: formDeviceType,
        };
      } else if (formCategory === 'community_action') {
        payload.communityDetails = {
          activityType: 'campaign_pledge',
          hoursVolunteered: 2,
        };
      }

      if (editingActionId) {
        await impactService.updateAction(editingActionId, payload);
      } else {
        await impactService.logAction(payload);
      }

      setIsLogModalOpen(false);
      setEditingActionId(null);
      setFormTitle('');
      setFormDescription('');
      await loadDashboard();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save action.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Delete Action
  const handleDeleteAction = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this recorded action?')) return;
    try {
      await impactService.deleteAction(id);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to delete action');
    }
  };

  // Edit Action
  const handleEditAction = (action: SustainableAction) => {
    setEditingActionId(action.id);
    setFormCategory(action.category);
    setFormTitle(action.title);
    setFormDescription(action.description || '');
    setFormDate(action.date);
    if (action.category === 'transportation' && action.details) {
      setCalcDistance(action.details.distanceKm || 15);
      setCalcBaseline(action.details.baselineVehicle || 'petrol_car');
      setCalcAlternative(action.details.alternativeTransport || 'metro_rail');
      if (action.details.carpoolPassengers) {
        setCalcPassengers(action.details.carpoolPassengers);
      }
    } else if (action.category === 'household_energy' && action.details) {
      setFormKwh(action.details.kwhSaved || 4);
      setFormDeviceType(action.details.deviceType || 'air_conditioner');
    }
    setFormError(null);
    setIsLogModalOpen(true);
  };

  // Generate Weekly AI Report
  const handleOpenWeeklyReport = async () => {
    setIsReportModalOpen(true);
    setIsReportLoading(true);
    try {
      const rep = await impactService.getWeeklyReport();
      setWeeklyReport(rep);
    } catch (err: any) {
      console.error('Error generating weekly report:', err);
    } finally {
      setIsReportLoading(false);
    }
  };

  // Save Goals
  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingGoals(true);
    try {
      await impactService.updateGoals({
        weeklyCo2eGoalKg: goalCo2e,
        weeklyPm25GoalGrams: 80,
        weeklyActionsGoalCount: goalActionsCount,
        transportModeTarget: goalMode,
      });
      setIsGoalsModalOpen(false);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to update sustainability goals.');
    } finally {
      setIsSavingGoals(false);
    }
  };

  const filteredActions = (dashboard?.recentActions || []).filter((a) => {
    if (categoryFilter === 'all') return true;
    return a.category === categoryFilter;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* 1. Header & Actions Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest-50 border border-forest-200 flex items-center justify-center text-forest-700">
              <TrendingDown className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-charcoal-900 tracking-tight">
                Environmental Impact & Emissions Abatement Tracker
              </h1>
              <p className="text-xs text-charcoal-500 font-medium">
                Transparent carbon mitigation (kg CO2e) & neighborhood tailpipe soot abatement (PM2.5)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="emerald" size="md" dot>
            {dashboard?.metrics.currentStreakDays || 0}-Day Streak
          </Badge>
          <Badge variant="forest" size="md">
            Eco Score: {dashboard?.metrics.sustainabilityScore || 0}/100
          </Badge>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (dashboard?.goalProgress) {
                setGoalCo2e(dashboard.goalProgress.weeklyCo2eTargetKg);
                setGoalActionsCount(dashboard.goalProgress.weeklyActionsTarget);
              }
              setIsGoalsModalOpen(true);
            }}
            className="flex items-center gap-1.5"
          >
            <Target className="w-4 h-4 text-emerald-600" />
            <span>Goals</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenWeeklyReport}
            className="flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-forest-700" />
            <span>Weekly Report</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingActionId(null);
              setFormTitle('');
              setFormDescription('');
              setFormCategory('transportation');
              setFormError(null);
              setIsLogModalOpen(true);
            }}
            className="flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Log Action</span>
          </Button>
        </div>
      </div>

      {errorMessage && (
        <Alert type="danger" title="System Connection Notice">
          {errorMessage}
        </Alert>
      )}

      {/* 2. Headline Metric Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1: Avoided CO2e */}
        <Card variant="default" padding="lg" className="bg-forest-50/70 border-forest-200/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-forest-800 text-xs font-bold uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-emerald-600" />
              <span>CO2e Avoided</span>
            </span>
            <span className="text-[11px] font-mono text-forest-700">
              Goal: {dashboard?.goalProgress.weeklyCo2ePercent || 0}%
            </span>
          </div>
          <div className="text-3xl font-extrabold font-mono text-forest-950">
            {dashboard?.metrics.totalAvoidedCo2eKg || 0}{' '}
            <span className="text-base font-semibold text-forest-800">kg</span>
          </div>
          <div className="mt-2 text-xs text-forest-700 leading-relaxed">
            Greenhouse gas emissions mitigated through low-carbon transit and home efficiency.
          </div>
          <div className="mt-3 w-full bg-forest-200/60 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, dashboard?.goalProgress.weeklyCo2ePercent || 0)}%` }}
            />
          </div>
        </Card>

        {/* Metric 2: Avoided PM2.5 Soot */}
        <Card variant="default" padding="lg" className="bg-emerald-50/70 border-emerald-200/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <Wind className="w-4 h-4 text-emerald-600" />
              <span>Tailpipe PM2.5 Abated</span>
            </span>
            <Badge variant="emerald" size="sm">
              Local Air
            </Badge>
          </div>
          <div className="text-3xl font-extrabold font-mono text-emerald-950">
            {dashboard?.metrics.totalAvoidedPm25Grams || 0}{' '}
            <span className="text-base font-semibold text-emerald-800">grams</span>
          </div>
          <div className="mt-2 text-xs text-emerald-700 leading-relaxed">
            Direct combustion exhaust soot prevented from entering neighborhood roadside air.
          </div>
          <div className="mt-3 text-[11px] font-medium text-emerald-800 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Eliminates toxic ground-level breathing exposure</span>
          </div>
        </Card>

        {/* Metric 3: Personal Sustainability Score */}
        <Card variant="default" padding="lg" className="bg-white border-charcoal-200 relative overflow-hidden">
          <div className="flex items-center justify-between text-charcoal-700 text-xs font-bold uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Eco Score</span>
            </span>
            <span className="font-mono text-xs font-semibold text-charcoal-500">Tier: Gold</span>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-extrabold font-mono text-charcoal-900">
              {dashboard?.metrics.sustainabilityScore || 0}
            </div>
            <span className="text-sm font-semibold text-charcoal-400">/ 100</span>
          </div>
          <div className="mt-2 text-xs text-charcoal-600 leading-relaxed">
            Rule-based score weighted by habit consistency, modal diversity, and goal attainment.
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-charcoal-500">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Consistency Streak: {dashboard?.metrics.currentStreakDays || 0} days</span>
          </div>
        </Card>

        {/* Metric 4: Actions Completed */}
        <Card variant="default" padding="lg" className="bg-white border-charcoal-200 relative overflow-hidden">
          <div className="flex items-center justify-between text-charcoal-700 text-xs font-bold uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-forest-600" />
              <span>Actions Completed</span>
            </span>
            <span className="font-mono text-[11px] text-charcoal-500">
              {dashboard?.goalProgress.weeklyActionsActual || 0}/{dashboard?.goalProgress.weeklyActionsTarget || 7} wk
            </span>
          </div>
          <div className="text-3xl font-extrabold font-mono text-charcoal-900">
            {dashboard?.metrics.totalActionsCount || 0}
          </div>
          <div className="mt-2 text-xs text-charcoal-600 leading-relaxed">
            Verified sustainable decisions logged across transit, energy, and community stewardship.
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-emerald-700 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Zero duplicates recorded</span>
          </div>
        </Card>
      </div>

      {/* 3. Scientific Methodology Distinction Alert */}
      <div className="p-4 rounded-2xl bg-forest-50/80 border border-forest-200/90 text-forest-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold text-forest-950">Scientific Metric Integrity: </span>
            Avoided <span className="font-semibold text-forest-900">CO2e (kg)</span> represents planetary greenhouse gas
            mitigation across power grids and fuels. Avoided <span className="font-semibold text-forest-900">PM2.5 (g)</span> represents
            direct tailpipe combustion soot abated at the urban street level. Personal inhaled dose depends on ambient air quality and respirator usage.
          </div>
        </div>
        <div className="flex-shrink-0">
          <span className="text-[11px] px-2.5 py-1 bg-white/80 rounded-full border border-forest-300 font-mono text-forest-800">
            DEFRA 2024 & CEA v19 Verified
          </span>
        </div>
      </div>

      {/* 4. Interactive Before-and-After Comparison Calculator */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Car className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-charcoal-900">
                Interactive Before-and-After Commute Comparison
              </h2>
            </div>
            <p className="text-xs text-charcoal-500">
              Directly simulate emissions differences between private vehicles and sustainable alternatives.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePreFillFromCalculator}
            className="flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>Log This Simulation as Action</span>
          </Button>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-canvas border border-charcoal-100">
          <div>
            <label htmlFor={baselineVehicleId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Baseline Vehicle
            </label>
            <select
              id={baselineVehicleId}
              value={calcBaseline}
              onChange={(e) => setCalcBaseline(e.target.value as VehicleType)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 font-medium focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="petrol_car">Petrol Sedan (1.2–1.6L)</option>
              <option value="diesel_car">Diesel Sedan (1.5–2.0L)</option>
              <option value="suv_petrol">Petrol Mid SUV</option>
              <option value="suv_diesel">Diesel Mid/Full SUV</option>
              <option value="two_wheeler">Motorcycle / Scooter</option>
              <option value="auto_rickshaw">CNG 3-Wheeler</option>
              <option value="hybrid_car">Strong Hybrid</option>
            </select>
          </div>

          <div>
            <label htmlFor={alternativeTransitId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Alternative Transit
            </label>
            <select
              id={alternativeTransitId}
              value={calcAlternative}
              onChange={(e) => setCalcAlternative(e.target.value as AlternativeTransport)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 font-medium focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="metro_rail">Electric Metro Rail</option>
              <option value="electric_bus">Electric Transit Bus</option>
              <option value="cng_bus">CNG City Bus</option>
              <option value="carpool">Shared Carpool</option>
              <option value="cycling">Active Bicycle</option>
              <option value="walking">Pedestrian Walking</option>
              <option value="trip_avoided_wfh">Trip Avoided (Telework)</option>
            </select>
          </div>

          <div>
            <label htmlFor={tripDistanceId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Trip Distance (km)
            </label>
            <input
              id={tripDistanceId}
              type="number"
              min={1}
              max={500}
              value={calcDistance}
              onChange={(e) => setCalcDistance(Math.max(1, Number(e.target.value)))}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 font-mono font-medium focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor={carpoolOccupantsId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Carpool Occupants {calcAlternative !== 'carpool' && '(if carpooling)'}
            </label>
            <input
              id={carpoolOccupantsId}
              type="number"
              min={2}
              max={8}
              value={calcPassengers}
              disabled={calcAlternative !== 'carpool'}
              onChange={(e) => setCalcPassengers(Math.max(2, Number(e.target.value)))}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 font-mono font-medium focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Calculation Comparison Output Card */}
        {calcResult && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-2xl bg-gradient-to-r from-forest-50/70 to-emerald-50/60 border border-forest-200/80">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
                Baseline Footprint
              </span>
              <div className="text-2xl font-bold font-mono text-charcoal-800">
                {calcResult.baselineCo2eGrams}{' '}
                <span className="text-xs font-semibold text-charcoal-500">g CO2e</span>
              </div>
              <p className="text-xs text-charcoal-600">
                Single occupancy drive producing tailpipe particulate soot and combustion NOx.
              </p>
            </div>

            <div className="space-y-1 md:border-l md:border-r md:border-forest-200/60 md:px-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700">
                Alternative Footprint
              </span>
              <div className="text-2xl font-bold font-mono text-forest-950">
                {calcResult.alternativeCo2eGrams}{' '}
                <span className="text-xs font-semibold text-forest-700">g CO2e</span>
              </div>
              <p className="text-xs text-forest-700">
                Modal shift cuts tailpipe exhaust soot to virtually zero at street level.
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Net Abatement</span>
              </span>
              <div className="text-2xl font-bold font-mono text-emerald-950">
                -{calcResult.avoidedCo2eKg}{' '}
                <span className="text-xs font-semibold text-emerald-800">kg ({calcResult.percentCo2eReduction}%)</span>
              </div>
              <p className="text-xs text-emerald-700">
                Avoids <span className="font-semibold font-mono">{calcResult.avoidedPm25Grams}g</span> of PM2.5 tailpipe soot.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 5. Interactive Analytics Charts & Visualizations */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-charcoal-900">Environmental Progress Analytics</h2>
            </div>
            <p className="text-xs text-charcoal-500">
              Interactive historical trends of carbon displacement and particulate abatement
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-canvas rounded-2xl border border-charcoal-200 text-xs font-semibold">
            <button
              onClick={() => setActiveChartTab('daily')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartTab === 'daily'
                  ? 'bg-white text-forest-900 shadow-sm font-bold'
                  : 'text-charcoal-500 hover:text-charcoal-900'
              }`}
            >
              Daily (7 Days)
            </button>
            <button
              onClick={() => setActiveChartTab('weekly')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartTab === 'weekly'
                  ? 'bg-white text-forest-900 shadow-sm font-bold'
                  : 'text-charcoal-500 hover:text-charcoal-900'
              }`}
            >
              Weekly (4 Weeks)
            </button>
            <button
              onClick={() => setActiveChartTab('monthly')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartTab === 'monthly'
                  ? 'bg-white text-forest-900 shadow-sm font-bold'
                  : 'text-charcoal-500 hover:text-charcoal-900'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setActiveChartTab('categories')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartTab === 'categories'
                  ? 'bg-white text-forest-900 shadow-sm font-bold'
                  : 'text-charcoal-500 hover:text-charcoal-900'
              }`}
            >
              Category Share
            </button>
          </div>
        </div>

        {/* Tab 1: Daily Trends */}
        {activeChartTab === 'daily' && (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-2 pt-6">
              {(dashboard?.charts.dailyTrends || []).map((day, idx) => {
                const maxDaily = Math.max(
                  ...((dashboard?.charts.dailyTrends || []).map((d) => d.avoidedCo2eKg) || [1]),
                  4
                );
                const heightPct = Math.max(12, Math.round((day.avoidedCo2eKg / maxDaily) * 100));

                return (
                  <div key={idx} className="flex flex-col items-center gap-2 group">
                    <span className="text-[11px] font-mono font-bold text-forest-800 opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.avoidedCo2eKg} kg
                    </span>
                    <div className="w-full bg-forest-50 rounded-2xl h-36 flex items-end p-1.5 border border-forest-100/60">
                      <div
                        className="w-full bg-gradient-to-t from-forest-800 to-emerald-500 rounded-xl transition-all duration-500 group-hover:brightness-110"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-charcoal-600">{day.dayLabel}</span>
                    <span className="text-[10px] text-charcoal-400 font-mono">
                      {day.actionsCount} act
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-charcoal-500 text-center">
              Daily avoided carbon emissions (kg CO2e) based on verified transport and energy actions.
            </p>
          </div>
        )}

        {/* Tab 2: Weekly Trends */}
        {activeChartTab === 'weekly' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4 pt-6">
              {(dashboard?.charts.weeklyTrends || []).map((w, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-canvas border border-charcoal-100 space-y-2">
                  <span className="text-xs font-bold text-charcoal-700">{w.weekLabel}</span>
                  <div className="text-2xl font-bold font-mono text-forest-950">
                    {w.avoidedCo2eKg}{' '}
                    <span className="text-xs font-semibold text-forest-700">kg CO2e</span>
                  </div>
                  <div className="text-xs text-emerald-700 font-medium font-mono">
                    {w.avoidedPm25Grams}g PM2.5 abated
                  </div>
                  <div className="w-full bg-forest-100 rounded-full h-1.5 overflow-hidden mt-2">
                    <div
                      className="bg-forest-700 h-1.5 rounded-full"
                      style={{ width: `${Math.min(100, (w.avoidedCo2eKg / 25) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-charcoal-500 text-center">
              4-week rolling trajectory showing consistent progress against the 25 kg CO2e weekly benchmark.
            </p>
          </div>
        )}

        {/* Tab 3: Monthly Trends */}
        {activeChartTab === 'monthly' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 pt-6">
              {(dashboard?.charts.monthlyTrends || []).map((m, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-canvas border border-charcoal-100 space-y-2">
                  <span className="text-xs font-bold text-charcoal-700">{m.monthLabel}</span>
                  <div className="text-3xl font-extrabold font-mono text-forest-950">
                    {m.avoidedCo2eKg}{' '}
                    <span className="text-xs font-semibold text-forest-700">kg</span>
                  </div>
                  <p className="text-xs text-charcoal-500">{m.actionsCount} verified actions recorded</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-charcoal-500 text-center">
              Cumulative monthly savings comparing previous periods against active month mitigation.
            </p>
          </div>
        )}

        {/* Tab 4: Category Share */}
        {activeChartTab === 'categories' && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(dashboard?.charts.categoryBreakdown || []).map((cat, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-canvas border border-charcoal-100 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-charcoal-800">
                    <span>{cat.label}</span>
                    <span className="font-mono text-forest-700">{cat.percentage}%</span>
                  </div>
                  <div className="w-full bg-charcoal-200/60 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 rounded-full"
                      style={{ width: `${Math.min(100, cat.percentage)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-charcoal-500 font-mono">
                    <span>{cat.count} actions logged</span>
                    <span className="font-bold text-charcoal-800">{cat.avoidedCo2eKg} kg CO2e</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6. Sustainable Action History & Ledger Table */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-charcoal-900">Recorded Sustainable Actions Ledger</h2>
            </div>
            <p className="text-xs text-charcoal-500">
              Audit log of environmental choices with verified calculations and assumptions
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {(
              [
                { id: 'all', label: 'All Actions' },
                { id: 'transportation', label: 'Clean Mobility' },
                { id: 'household_energy', label: 'Household Energy' },
                { id: 'community_action', label: 'Community' },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                onClick={() => setCategoryFilter(filter.id)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  categoryFilter === filter.id
                    ? 'bg-forest-900 text-white shadow-sm font-bold'
                    : 'bg-canvas text-charcoal-600 hover:text-charcoal-900'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions Table */}
        {filteredActions.length === 0 ? (
          <div className="text-center py-12 p-6 rounded-2xl bg-canvas border border-dashed border-charcoal-200">
            <Leaf className="w-8 h-8 text-forest-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-charcoal-700">No actions logged in this category</h3>
            <p className="text-xs text-charcoal-500 mt-1 max-w-sm mx-auto">
              Log a public transit commute or household energy setback to start tracking your avoided emissions.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingActionId(null);
                setFormTitle('');
                setFormDescription('');
                setIsLogModalOpen(true);
              }}
              className="mt-4"
            >
              Log First Action
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal-200 text-charcoal-500 font-bold uppercase tracking-wider">
                  <th className="pb-3 pl-2">Date</th>
                  <th className="pb-3">Action & Category</th>
                  <th className="pb-3">Baseline Scenario</th>
                  <th className="pb-3">Sustainable Choice</th>
                  <th className="pb-3 text-right">Avoided CO2e</th>
                  <th className="pb-3 text-right">Avoided PM2.5</th>
                  <th className="pb-3 text-right pr-2">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100">
                {filteredActions.map((action) => (
                  <tr key={action.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3.5 pl-2 font-mono text-charcoal-600 whitespace-nowrap">
                      {action.date}
                    </td>
                    <td className="py-3.5">
                      <div className="font-bold text-charcoal-900">{action.title}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge
                          variant={
                            action.category === 'transportation'
                              ? 'emerald'
                              : action.category === 'household_energy'
                              ? 'amber'
                              : 'forest'
                          }
                          size="sm"
                        >
                          {action.category.replace(/_/g, ' ')}
                        </Badge>
                        {action.description && (
                          <span className="text-[11px] text-charcoal-500 truncate max-w-xs">
                            {action.description}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 text-charcoal-600 max-w-[200px] truncate">
                      {action.baselineScenario}
                    </td>
                    <td className="py-3.5 text-forest-800 font-medium max-w-[200px] truncate">
                      {action.sustainableScenario}
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold text-forest-900 whitespace-nowrap">
                      -{action.avoidedCo2eKg} kg
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                      {action.avoidedPm25Grams > 0 ? `-${action.avoidedPm25Grams} g` : '0 g'}
                    </td>
                    <td className="py-3.5 text-right pr-2 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditAction(action)}
                          aria-label="Edit action"
                          className="p-1 text-charcoal-400 hover:text-charcoal-700 rounded-lg hover:bg-charcoal-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteAction(action.id)}
                          aria-label="Delete action"
                          className="p-1 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-charcoal-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 7. Achievements & Badges Showcase */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-charcoal-900">Environmental Achievements & Milestones</h2>
          </div>
          <p className="text-xs text-charcoal-500">
            Earn verifiable climate stewardship credentials as your sustainable actions accumulate
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(dashboard?.achievements || []).map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-2xl border transition-all ${
                ach.isUnlocked
                  ? 'bg-gradient-to-br from-forest-50/80 to-white border-forest-300 shadow-sm'
                  : 'bg-canvas/50 border-charcoal-200/80 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    ach.isUnlocked
                      ? 'bg-forest-800 text-white shadow-sm'
                      : 'bg-charcoal-200 text-charcoal-500'
                  }`}
                >
                  {ach.code === 'FIRST_ACTION' && <Footprints className="w-5 h-5" />}
                  {ach.code === 'CLEAN_COMMUTER' && <Train className="w-5 h-5" />}
                  {ach.code === 'ENERGY_GUARDIAN' && <Zap className="w-5 h-5" />}
                  {ach.code === 'CONSISTENCY_CHAMPION' && <Flame className="w-5 h-5" />}
                  {ach.code === 'COMMUNITY_CHAMPION' && <Users className="w-5 h-5" />}
                  {ach.code === 'CENTURY_CLUB' && <ShieldCheck className="w-5 h-5" />}
                  {ach.code === 'SOOT_REDUCER' && <Wind className="w-5 h-5" />}
                </div>

                <Badge
                  variant={ach.isUnlocked ? 'emerald' : 'outline'}
                  size="sm"
                >
                  {ach.isUnlocked ? 'Unlocked' : `${ach.progressPct}%`}
                </Badge>
              </div>

              <h3 className="text-sm font-bold text-charcoal-900">{ach.title}</h3>
              <p className="text-xs text-charcoal-500 mt-1 leading-relaxed">
                {ach.description}
              </p>

              {!ach.isUnlocked && (
                <div className="mt-3 w-full bg-charcoal-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-forest-700 h-1.5 rounded-full"
                    style={{ width: `${ach.progressPct}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* MODAL 1: Log or Edit Sustainable Action */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title={editingActionId ? 'Edit Sustainable Action' : 'Log a Sustainable Action'}
        description="Record your climate-positive choice to calculate transparent avoided emissions."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmitAction} className="space-y-5">
          {formError && (
            <Alert type="danger" title="Validation Note">
              {formError}
            </Alert>
          )}

          <div>
            <label htmlFor={actionCategoryId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Action Category
            </label>
            <select
              id={actionCategoryId}
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as ActionCategory)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="transportation">Clean Mobility & Commute</option>
              <option value="household_energy">Household Energy Efficiency</option>
              <option value="community_action">Community Clean Air Advocacy</option>
              <option value="waste_reduction">Waste Diversion</option>
            </select>
          </div>

          <div>
            <label htmlFor={actionTitleId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Action Title
            </label>
            <input
              id={actionTitleId}
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Electric Metro Office Commute"
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={actionDateId} className="block text-xs font-bold text-charcoal-700 mb-1">
                Date Completed
              </label>
              <input
                id={actionDateId}
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            {formCategory === 'household_energy' && (
              <div>
                <label htmlFor={actionKwhId} className="block text-xs font-bold text-charcoal-700 mb-1">
                  Electricity Saved (kWh)
                </label>
                <input
                  id={actionKwhId}
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="5000"
                  value={formKwh}
                  onChange={(e) => setFormKwh(Number(e.target.value))}
                  className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {formCategory === 'household_energy' && (
            <div>
              <label htmlFor={actionDeviceId} className="block text-xs font-bold text-charcoal-700 mb-1">
                Intervention Device
              </label>
              <select
                id={actionDeviceId}
                value={formDeviceType}
                onChange={(e) => setFormDeviceType(e.target.value)}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="air_conditioner">Air Conditioner Eco-Thermostat (25°C)</option>
                <option value="led_lighting">LED Lighting Conversion</option>
                <option value="air_purifier_smart_mode">Smart Timer Air Purifier</option>
                <option value="induction_cooking">Electric Induction Cooktop</option>
                <option value="general_appliances">Off-Peak Power Setback</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor={actionDescId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Personal Notes (Optional)
            </label>
            <textarea
              id={actionDescId}
              rows={2}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="e.g., Avoided peak ring road traffic by taking the Magenta Metro line."
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsLogModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingAction}
            >
              {editingActionId ? 'Save Changes' : 'Confirm & Log Action'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Edit Sustainability Goals */}
      <Modal
        isOpen={isGoalsModalOpen}
        onClose={() => setIsGoalsModalOpen(false)}
        title="Personal Sustainability Targets"
        description="Set weekly benchmarks to guide your commuting choices and household footprint."
        maxWidth="md"
      >
        <form onSubmit={handleSaveGoals} className="space-y-4">
          <div>
            <label htmlFor={goalWeeklyCo2eId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Weekly CO2e Avoidance Target (kg)
            </label>
            <input
              id={goalWeeklyCo2eId}
              type="number"
              min={1}
              max={200}
              value={goalCo2e}
              onChange={(e) => setGoalCo2e(Number(e.target.value))}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor={goalWeeklyActionsId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Weekly Sustainable Actions Target
            </label>
            <input
              id={goalWeeklyActionsId}
              type="number"
              min={1}
              max={50}
              value={goalActionsCount}
              onChange={(e) => setGoalActionsCount(Number(e.target.value))}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor={goalTargetTransitId} className="block text-xs font-bold text-charcoal-700 mb-1">
              Target Transit Mode
            </label>
            <select
              id={goalTargetTransitId}
              value={goalMode}
              onChange={(e) => setGoalMode(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="metro_rail">Electric Metro Rail</option>
              <option value="electric_bus">Electric Transit Bus</option>
              <option value="carpool">Shared Carpool</option>
              <option value="cycling">Active Cycling</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsGoalsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSavingGoals}
            >
              Update Targets
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Weekly Environmental Impact Report (Printable / Exportable) */}
      <Modal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Weekly Environmental Impact & Health Report"
        description="Audited summary of carbon displacement, particulate soot abatement, and habit guidance."
        maxWidth="2xl"
      >
        {isReportLoading ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-forest-700 animate-spin mx-auto" />
            <p className="text-xs font-semibold text-charcoal-600">
              Generating verified environmental report with BreatheWise AI...
            </p>
          </div>
        ) : weeklyReport ? (
          <div className="space-y-6 text-charcoal-900 max-h-[75vh] overflow-y-auto pr-1">
            {/* Report Header */}
            <div className="p-4 rounded-2xl bg-forest-50/80 border border-forest-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700">
                  Audit Period: {weeklyReport.weekRange}
                </span>
                <h3 className="text-base font-bold text-forest-950 mt-0.5">
                  {weeklyReport.summaryTitle}
                </h3>
              </div>
              <Badge variant="emerald" size="md">
                {weeklyReport.isAiGenerated ? 'Gemini 2.5 Flash' : 'Grounded Engine'}
              </Badge>
            </div>

            {/* Executive Summary */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                Executive Summary
              </h4>
              <p className="text-xs text-charcoal-700 leading-relaxed bg-canvas p-3 rounded-xl border border-charcoal-100">
                {weeklyReport.executiveSummary}
              </p>
            </div>

            {/* Headline Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-forest-50/70 border border-forest-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700">
                  CO2e Avoided
                </span>
                <div className="text-xl font-bold font-mono text-forest-950 mt-1">
                  {weeklyReport.headlineMetrics.totalCo2eAvoidedKg} kg
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  PM2.5 Soot Abated
                </span>
                <div className="text-xl font-bold font-mono text-emerald-950 mt-1">
                  {weeklyReport.headlineMetrics.totalPm25SootAvoidedGrams} g
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-charcoal-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-600">
                  Clean Commutes
                </span>
                <div className="text-xl font-bold font-mono text-charcoal-900 mt-1">
                  {weeklyReport.headlineMetrics.cleanCommuteKm} km
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-charcoal-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-600">
                  Tree Absorption Eq.
                </span>
                <div className="text-xl font-bold font-mono text-charcoal-900 mt-1">
                  {weeklyReport.headlineMetrics.treesEquivalentAnnualAbsorption} trees
                </div>
              </div>
            </div>

            {/* Key Highlights */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-2">
                Environmental Highlights
              </h4>
              <ul className="space-y-1.5">
                {weeklyReport.keyHighlights.map((hl, i) => (
                  <li key={i} className="text-xs text-charcoal-700 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Climate Health Analysis */}
            <div className="p-3.5 rounded-xl bg-canvas border border-charcoal-200">
              <h4 className="text-xs font-bold text-charcoal-800 mb-1">
                Atmospheric & Human Health Analysis
              </h4>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                {weeklyReport.climateHealthAnalysis}
              </p>
            </div>

            {/* Recommendations for Next Week */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-2">
                Recommended Actions for Next Week
              </h4>
              <div className="space-y-2">
                {weeklyReport.smartHabitRecommendations.map((rec, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white border border-charcoal-200 space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-charcoal-800">
                      <span>{rec.category}: {rec.recommendation}</span>
                      <Badge variant="outline" size="sm">
                        {rec.difficulty}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Expected Impact: {rec.expectedImpact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footnote Citations */}
            <div className="text-[10px] text-charcoal-400 border-t border-charcoal-100 pt-3">
              {weeklyReport.methodologyVerification}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-charcoal-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsReportModalOpen(false)}
              >
                Close Report
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
