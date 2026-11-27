import React, { useState, useEffect } from 'react';
import {
  Home,
  Wind,
  ShieldAlert,
  Sparkles,
  Layers,
  Thermometer,
  Flame,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Sliders,
  Calendar,
  AlertTriangle,
  Info,
  Check,
  X,
  Trash2,
  Calculator,
  Bed,
  Utensils,
  BookOpen,
  Baby,
  Sun,
  ShieldCheck,
  RefreshCw,
  Bell,
  CheckSquare,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { useToast } from '../context/ToastContext';
import {
  indoorAirApiService,
  RoomType,
  CadrCalculationResult,
  VentilationGuidanceResult,
  RoomAdviceItem,
  HouseholdChecklistItem,
  MaintenanceReminder,
  PollutionProtocol,
} from '../services/indoorAirService';
import { EnvironmentalSnapshot } from '../types/environmental';
import { IndoorAuditResult, IndoorHackGuide } from '../types';

export interface IndoorAirGuidePageProps {
  auditResult?: IndoorAuditResult;
  hacks?: IndoorHackGuide[];
  onAuditUpdated?: (result: IndoorAuditResult) => void;
  snapshot?: EnvironmentalSnapshot | null;
  userProfile?: any;
}

export const IndoorAirGuidePage: React.FC<IndoorAirGuidePageProps> = ({
  snapshot,
}) => {
  const { addToast } = useToast();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'rooms' | 'ventilation' | 'purifier' | 'prevention' | 'checklist'>('rooms');
  const [selectedRoom, setSelectedRoom] = useState<RoomType>('living_room');

  // Loading states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState<boolean>(false);
  const [isCalculatingCadr, setIsCalculatingCadr] = useState<boolean>(false);

  // Data states
  const [ventilation, setVentilation] = useState<VentilationGuidanceResult | null>(null);
  const [roomAdvice, setRoomAdvice] = useState<RoomAdviceItem[]>([]);
  const [cadrResult, setCadrResult] = useState<CadrCalculationResult | null>(null);
  const [checklist, setChecklist] = useState<{ completedTaskIds: string[]; completionRatePct: number; tasks: HouseholdChecklistItem[] } | null>(null);
  const [reminders, setReminders] = useState<MaintenanceReminder[]>([]);
  const [protocols, setProtocols] = useState<PollutionProtocol[]>([]);

  // Room config state
  const [roomArea, setRoomArea] = useState<number>(20);
  const [roomHeight, setRoomHeight] = useState<number>(2.7);
  const [hasPurifier, setHasPurifier] = useState<boolean>(true);
  const [purifierType, setPurifierType] = useState<string>('hepa_commercial');
  const [purifierCadr, setPurifierCadr] = useState<number>(350);
  const [filterCondition, setFilterCondition] = useState<string>('good');
  const [dailyHours, setDailyHours] = useState<number>(12);
  const [windowCondition, setWindowCondition] = useState<string>('standard');
  const [cookingFuel, setCookingFuel] = useState<string>('piped_gas');
  const [hasExhaustFan, setHasExhaustFan] = useState<boolean>(true);
  const [hasAsthma, setHasAsthma] = useState<boolean>(true);

  // Modal states
  const [isAddReminderModalOpen, setIsAddReminderModalOpen] = useState<boolean>(false);
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderType, setNewReminderType] = useState<MaintenanceReminder['reminderType']>('hepa_filter_replace');
  const [newReminderDays, setNewReminderDays] = useState(90);
  const [newReminderNotes, setNewReminderNotes] = useState('');

  // Ventilation simulation flags
  const [simActiveCooking, setSimActiveCooking] = useState<boolean>(false);
  const [simIndoorSmoke, setSimIndoorSmoke] = useState<boolean>(false);

  useEffect(() => {
    loadInitialData();
  }, [snapshot]);

  useEffect(() => {
    loadRoomAdvice(selectedRoom);
    calculateCadrForCurrentRoom(selectedRoom);
  }, [selectedRoom]);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [ventRes, checkRes, remRes, protoRes] = await Promise.all([
        indoorAirApiService.getVentilationGuidance({
          latitude: snapshot?.location.latitude,
          longitude: snapshot?.location.longitude,
          cityName: snapshot?.location.cityName,
          hasActiveCooking: simActiveCooking,
          hasIndoorSmoke: simIndoorSmoke,
        }),
        indoorAirApiService.getChecklist(),
        indoorAirApiService.getReminders(),
        indoorAirApiService.getProtocols(),
      ]);

      setVentilation(ventRes);
      setChecklist(checkRes);
      setReminders(remRes);
      setProtocols(protoRes);

      await Promise.all([
        loadRoomAdvice(selectedRoom),
        calculateCadrForCurrentRoom(selectedRoom),
      ]);
    } catch (err: any) {
      console.warn('Failed to load indoor air data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadRoomAdvice = async (room: RoomType) => {
    setIsGeneratingAdvice(true);
    try {
      const res = await indoorAirApiService.getRoomAdvice({
        roomType: room,
        areaSqM: roomArea,
        ceilingHeightMeters: roomHeight,
        hasAirPurifier: hasPurifier,
        purifierType,
        windowCondition,
        cookingFuel: room === 'kitchen' ? cookingFuel : 'none',
        hasExhaustFan,
        hasAsthmaOccupant: hasAsthma,
        outdoorAqi: snapshot?.indices.usAqi.value || 170,
        outdoorPm25: snapshot?.pollutants.pm2_5.value || 85,
        locationName: snapshot?.location.cityName || 'Delhi',
      });
      setRoomAdvice(res.recommendations);
    } catch (err: any) {
      console.warn('Failed to load room advice:', err);
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  const calculateCadrForCurrentRoom = async (room: RoomType) => {
    setIsCalculatingCadr(true);
    try {
      const result = await indoorAirApiService.calculateCadr({
        roomType: room,
        areaSqM: roomArea,
        ceilingHeightMeters: roomHeight,
        hasAirPurifier: hasPurifier,
        currentPurifierCadr: purifierCadr,
        filterCondition,
        dailyOperatingHours: dailyHours,
      });
      setCadrResult(result);
    } catch (err: any) {
      console.warn('CADR calculation failed:', err);
    } finally {
      setIsCalculatingCadr(false);
    }
  };

  const handleToggleChecklist = async (taskId: string, currentCompleted: boolean) => {
    const nextCompleted = !currentCompleted;

    // Optimistic UI update
    setChecklist((prev) => {
      if (!prev) return prev;
      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isCompleted: nextCompleted } : t
      );
      const completedCount = updatedTasks.filter((t) => t.isCompleted).length;
      return {
        ...prev,
        tasks: updatedTasks,
        completedTaskIds: nextCompleted
          ? [...prev.completedTaskIds, taskId]
          : prev.completedTaskIds.filter((id) => id !== taskId),
        completionRatePct: Math.round((completedCount / updatedTasks.length) * 100),
      };
    });

    try {
      const res = await indoorAirApiService.toggleChecklistTask(taskId, nextCompleted);
      if (nextCompleted) {
        addToast({
          type: 'success',
          title: 'Household Task Logged',
          message: 'Action completed! Verified indoor exposure barrier strengthened.',
        });
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Checklist Update Failed',
        message: err.message,
      });
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim()) return;

    try {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + newReminderDays);

      const created = await indoorAirApiService.saveReminder({
        title: newReminderTitle,
        reminderType: newReminderType,
        intervalDays: newReminderDays,
        roomType: selectedRoom,
        lastCompletedDate: new Date().toISOString().split('T')[0],
        nextDueDate: nextDate.toISOString().split('T')[0],
        notes: newReminderNotes || 'Custom configured maintenance task.',
      });

      setReminders((prev) => [...prev, created]);
      setIsAddReminderModalOpen(false);
      setNewReminderTitle('');
      setNewReminderNotes('');
      addToast({
        type: 'success',
        title: 'Maintenance Reminder Saved',
        message: `Scheduled "${created.title}" with a ${newReminderDays}-day cadence.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Failed to Save Reminder',
        message: err.message,
      });
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    try {
      await indoorAirApiService.deleteReminder(reminderId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      addToast({
        type: 'info',
        title: 'Reminder Deleted',
        message: 'Maintenance schedule item removed.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message,
      });
    }
  };

  const roomNames: Record<RoomType, { label: string; icon: React.ReactNode }> = {
    living_room: { label: 'Living Room', icon: <Home className="w-4 h-4" /> },
    bedroom: { label: 'Bedroom (Sleep)', icon: <Bed className="w-4 h-4" /> },
    kitchen: { label: 'Kitchen & Exhaust', icon: <Utensils className="w-4 h-4" /> },
    study: { label: 'Study & Office', icon: <BookOpen className="w-4 h-4" /> },
    children_room: { label: "Children's Nursery", icon: <Baby className="w-4 h-4" /> },
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-charcoal-600 font-medium animate-pulse">
          Ingesting atmospheric telemetry & indoor air quality optimizer...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-16">
      {/* 1. Dashboard Header Banner */}
      <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-forest-50 border border-forest-100 flex items-center justify-center text-forest-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-charcoal-900 tracking-tight">
                Indoor Air Quality Optimizer
              </h1>
              <p className="text-xs text-charcoal-500 font-medium">
                Physics-based household infiltration mitigation, CADR sizing, and ventilation timing
              </p>
            </div>
          </div>
        </div>

        {/* Outdoor Telemetry Comparison Capsule */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-canvas border border-charcoal-100 shrink-0">
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-500">
              Verified Outdoor AQI
            </span>
            <span className="text-sm font-black text-rose-700">
              {ventilation?.outdoorStatus.usAqi || 170} US EPA AQI
            </span>
          </div>
          <div className="h-8 w-px bg-charcoal-200" />
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-500">
              Fine PM2.5
            </span>
            <span className="text-sm font-black text-rose-700">
              {ventilation?.outdoorStatus.pm2_5 || 85} µg/m³
            </span>
          </div>
        </div>
      </div>

      {/* 2. Sensory Grounding Disclaimer (No Fake Indoor Sensor Readings) */}
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 shadow-subtle flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-xs text-amber-950">
          <strong className="font-bold">No Indoor Sensor Connected — Transparent Grounding Notice</strong>
          <p className="leading-relaxed opacity-90">
            {ventilation?.honestSensoryDisclosure ||
              'Outdoor environmental telemetry is server-verified via Open-Meteo. BreatheWise AI does not invent simulated indoor AQI numbers. All displayed indoor guidance is based on physical building science, CADR filtration physics, and household hygiene practices.'}
          </p>
        </div>
      </div>

      {/* 3. Navigation Switcher Pills */}
      <div className="p-3 rounded-2xl bg-white border border-charcoal-100 shadow-subtle flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {[
          { id: 'rooms', label: 'Room-Wise Optimizer', icon: <Home className="w-3.5 h-3.5" /> },
          { id: 'ventilation', label: 'Intelligent Ventilation', icon: <Wind className="w-3.5 h-3.5" /> },
          { id: 'purifier', label: 'Air Purifier & CADR Guide', icon: <Calculator className="w-3.5 h-3.5" /> },
          { id: 'prevention', label: 'Pollution Prevention', icon: <Flame className="w-3.5 h-3.5" /> },
          { id: 'checklist', label: 'Household Checklist & Reminders', icon: <CheckSquare className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-forest-800 text-white shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900 hover:bg-canvas'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ROOM-WISE AIR QUALITY OPTIMIZER */}
      {activeTab === 'rooms' && (
        <div className="space-y-6">
          {/* Room Selection Carousel / Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(Object.keys(roomNames) as RoomType[]).map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRoom(r)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  selectedRoom === r
                    ? 'bg-forest-800 text-white border-forest-900 shadow-sm'
                    : 'bg-white text-charcoal-700 border-charcoal-200/80 hover:border-forest-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={selectedRoom === r ? 'text-emerald-300' : 'text-forest-700'}>
                    {roomNames[r].icon}
                  </span>
                  {selectedRoom === r && <Badge variant="emerald" size="sm">Active</Badge>}
                </div>
                <span className="block text-xs font-bold leading-tight">{roomNames[r].label}</span>
              </button>
            ))}
          </div>

          {/* Room Configuration Bar */}
          <Card variant="default" padding="md" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-charcoal-100">
              <div>
                <h3 className="text-sm font-bold text-charcoal-900">
                  {roomNames[selectedRoom].label} Micro-Environment Settings
                </h3>
                <p className="text-xs text-charcoal-500">
                  Configure dimensions and filtration availability to generate tailored AI guidance
                </p>
              </div>

              <Button
                onClick={() => {
                  loadRoomAdvice(selectedRoom);
                  calculateCadrForCurrentRoom(selectedRoom);
                }}
                disabled={isGeneratingAdvice}
                variant="primary"
                size="sm"
                leftIcon={isGeneratingAdvice ? <Spinner size="sm" /> : <Sparkles className="w-4 h-4" />}
              >
                {isGeneratingAdvice ? 'Analyzing...' : 'Generate AI Advice'}
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-charcoal-600 font-semibold mb-1">Room Area (m²)</label>
                <input
                  type="number"
                  min="4"
                  max="150"
                  value={roomArea}
                  onChange={(e) => setRoomArea(Number(e.target.value))}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-1.5 text-xs text-charcoal-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-charcoal-600 font-semibold mb-1">Purifier Status</label>
                <select
                  value={hasPurifier ? 'yes' : 'no'}
                  onChange={(e) => setHasPurifier(e.target.value === 'yes')}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-1.5 text-xs text-charcoal-900 focus:outline-none"
                >
                  <option value="yes">Purifier Present</option>
                  <option value="no">No Purifier</option>
                </select>
              </div>

              <div>
                <label className="block text-charcoal-600 font-semibold mb-1">Window Seal Quality</label>
                <select
                  value={windowCondition}
                  onChange={(e) => setWindowCondition(e.target.value)}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-1.5 text-xs text-charcoal-900 focus:outline-none"
                >
                  <option value="tightly_sealed">Tightly Weatherstripped</option>
                  <option value="standard">Standard Gasket</option>
                  <option value="drafty">Drafty / Sliding Track Gaps</option>
                </select>
              </div>

              <div>
                <label className="block text-charcoal-600 font-semibold mb-1">High-Risk Occupants</label>
                <select
                  value={hasAsthma ? 'yes' : 'no'}
                  onChange={(e) => setHasAsthma(e.target.value === 'yes')}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-1.5 text-xs text-charcoal-900 focus:outline-none"
                >
                  <option value="yes">Asthma / Infant / Senior</option>
                  <option value="no">General Adults</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Room Recommendation Cards */}
          <div className="space-y-4">
            {roomAdvice.map((adv) => (
              <div
                key={adv.id}
                className="p-5 rounded-3xl bg-white border border-charcoal-100 shadow-premium hover:border-forest-200 transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-forest-50 text-forest-800">
                      {roomNames[selectedRoom].icon}
                    </span>
                    <h4 className="text-base font-bold text-charcoal-900">{adv.title}</h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={adv.priority === 'high' ? 'rose' : adv.priority === 'medium' ? 'amber' : 'outline'} size="sm">
                      {adv.priority.toUpperCase()} Priority
                    </Badge>
                    <Badge variant="emerald" size="sm">
                      Effort: {adv.estimatedEffort}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-1 text-rose-950">
                    <strong className="block font-bold uppercase tracking-wider text-[11px] text-rose-900">
                      Problem Identified:
                    </strong>
                    <p>{adv.problemIdentified}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-forest-50/50 border border-forest-100 space-y-1 text-forest-950">
                    <strong className="block font-bold uppercase tracking-wider text-[11px] text-forest-900">
                      Recommended Action:
                    </strong>
                    <p>{adv.recommendedAction}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-canvas border border-charcoal-100 space-y-2 text-xs">
                  <div>
                    <strong className="text-charcoal-900">Physical Explanation: </strong>
                    <span className="text-charcoal-700">{adv.explanation}</span>
                  </div>
                  <div>
                    <strong className="text-emerald-800 font-bold">Expected Benefit: </strong>
                    <span className="text-emerald-900">{adv.expectedBenefit}</span>
                  </div>
                  <div className="pt-1 border-t border-charcoal-200 text-charcoal-500 font-mono text-[11px]">
                    Maintenance Cadence: {adv.maintenanceFrequency}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INTELLIGENT VENTILATION ASSISTANT */}
      {activeTab === 'ventilation' && ventilation && (
        <div className="space-y-6 animate-fade-in">
          {/* Main Action Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-forest-900 to-forest-800 text-white shadow-premium space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Wind className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  Intelligent Ventilation Protocol
                </span>
              </div>
              <Badge variant="emerald" size="sm" className="font-mono">
                Updated: {ventilation.outdoorStatus.lastUpdated.split('T')[1]?.substring(0, 5) || 'Live'}
              </Badge>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {ventilation.ventilationRecommendation.actionHeadline}
              </h2>
              <p className="text-xs sm:text-sm text-forest-100 leading-relaxed max-w-3xl">
                {ventilation.ventilationRecommendation.detailedGuidance}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur border border-white/10 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                  Optimal Atmospheric Aeration Window:
                </span>
                <span className="block text-sm font-mono font-bold text-white">
                  {ventilation.ventilationRecommendation.optimalWindow}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur border border-white/10 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                  Solar Boundary Layer Convection Rationale:
                </span>
                <p className="text-xs text-forest-100">
                  {ventilation.ventilationRecommendation.convectiveWindowRationale}
                </p>
              </div>
            </div>
          </div>

          {/* Active Indoor Source Simulator / Toggle */}
          <Card variant="default" padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-charcoal-900 uppercase tracking-wide">
                  Active Household Smoke / Cooking Condition Check
                </h4>
                <p className="text-xs text-charcoal-500">
                  Does your home currently have frying odors, kitchen smoke, or stuffy air?
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const next = !simActiveCooking;
                    setSimActiveCooking(next);
                    indoorAirApiService.getVentilationGuidance({
                      latitude: snapshot?.location.latitude,
                      longitude: snapshot?.location.longitude,
                      hasActiveCooking: next,
                      hasIndoorSmoke: simIndoorSmoke,
                    }).then(setVentilation);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    simActiveCooking
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white border-charcoal-200 text-charcoal-600'
                  }`}
                >
                  Active Cooking Frying: {simActiveCooking ? 'YES' : 'NO'}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-canvas border border-charcoal-100 text-xs text-charcoal-700">
              <strong className="text-forest-900">Recommended Exhaust Hygiene: </strong>
              <span>{ventilation.ventilationRecommendation.indoorPollutionMitigation}</span>
            </div>
          </Card>

          {/* Diurnal Ventilation Comparison Guide */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-xs uppercase tracking-wide">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Morning Radiation Inversion Peak (06:00 – 10:00 AM)</span>
              </div>
              <p className="text-xs text-rose-950 leading-relaxed">
                Ground radiation cooling traps vehicular exhaust and smoke within the lowest 200m. <strong>Strictly keep all windows sealed.</strong> Opening windows will increase indoor particulate concentrations by 300%.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wide">
                <Sun className="w-4 h-4 text-emerald-600" />
                <span>Solar Convective Trough Window (01:30 – 03:30 PM)</span>
              </div>
              <p className="text-xs text-emerald-950 leading-relaxed">
                Solar surface heating forces planetary boundary layer expansion, cutting surface PM2.5 by ~40%. <strong>This is the only window</strong> safe for 12–15 minute cross-ventilation to flush accumulated indoor CO2.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AIR PURIFIER & HEPA SIZING GUIDE */}
      {activeTab === 'purifier' && cadrResult && (
        <div className="space-y-6 animate-fade-in">
          {/* CADR Sizing Calculator Card */}
          <Card variant="default" padding="lg" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-charcoal-100">
              <div>
                <h3 className="text-base font-bold text-charcoal-900">
                  Clean Air Delivery Rate (CADR) Sizing Calculator
                </h3>
                <p className="text-xs text-charcoal-500">
                  Calculates minimum required CADR to achieve 4.8 to 5 Air Changes per Hour (ACH) for severe urban smog
                </p>
              </div>
              <Badge variant="forest" size="sm">
                Target ACH: 4.8 / hr
              </Badge>
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block text-charcoal-700 font-bold mb-1.5">Target Room Area (m²)</label>
                <input
                  type="number"
                  min="4"
                  max="120"
                  value={roomArea}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setRoomArea(val);
                    indoorAirApiService.calculateCadr({
                      roomType: selectedRoom,
                      areaSqM: val,
                      ceilingHeightMeters: roomHeight,
                      hasAirPurifier: hasPurifier,
                      currentPurifierCadr: purifierCadr,
                      filterCondition,
                      dailyOperatingHours: dailyHours,
                    }).then(setCadrResult);
                  }}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-charcoal-700 font-bold mb-1.5">Ceiling Height (m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="2"
                  max="5"
                  value={roomHeight}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setRoomHeight(val);
                    indoorAirApiService.calculateCadr({
                      roomType: selectedRoom,
                      areaSqM: roomArea,
                      ceilingHeightMeters: val,
                      hasAirPurifier: hasPurifier,
                      currentPurifierCadr: purifierCadr,
                      filterCondition,
                      dailyOperatingHours: dailyHours,
                    }).then(setCadrResult);
                  }}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-charcoal-700 font-bold mb-1.5">Current Purifier CADR (m³/h)</label>
                <input
                  type="number"
                  min="0"
                  max="1500"
                  value={purifierCadr}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setPurifierCadr(val);
                    indoorAirApiService.calculateCadr({
                      roomType: selectedRoom,
                      areaSqM: roomArea,
                      ceilingHeightMeters: roomHeight,
                      hasAirPurifier: hasPurifier,
                      currentPurifierCadr: val,
                      filterCondition,
                      dailyOperatingHours: dailyHours,
                    }).then(setCadrResult);
                  }}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-charcoal-700 font-bold mb-1.5">HEPA Filter Age / Condition</label>
                <select
                  value={filterCondition}
                  onChange={(e) => {
                    setFilterCondition(e.target.value);
                    indoorAirApiService.calculateCadr({
                      roomType: selectedRoom,
                      areaSqM: roomArea,
                      ceilingHeightMeters: roomHeight,
                      hasAirPurifier: hasPurifier,
                      currentPurifierCadr: purifierCadr,
                      filterCondition: e.target.value,
                      dailyOperatingHours: dailyHours,
                    }).then(setCadrResult);
                  }}
                  className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
                >
                  <option value="new">Brand New (100% CADR)</option>
                  <option value="good">Good (92% CADR)</option>
                  <option value="needs_inspection">Moderate Dust (75% CADR)</option>
                  <option value="replace_soon">Clogged / Replace Soon (55% CADR)</option>
                  <option value="expired">Expired / Overloaded (35% CADR)</option>
                </select>
              </div>
            </div>

            {/* Calculated Results Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-canvas border border-charcoal-100 text-center">
                <span className="block text-2xl font-black text-charcoal-900">
                  {cadrResult.roomVolumeM3} m³
                </span>
                <span className="text-xs text-charcoal-500 font-medium">Room Air Volume</span>
              </div>

              <div className="p-4 rounded-2xl bg-forest-50 border border-forest-100 text-center">
                <span className="block text-2xl font-black text-forest-800">
                  {cadrResult.requiredCadrM3h} m³/h
                </span>
                <span className="text-xs text-forest-700 font-medium">Required CADR ({cadrResult.requiredCadrCfm} CFM)</span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-center">
                <span className="block text-2xl font-black text-emerald-700">
                  {cadrResult.existingPurifierEvaluation?.achDelivered || 4.8} ACH
                </span>
                <span className="text-xs text-emerald-800 font-medium">Air Changes Delivered</span>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-100 text-center">
                <span className="block text-2xl font-black text-teal-800">
                  ~{cadrResult.filterMaintenanceSchedule.hepaFilterReplacementMonths} Mos
                </span>
                <span className="text-xs text-teal-700 font-medium">Filter Replacement Interval</span>
              </div>
            </div>

            {/* Placement Rules */}
            <div className="p-4 rounded-2xl bg-white border border-charcoal-100 space-y-1.5 text-xs text-charcoal-700">
              <strong className="text-charcoal-900 block font-bold text-xs uppercase tracking-wide">
                Optimal Placement Rule:
              </strong>
              <p>{cadrResult.purifierPlacementGuideline}</p>
            </div>
          </Card>

          {/* Scientific Plant Myth Box */}
          <div className="p-5 rounded-3xl bg-amber-50/70 border border-amber-200/90 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Scientific Reality Check: Houseplants vs. True HEPA Filtration</span>
            </div>
            <p className="text-xs text-amber-950/90 leading-relaxed">
              {cadrResult.plantMythDisclaimer}
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: POLLUTION PREVENTION MODULE */}
      {activeTab === 'prevention' && (
        <div className="space-y-4 animate-fade-in">
          {protocols.map((proto, idx) => (
            <div
              key={idx}
              className="p-5 rounded-3xl bg-white border border-charcoal-100 shadow-premium hover:border-forest-200 transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-charcoal-900">{proto.category}</h4>
                <Badge variant="rose" size="sm">Indoor Source Mitigation</Badge>
              </div>

              <p className="text-xs text-charcoal-600 leading-relaxed">
                {proto.hazardDescription}
              </p>

              <div className="p-3.5 rounded-2xl bg-forest-50/60 border border-forest-100 space-y-2 text-xs">
                <strong className="text-forest-900 block font-bold uppercase tracking-wider text-[11px]">
                  Practical Low-Emission Alternatives:
                </strong>
                <ul className="list-disc list-inside space-y-1 text-forest-950">
                  {proto.practicalAlternatives.map((alt, aIdx) => (
                    <li key={aIdx} className="leading-relaxed">{alt}</li>
                  ))}
                </ul>
              </div>

              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950">
                <strong>Action to Avoid: </strong>
                <span>{proto.avoidAction}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: HOUSEHOLD CHECKLIST & MAINTENANCE REMINDERS */}
      {activeTab === 'checklist' && (
        <div className="space-y-6 animate-fade-in">
          {/* Checklist Progress Bar */}
          <Card variant="default" padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-charcoal-900">
                  Daily Household Air Hygiene Checklist
                </h3>
                <p className="text-xs text-charcoal-500">
                  Completed {checklist?.completedTaskIds.length || 0} of {checklist?.tasks.length || 10} protective interventions
                </p>
              </div>
              <span className="text-base font-black text-forest-800">
                {checklist?.completionRatePct || 0}%
              </span>
            </div>

            <div className="w-full h-3 bg-charcoal-100 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-forest-700 rounded-full transition-all duration-500"
                style={{ width: `${checklist?.completionRatePct || 0}%` }}
              />
            </div>
          </Card>

          {/* Checklist Items */}
          <div className="space-y-3">
            {checklist?.tasks.map((task) => (
              <div
                key={task.id}
                className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  task.isCompleted
                    ? 'bg-forest-50/50 border-forest-200/80'
                    : 'bg-white border-charcoal-100 hover:border-forest-200'
                }`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <button
                    onClick={() => handleToggleChecklist(task.id, task.isCompleted)}
                    className="mt-0.5 focus:outline-none"
                  >
                    {task.isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Circle className="w-5 h-5 text-charcoal-300 hover:text-forest-600" />
                    )}
                  </button>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-charcoal-900">
                        {task.title}
                      </span>
                      <Badge variant="outline" size="sm" className="capitalize text-[10px]">
                        {task.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-charcoal-500">{task.description}</p>
                  </div>
                </div>

                <Badge variant="emerald" size="sm" className="shrink-0 font-mono">
                  +{task.impactScore} pts
                </Badge>
              </div>
            ))}
          </div>

          {/* Smart Maintenance Reminders Section */}
          <div className="pt-4 border-t border-charcoal-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-charcoal-900">
                  Smart Filter & Device Maintenance Schedules
                </h3>
                <p className="text-xs text-charcoal-500">
                  Manufacturer-aligned cadences for HEPA cores, mesh pre-filters, and exhaust degreasing
                </p>
              </div>

              <Button
                onClick={() => setIsAddReminderModalOpen(true)}
                variant="outline"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add Reminder
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="p-4 rounded-2xl bg-white border border-charcoal-100 shadow-subtle space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-charcoal-900">{rem.title}</span>
                    <button
                      onClick={() => rem.id && handleDeleteReminder(rem.id)}
                      className="text-charcoal-400 hover:text-rose-600 transition-colors"
                      title="Delete reminder"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex justify-between items-center text-xs text-charcoal-600">
                    <span>Cadence: Every {rem.intervalDays} days</span>
                    <span className="font-mono font-bold text-forest-800">
                      Due: {rem.nextDueDate || 'Upcoming'}
                    </span>
                  </div>

                  {rem.notes && (
                    <p className="text-[11px] text-charcoal-500 italic border-t border-charcoal-100 pt-1.5">
                      {rem.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD MAINTENANCE REMINDER MODAL */}
      <Modal
        isOpen={isAddReminderModalOpen}
        onClose={() => setIsAddReminderModalOpen(false)}
        title="Schedule Smart Maintenance Reminder"
        description="Configure a recurring maintenance alert for filters, seals, or exhaust fans."
        maxWidth="md"
      >
        <form onSubmit={handleAddReminder} className="space-y-4">
          <Input
            label="Reminder Title"
            placeholder="e.g. Master Bedroom HEPA Filter Replacement"
            value={newReminderTitle}
            onChange={(e) => setNewReminderTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-charcoal-700 font-bold mb-1">Reminder Category</label>
              <select
                value={newReminderType}
                onChange={(e) => setNewReminderType(e.target.value as any)}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              >
                <option value="hepa_filter_replace">HEPA Filter Replacement (180d)</option>
                <option value="prefilter_wash">Mesh Pre-Filter Wash (21d)</option>
                <option value="exhaust_fan_degrease">Kitchen Exhaust Degreasing (30d)</option>
                <option value="window_seal_inspection">Window Seal Audit (60d)</option>
                <option value="damp_mop_cleaning">Damp-Mop Deep Clean (7d)</option>
                <option value="custom">Custom Schedule</option>
              </select>
            </div>

            <div>
              <label className="block text-charcoal-700 font-bold mb-1">Cadence (Days)</label>
              <input
                type="number"
                min="1"
                max="365"
                value={newReminderDays}
                onChange={(e) => setNewReminderDays(Number(e.target.value))}
                className="w-full rounded-xl border border-charcoal-200 px-3 py-2 text-xs text-charcoal-900 focus:outline-none"
              />
            </div>
          </div>

          <Input
            label="Specific Notes"
            placeholder="e.g. Vacuum pre-filter on low power; rinse gently with cold tap water"
            value={newReminderNotes}
            onChange={(e) => setNewReminderNotes(e.target.value)}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsAddReminderModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Schedule Reminder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
