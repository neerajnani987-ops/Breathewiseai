import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  ShieldAlert,
  Sun,
  Moon,
  Briefcase,
  Home,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  TrendingDown,
  Info,
  Scale,
  Award,
  BarChart3,
  Check,
  X,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { useToast } from '../context/ToastContext';
import {
  routineApiService,
  DailyRoutinePlan,
  RoutineActivity,
  UserRoutinePreferences,
  RoutineProgress,
  WeeklyProgressData,
} from '../services/routineService';
import { EnvironmentalSnapshot } from '../types/environmental';

export interface DailyPlannerPageProps {
  routine?: any;
  onToggleTask?: (taskId: string) => void;
  onAddTask?: (task: any) => void;
  snapshot?: EnvironmentalSnapshot | null;
  userProfile?: any;
}

export const DailyPlannerPage: React.FC<DailyPlannerPageProps> = ({
  snapshot,
}) => {
  const { addToast } = useToast();

  // Primary Data States
  const [plan, setPlan] = useState<DailyRoutinePlan | null>(null);
  const [preferences, setPreferences] = useState<UserRoutinePreferences | null>(null);
  const [progress, setProgress] = useState<RoutineProgress | null>(null);
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyProgressData | null>(null);

  // UI States
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'timeline' | 'comparison' | 'progress'>('timeline');
  const [filterSection, setFilterSection] = useState<string>('all');
  const [selectedActivity, setSelectedActivity] = useState<RoutineActivity | null>(null);
  const [isPrefsModalOpen, setIsPrefsModalOpen] = useState<boolean>(false);
  const [isAddCustomModalOpen, setIsAddCustomModalOpen] = useState<boolean>(false);

  // Preference Form Temporary State
  const [prefForm, setPrefForm] = useState<Partial<UserRoutinePreferences>>({});

  // Custom Task State
  const [customTitle, setCustomTitle] = useState('');
  const [customTime, setCustomTime] = useState('02:00 PM');
  const [customSection, setCustomSection] = useState<RoutineActivity['section']>('afternoon');
  const [customDesc, setCustomDesc] = useState('');
  const [customAlternative, setCustomAlternative] = useState('');

  // Initial Data Fetch
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [todayPlan, userPrefs, progressData] = await Promise.all([
        routineApiService.getTodayPlan(
          snapshot?.location.latitude,
          snapshot?.location.longitude,
          snapshot?.location.cityName
        ),
        routineApiService.getPreferences(),
        routineApiService.getProgress(),
      ]);

      setPlan(todayPlan);
      setPreferences(userPrefs);
      setPrefForm(userPrefs);
      setProgress(progressData.today);
      setWeeklyProgress(progressData.weekly);
    } catch (err: any) {
      console.warn('Failed to load online routine plan:', err);
      // Fallback plan generation handled by backend or local state
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    try {
      const newPlan = await routineApiService.generatePlan({
        location: snapshot
          ? {
              latitude: snapshot.location.latitude,
              longitude: snapshot.location.longitude,
              cityName: snapshot.location.cityName,
              country: snapshot.location.country,
            }
          : undefined,
        preferences: prefForm,
      });

      setPlan(newPlan);
      const progressData = await routineApiService.getProgress();
      setProgress(progressData.today);

      addToast({
        type: 'success',
        title: 'Daily Plan Synchronized',
        message: `Generated AI routine grounded in live ${newPlan.cityName} air quality.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Plan Generation Failed',
        message: err.message || 'Unable to generate new plan at this moment.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleActivity = async (activityId: string, currentCompleted: boolean) => {
    if (!plan) return;
    const nextCompleted = !currentCompleted;

    // Optimistic UI update
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        activities: prev.activities.map((a) =>
          a.id === activityId ? { ...a, isCompleted: nextCompleted, isSkipped: false } : a
        ),
      };
    });

    try {
      const res = await routineApiService.toggleActivity(plan.id, activityId, nextCompleted);
      setProgress(res.progress);
      if (res.plan) setPlan(res.plan);

      if (nextCompleted) {
        addToast({
          type: 'success',
          title: 'Action Completed',
          message: 'Great job! Logged particulate dose reduction for this activity.',
        });
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not record activity completion on server.',
      });
      loadData(); // Revert
    }
  };

  const handleSkipActivity = async (activityId: string, currentSkipped: boolean) => {
    if (!plan) return;
    const nextSkipped = !currentSkipped;

    try {
      const res = await routineApiService.skipActivity(plan.id, activityId, nextSkipped);
      setProgress(res.progress);
      if (res.plan) setPlan(res.plan);

      addToast({
        type: 'info',
        title: nextSkipped ? 'Activity Skipped' : 'Activity Restored',
        message: nextSkipped ? 'Activity marked as skipped for today.' : 'Activity restored to schedule.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Skip Failed',
        message: err.message,
      });
    }
  };

  const handleRegenerateActivity = async (activity: RoutineActivity) => {
    if (!plan) return;
    setRegeneratingId(activity.id);

    try {
      const updatedPlan = await routineApiService.regenerateActivity(
        plan.id,
        activity.id,
        activity.section,
        'User requested alternative intervention'
      );
      setPlan(updatedPlan);
      addToast({
        type: 'success',
        title: 'Activity Regenerated',
        message: `Tailored a new alternative activity for the ${activity.section} slot.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Regeneration Failed',
        message: err.message,
      });
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleSaveActivity = async (activity: RoutineActivity) => {
    try {
      await routineApiService.saveActivity(activity);
      setPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          activities: prev.activities.map((a) => (a.id === activity.id ? { ...a, isSaved: true } : a)),
        };
      });
      addToast({
        type: 'success',
        title: 'Saved to Favorites',
        message: `"${activity.title}" saved to your sustainable routine playbook.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message,
      });
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await routineApiService.updatePreferences(prefForm);
      setPreferences(updated);
      setIsPrefsModalOpen(false);
      addToast({
        type: 'success',
        title: 'Preferences Updated',
        message: 'Your schedule, commute, and health preferences have been saved.',
      });
      // Prompt regeneration
      handleGeneratePlan();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message,
      });
    }
  };

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !plan) return;

    const newActivity: RoutineActivity = {
      id: `custom_${Date.now()}`,
      section: customSection,
      title: customTitle,
      recommendedTime: customTime,
      description: customDesc || 'Custom scheduled protective habit.',
      pollutionReason: 'Personalized exposure mitigation during daytime hours.',
      recommendedAction: customAlternative || customDesc || 'Execute scheduled low-emission habit.',
      expectedBenefit: 'Avoids particulate lung deposition and reduces local soot footprint.',
      alternativeActivity: 'Indoor filtered room activity.',
      estimatedImpact: '-50% localized exposure dose.',
      priority: 'medium',
      isCompleted: false,
      isSkipped: false,
      isSaved: false,
    };

    setPlan({
      ...plan,
      activities: [...plan.activities, newActivity],
    });

    setIsAddCustomModalOpen(false);
    setCustomTitle('');
    setCustomDesc('');
    setCustomAlternative('');
    addToast({
      type: 'success',
      title: 'Activity Added',
      message: `"${newActivity.title}" added to your today routine.`,
    });
  };

  const filteredActivities = plan?.activities.filter((act) => {
    if (filterSection === 'all') return true;
    return act.section === filterSection;
  }) || [];

  const getSectionIcon = (section: RoutineActivity['section']) => {
    switch (section) {
      case 'morning':
        return <Sun className="w-4 h-4 text-amber-500" />;
      case 'commute':
        return <Briefcase className="w-4 h-4 text-blue-500" />;
      case 'afternoon':
        return <Sun className="w-4 h-4 text-emerald-600" />;
      case 'evening':
        return <Home className="w-4 h-4 text-purple-500" />;
      case 'night':
        return <Moon className="w-4 h-4 text-indigo-500" />;
      default:
        return <Clock className="w-4 h-4 text-charcoal-400" />;
    }
  };

  const getPriorityBadgeVariant = (priority: RoutineActivity['priority']) => {
    switch (priority) {
      case 'high':
        return 'rose';
      case 'medium':
        return 'amber';
      case 'low':
        return 'outline';
      default:
        return 'default';
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-charcoal-600 font-medium animate-pulse">
          Synchronizing personalized routine with atmospheric telemetry...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-12">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-forest-50 border border-forest-100 flex items-center justify-center text-forest-800">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-charcoal-900 tracking-tight">
                AI Daily Routine Planner
              </h1>
              <p className="text-xs text-charcoal-500 font-medium">
                {plan?.date || new Date().toISOString().split('T')[0]} • {plan?.cityName || 'Delhi'}, {plan?.country || 'India'}
                {plan?.isVerifiedTelemetry ? (
                  <span className="ml-2 text-emerald-700 font-semibold">• Grounded in Live Open-Meteo Telemetry</span>
                ) : (
                  <span className="ml-2 text-amber-700 font-semibold">• General Urban Baseline Guidance</span>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setIsPrefsModalOpen(true)}
            variant="outline"
            size="sm"
            leftIcon={<Sliders className="w-4 h-4" />}
          >
            Preferences
          </Button>

          <Button
            onClick={handleGeneratePlan}
            disabled={isGenerating}
            variant="primary"
            size="sm"
            leftIcon={isGenerating ? <Spinner size="sm" /> : <Sparkles className="w-4 h-4" />}
          >
            {isGenerating ? 'Synthesizing...' : 'Regenerate Plan'}
          </Button>

          <Button
            onClick={() => setIsAddCustomModalOpen(true)}
            variant="outline"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Action
          </Button>
        </div>
      </div>

      {/* Atmospheric Diurnal Synchronizer Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Morning Inversion Trap Warning */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-50/80 to-amber-50/40 border border-rose-200/80 shadow-subtle space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-900 font-bold text-xs uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Radiation Inversion Peak</span>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-900">
              06:00 – 10:00 AM
            </span>
          </div>
          <p className="text-xs text-rose-950/80 leading-relaxed">
            Stagnant ground inversion traps vehicular soot and wood smoke. Keep windows sealed, set air purifiers to medium, and avoid outdoor jogging or aerobic exertion.
          </p>
        </div>

        {/* Midday Solar Convective Window */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-teal-50/40 border border-emerald-200/80 shadow-subtle space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider">
              <Sun className="w-4 h-4 text-emerald-600" />
              <span>Solar Convective Trough</span>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
              01:30 – 03:30 PM
            </span>
          </div>
          <p className="text-xs text-emerald-950/80 leading-relaxed">
            Solar heating drives planetary boundary layer expansion, cutting surface PM2.5 by ~40%. Optimal window for a 15-minute cross-ventilation flush and necessary outdoor errands.
          </p>
        </div>
      </div>

      {/* View Switcher Tabs & Progress Gauge */}
      <div className="p-4 rounded-2xl bg-white border border-charcoal-100 shadow-subtle flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-charcoal-50 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('timeline')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'timeline'
                ? 'bg-white text-forest-900 shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Today's Routine Timeline</span>
          </button>

          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'comparison'
                ? 'bg-white text-forest-900 shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Smart Plan Comparison</span>
          </button>

          <button
            onClick={() => setActiveTab('progress')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'progress'
                ? 'bg-white text-forest-900 shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Daily Progress Tracker</span>
          </button>
        </div>

        {/* Routine Completion Bar */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="text-right">
            <span className="text-xs font-bold text-charcoal-800">
              {progress?.completedActivityIds.length || 0} of {plan?.activities.length || 5} Completed
            </span>
            <span className="block text-[11px] text-emerald-700 font-semibold">
              {progress?.completionRatePct || 0}% Routine Score
            </span>
          </div>
          <div className="w-28 sm:w-36 h-3 bg-charcoal-100 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-forest-700 rounded-full transition-all duration-500"
              style={{ width: `${progress?.completionRatePct || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* TAB 1: TIMELINE VIEW */}
      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {/* Section Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'all', label: 'All Schedule Sections' },
              { id: 'morning', label: 'Morning Routine' },
              { id: 'commute', label: 'Commute & School Run' },
              { id: 'afternoon', label: 'Afternoon & Ventilation' },
              { id: 'evening', label: 'Evening Routine' },
              { id: 'night', label: 'Night & Sleep Sanctuary' },
            ].map((sec) => (
              <button
                key={sec.id}
                onClick={() => setFilterSection(sec.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  filterSection === sec.id
                    ? 'bg-forest-800 text-white shadow-sm'
                    : 'bg-white border border-charcoal-200 text-charcoal-600 hover:bg-canvas'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {/* Activity Cards List */}
          <div className="space-y-4">
            {filteredActivities.map((act) => {
              const isBusyRegen = regeneratingId === act.id;
              return (
                <div
                  key={act.id}
                  className={`relative p-5 rounded-3xl border transition-all duration-300 ${
                    act.isCompleted
                      ? 'bg-forest-50/50 border-forest-200/80 shadow-subtle'
                      : act.isSkipped
                      ? 'bg-charcoal-50/60 border-charcoal-200/60 opacity-60'
                      : 'bg-white border-charcoal-100 shadow-premium hover:border-forest-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    {/* Left: Checkbox & Activity Content */}
                    <div className="flex items-start gap-4 flex-1">
                      <button
                        onClick={() => handleToggleActivity(act.id, act.isCompleted)}
                        className="mt-1 focus:outline-none transition-transform active:scale-95"
                        aria-label={act.isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                      >
                        {act.isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                        ) : (
                          <Circle className="w-6 h-6 text-charcoal-300 hover:text-forest-600" />
                        )}
                      </button>

                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-forest-800 bg-forest-100/80 px-2.5 py-0.5 rounded-lg">
                            {getSectionIcon(act.section)}
                            <span>{act.recommendedTime}</span>
                          </span>

                          <Badge variant="outline" size="sm" className="capitalize">
                            {act.section}
                          </Badge>

                          <Badge variant={getPriorityBadgeVariant(act.priority)} size="sm" className="uppercase tracking-wider text-[10px]">
                            {act.priority} Priority
                          </Badge>

                          {act.isSkipped && (
                            <Badge variant="default" size="sm" className="bg-charcoal-200 text-charcoal-700">
                              Skipped
                            </Badge>
                          )}
                        </div>

                        <h3
                          className={`text-base font-bold tracking-tight ${
                            act.isCompleted ? 'text-charcoal-500 line-through' : 'text-charcoal-900'
                          }`}
                        >
                          {act.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
                          {act.description}
                        </p>

                        {/* Direct Atmospheric Causal Rationale Box */}
                        <div className="p-3.5 rounded-2xl bg-canvas border border-charcoal-100 text-xs space-y-2">
                          <div>
                            <strong className="text-charcoal-900">Pollution Reason: </strong>
                            <span className="text-charcoal-700">{act.pollutionReason}</span>
                          </div>

                          <div className="text-forest-900">
                            <strong>Recommended Action: </strong>
                            <span>{act.recommendedAction}</span>
                          </div>

                          {act.expectedBenefit && (
                            <div className="text-emerald-800 font-medium pt-1 border-t border-charcoal-100">
                              <strong>Expected Benefit: </strong>
                              <span>{act.expectedBenefit}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Impact Badge & Micro-Actions */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-charcoal-100">
                      <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold font-mono text-right">
                        {act.estimatedImpact}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleSaveActivity(act)}
                          title="Save to Favorite Habits"
                          className="p-1.5 rounded-lg border border-charcoal-200 text-charcoal-600 hover:text-forest-700 hover:border-forest-300 transition-colors"
                        >
                          {act.isSaved ? (
                            <BookmarkCheck className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          onClick={() => handleRegenerateActivity(act)}
                          disabled={isBusyRegen}
                          title="Regenerate this specific activity"
                          className="p-1.5 rounded-lg border border-charcoal-200 text-charcoal-600 hover:text-forest-700 hover:border-forest-300 transition-colors"
                        >
                          {isBusyRegen ? <Spinner size="sm" /> : <RotateCcw className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => handleSkipActivity(act.id, act.isSkipped)}
                          title={act.isSkipped ? 'Unskip activity' : 'Skip activity today'}
                          className="p-1.5 rounded-lg border border-charcoal-200 text-charcoal-600 hover:text-rose-700 hover:border-rose-300 transition-colors"
                        >
                          {act.isSkipped ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => setSelectedActivity(act)}
                          title="View scientific explanation & alternatives"
                          className="p-1.5 rounded-lg border border-charcoal-200 text-charcoal-600 hover:text-forest-700 hover:border-forest-300 transition-colors"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SMART PLAN COMPARISON */}
      {activeTab === 'comparison' && plan && (
        <div className="space-y-6 animate-fade-in">
          {/* Comparison Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Original Habits */}
            <div className="p-6 rounded-3xl bg-charcoal-50/70 border border-charcoal-200 space-y-4">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-sm uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Original High-Exposure Baseline</span>
              </div>
              <p className="text-xs sm:text-sm text-charcoal-700 leading-relaxed">
                {plan.smartComparison.originalRoutineSummary}
              </p>
              <div className="p-3.5 rounded-2xl bg-white border border-charcoal-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Solo Car Engine Idling:</span>
                  <span className="font-bold text-rose-700">~15–20 mins daily</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Inhaled Morning Smog Dose:</span>
                  <span className="font-bold text-rose-700">100% Baseline</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Window Opening Timing:</span>
                  <span className="font-bold text-rose-700">Morning Inversion Peak</span>
                </div>
              </div>
            </div>

            {/* AI-Suggested Cleaner Habits */}
            <div className="p-6 rounded-3xl bg-forest-50/70 border border-forest-200 space-y-4">
              <div className="flex items-center gap-2 text-forest-900 font-bold text-sm uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-forest-700" />
                <span>AI-Suggested Cleaner Routine</span>
              </div>
              <p className="text-xs sm:text-sm text-forest-950 leading-relaxed">
                {plan.smartComparison.cleanerRoutineSummary}
              </p>
              <div className="p-3.5 rounded-2xl bg-white border border-forest-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Vehicle Cold Starts Avoided:</span>
                  <span className="font-bold text-emerald-700">
                    {plan.smartComparison.vehicleTripsAvoided} trips / day
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Avoided Tailpipe Soot:</span>
                  <span className="font-bold text-emerald-700">
                    -{plan.smartComparison.emissionsAvoidedGrams}g PM2.5
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-500">Direct Inhaled Dose Cut:</span>
                  <span className="font-bold text-emerald-700">
                    -{plan.smartComparison.exposureReductionPct}% Alveolar Dose
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quantitative Impact Dashboard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-charcoal-100 text-center shadow-subtle">
              <span className="block text-2xl font-black text-forest-800">
                -{plan.smartComparison.exposureReductionPct}%
              </span>
              <span className="text-xs text-charcoal-500 font-medium">Inhaled Dose Avoided</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-charcoal-100 text-center shadow-subtle">
              <span className="block text-2xl font-black text-emerald-700">
                -{plan.smartComparison.emissionsAvoidedGrams}g
              </span>
              <span className="text-xs text-charcoal-500 font-medium">Tailpipe PM2.5 Abated</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-charcoal-100 text-center shadow-subtle">
              <span className="block text-2xl font-black text-teal-700">
                -{plan.smartComparison.co2eAvoidedKg} kg
              </span>
              <span className="text-xs text-charcoal-500 font-medium">CO2e Emissions Cut</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-charcoal-100 text-center shadow-subtle">
              <span className="block text-2xl font-black text-blue-700">
                {plan.smartComparison.vehicleTripsAvoided}
              </span>
              <span className="text-xs text-charcoal-500 font-medium">Solo Trips Shifted</span>
            </div>
          </div>

          {/* Assumptions & Methodology Drawer */}
          <div className="p-5 rounded-2xl bg-white border border-charcoal-100 shadow-subtle space-y-3">
            <h4 className="text-xs font-bold text-charcoal-800 uppercase tracking-wider">
              Transparent Calculation Assumptions & Science
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-charcoal-600">
              {plan.smartComparison.assumptions.map((assump, idx) => (
                <li key={idx} className="leading-relaxed">
                  {assump}
                </li>
              ))}
            </ul>
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-950/80 leading-relaxed">
              <strong>Methodology Distinction: </strong>
              {plan.smartComparison.methodologyNote}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DAILY PROGRESS TRACKER */}
      {activeTab === 'progress' && (
        <div className="space-y-6 animate-fade-in">
          {/* Top Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card variant="default" padding="md" className="text-center space-y-1">
              <Award className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
              <span className="block text-2xl font-black text-charcoal-900">
                {progress?.completedActivityIds.length || 0}
              </span>
              <span className="text-xs text-charcoal-500">Activities Completed</span>
            </Card>

            <Card variant="default" padding="md" className="text-center space-y-1">
              <X className="w-5 h-5 mx-auto text-charcoal-400 mb-1" />
              <span className="block text-2xl font-black text-charcoal-900">
                {progress?.skippedActivityIds.length || 0}
              </span>
              <span className="text-xs text-charcoal-500">Activities Skipped</span>
            </Card>

            <Card variant="default" padding="md" className="text-center space-y-1">
              <Sparkles className="w-5 h-5 mx-auto text-forest-700 mb-1" />
              <span className="block text-2xl font-black text-forest-800">
                {progress?.sustainableHabitsCompleted || 0}
              </span>
              <span className="text-xs text-charcoal-500">Sustainable Habits Logged</span>
            </Card>

            <Card variant="default" padding="md" className="text-center space-y-1">
              <TrendingDown className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
              <span className="block text-2xl font-black text-emerald-700">
                -{progress?.estimatedPm25GramsAvoided || 0}g
              </span>
              <span className="text-xs text-charcoal-500">Community PM2.5 Abated</span>
            </Card>
          </div>

          {/* 7-Day Weekly History Tracker */}
          <Card variant="default" padding="lg" className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-charcoal-900">7-Day Routine Consistency</h3>
                <p className="text-xs text-charcoal-500">
                  Weekly Average Completion Rate: {weeklyProgress?.weeklyAverageCompletionPct || 0}%
                </p>
              </div>
              <Badge variant="emerald" size="sm">
                Total {weeklyProgress?.totalCompletedCount || 0} Actions Logged
              </Badge>
            </div>

            {/* Weekly Bars */}
            <div className="grid grid-cols-7 gap-2 pt-4">
              {weeklyProgress?.dailyHistory.map((day, idx) => {
                const dayName = new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <span className="text-[11px] font-bold text-charcoal-600">
                      {day.completionRatePct}%
                    </span>
                    <div className="w-full bg-charcoal-100 rounded-lg h-32 flex items-end p-1">
                      <div
                        className="w-full bg-gradient-to-t from-forest-700 to-emerald-500 rounded-md transition-all duration-500"
                        style={{ height: `${Math.max(day.completionRatePct, 8)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-charcoal-500 uppercase">{dayName}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* DETAIL MODAL: Why this matters & alternative */}
      {selectedActivity && (
        <Modal
          isOpen={!!selectedActivity}
          onClose={() => setSelectedActivity(null)}
          title={selectedActivity.title}
          description={`Recommended for ${selectedActivity.recommendedTime} (${selectedActivity.section} routine)`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs sm:text-sm text-charcoal-700 leading-relaxed">
            <div className="p-3.5 rounded-2xl bg-canvas border border-charcoal-100 space-y-1">
              <strong className="text-charcoal-900 block font-bold text-xs uppercase tracking-wide">
                Pollution Reason & Health Vulnerability
              </strong>
              <p>{selectedActivity.pollutionReason}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-forest-50/60 border border-forest-100 space-y-1 text-forest-950">
              <strong className="text-forest-900 block font-bold text-xs uppercase tracking-wide">
                Recommended Action
              </strong>
              <p>{selectedActivity.recommendedAction}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1 text-emerald-950">
              <strong className="text-emerald-900 block font-bold text-xs uppercase tracking-wide">
                Alternative Indoor Option
              </strong>
              <p>{selectedActivity.alternativeActivity}</p>
            </div>

            <div className="p-3 rounded-xl bg-charcoal-50 border border-charcoal-200 flex justify-between items-center text-xs">
              <span className="text-charcoal-600">Calculated Inhaled Exposure Cut:</span>
              <span className="font-mono font-bold text-forest-800">{selectedActivity.estimatedImpact}</span>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={() => setSelectedActivity(null)} variant="primary" size="sm">
                Close Explanation
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* PREFERENCES MODAL */}
      <Modal
        isOpen={isPrefsModalOpen}
        onClose={() => setIsPrefsModalOpen(false)}
        title="Routine Preferences & Timings"
        description="Configure your schedule, commuting preferences, and family health vulnerabilities."
        maxWidth="lg"
      >
        <form onSubmit={handleSavePreferences} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Wake-up Time</label>
              <input
                type="time"
                value={prefForm.wakeTime || '06:30'}
                onChange={(e) => setPrefForm({ ...prefForm, wakeTime: e.target.value })}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Sleep Time</label>
              <input
                type="time"
                value={prefForm.sleepTime || '22:30'}
                onChange={(e) => setPrefForm({ ...prefForm, sleepTime: e.target.value })}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Work/School Start</label>
              <input
                type="time"
                value={prefForm.workSchedule?.startTime || '09:00'}
                onChange={(e) =>
                  setPrefForm({
                    ...prefForm,
                    workSchedule: {
                      startTime: e.target.value,
                      endTime: prefForm.workSchedule?.endTime || '17:30',
                      isWorkFromHome: prefForm.workSchedule?.isWorkFromHome || false,
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Work/School End</label>
              <input
                type="time"
                value={prefForm.workSchedule?.endTime || '17:30'}
                onChange={(e) =>
                  setPrefForm({
                    ...prefForm,
                    workSchedule: {
                      startTime: prefForm.workSchedule?.startTime || '09:00',
                      endTime: e.target.value,
                      isWorkFromHome: prefForm.workSchedule?.isWorkFromHome || false,
                    },
                  })
                }
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Preferred Commute Mode</label>
              <select
                value={prefForm.commuteMethod || 'car_solo'}
                onChange={(e) => setPrefForm({ ...prefForm, commuteMethod: e.target.value as any })}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              >
                <option value="car_solo">Solo Personal Car</option>
                <option value="carpool">Carpool / Ride-share</option>
                <option value="public_transit">Public Metro / Bus</option>
                <option value="two_wheeler">Two-Wheeler (Motorcycle/Scooter)</option>
                <option value="walking_cycling">Walking / Cycling</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">One-Way Distance (km)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={prefForm.commuteDistanceKm || 12}
                onChange={(e) => setPrefForm({ ...prefForm, commuteDistanceKm: Number(e.target.value) })}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Household Health Flags */}
          <div className="p-3 rounded-2xl bg-canvas border border-charcoal-100 space-y-2">
            <span className="block text-xs font-bold text-charcoal-800 uppercase tracking-wide">
              Family Vulnerabilities
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs text-charcoal-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefForm.familyProfile?.hasAsthma || false}
                  onChange={(e) =>
                    setPrefForm({
                      ...prefForm,
                      familyProfile: {
                        infants: prefForm.familyProfile?.infants || 0,
                        children: prefForm.familyProfile?.children || 1,
                        adults: prefForm.familyProfile?.adults || 2,
                        seniors: prefForm.familyProfile?.seniors || 0,
                        hasAsthma: e.target.checked,
                        hasCardiovascular: prefForm.familyProfile?.hasCardiovascular || false,
                        isPregnant: prefForm.familyProfile?.isPregnant || false,
                      },
                    })
                  }
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <span>Asthma / Respiratory Sensitive</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefForm.familyProfile?.hasCardiovascular || false}
                  onChange={(e) =>
                    setPrefForm({
                      ...prefForm,
                      familyProfile: {
                        infants: prefForm.familyProfile?.infants || 0,
                        children: prefForm.familyProfile?.children || 1,
                        adults: prefForm.familyProfile?.adults || 2,
                        seniors: prefForm.familyProfile?.seniors || 0,
                        hasAsthma: prefForm.familyProfile?.hasAsthma || false,
                        hasCardiovascular: e.target.checked,
                        isPregnant: prefForm.familyProfile?.isPregnant || false,
                      },
                    })
                  }
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <span>Cardiovascular Risk</span>
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsPrefsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save & Apply
            </Button>
          </div>
        </form>
      </Modal>

      {/* ADD CUSTOM TASK MODAL */}
      <Modal
        isOpen={isAddCustomModalOpen}
        onClose={() => setIsAddCustomModalOpen(false)}
        title="Add Custom Routine Action"
        description="Insert an additional low-exposure habit into your timeline."
        maxWidth="md"
      >
        <form onSubmit={handleAddCustomTask} className="space-y-4">
          <Input
            label="Activity Title"
            placeholder="e.g. 15-Minute Living Room Micro-Mobility"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Time Slot</label>
              <input
                type="text"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                placeholder="02:15 PM"
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Section</label>
              <select
                value={customSection}
                onChange={(e) => setCustomSection(e.target.value as any)}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              >
                <option value="morning">Morning Routine</option>
                <option value="commute">Commute / School Run</option>
                <option value="afternoon">Afternoon & Ventilation</option>
                <option value="evening">Evening Routine</option>
                <option value="night">Night & Sleep Sanctuary</option>
              </select>
            </div>
          </div>

          <Input
            label="Description"
            placeholder="e.g. Move stretching routine indoors with air purifier on medium"
            value={customDesc}
            onChange={(e) => setCustomDesc(e.target.value)}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsAddCustomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add to Schedule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
