import React, { useState, useEffect } from 'react';
import {
  Users,
  Shield,
  Plus,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  Wind,
  AlertTriangle,
  Home,
  Trash2,
  UserPlus,
  Sparkles,
  RefreshCw,
  LogOut,
  Settings,
  ChevronRight,
  ShieldAlert,
  Award,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Alert } from '../components/common/Alert';
import { useToast } from '../context/ToastContext';
import {
  familyCommunityService,
  FamilyDashboardData,
  HouseholdTask,
} from '../services/familyCommunityService';
import { EnvironmentalSnapshot } from '../types/environmental';

export interface FamilyHubPageProps {
  snapshot?: EnvironmentalSnapshot | null;
}

export const FamilyHubPage: React.FC<FamilyHubPageProps> = () => {
  const { addToast } = useToast();

  const [familyData, setFamilyData] = useState<FamilyDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Create Household Form
  const [createName, setCreateName] = useState('');
  const [createCity, setCreateCity] = useState('Delhi');
  const [createDisplayName, setCreateDisplayName] = useState('Family Organizer');
  const [isCreatingHh, setIsCreatingHh] = useState(false);

  // Join Household Form
  const [joinCode, setJoinCode] = useState('');
  const [joinDisplayName, setJoinDisplayName] = useState('Family Member');
  const [isJoiningHh, setIsJoiningHh] = useState(false);

  // Task Form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskCategory, setTaskCategory] = useState<HouseholdTask['category']>('air_filter');
  const [taskAssignedUser, setTaskAssignedUser] = useState<string>('');
  const [taskDueDate, setTaskDueDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [taskPriority, setTaskPriority] = useState<HouseholdTask['priority']>('medium');
  const [isSavingTask, setIsSavingTask] = useState(false);

  // Invitation Code Copy State
  const [inviteCodeGenerated, setInviteCodeGenerated] = useState<string | null>(null);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);

  // AI Suggestions
  const [aiSuggestions, setAiSuggestions] = useState<any | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  // Load Dashboard Data
  const loadDashboard = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await familyCommunityService.getHouseholdDashboard();
      setFamilyData(data);
      if (data.inHousehold) {
        loadAiSuggestions(data.household?.cityName || 'Delhi');
      }
    } catch (err: any) {
      console.error('Error loading family dashboard:', err);
      setErrorMsg(err.message || 'Unable to connect to Family Ecosystem.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAiSuggestions = async (city: string) => {
    setIsLoadingAi(true);
    try {
      const suggestions = await familyCommunityService.getAiFamilySuggestions(city, true);
      setAiSuggestions(suggestions);
    } catch (err) {
      console.warn('AI suggestions error:', err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Handle Create Household
  const handleCreateHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;

    setIsCreatingHh(true);
    try {
      await familyCommunityService.createHousehold({
        name: createName.trim(),
        cityName: createCity,
        ownerDisplayName: createDisplayName.trim(),
      });
      setIsCreateModalOpen(false);
      addToast({
        type: 'success',
        title: 'Household Established!',
        message: `Welcome to the ${createName} clean air hub.`,
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to create household.');
    } finally {
      setIsCreatingHh(false);
    }
  };

  // Handle Join Household
  const handleJoinHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setIsJoiningHh(true);
    try {
      await familyCommunityService.joinHousehold({
        code: joinCode.trim().toUpperCase(),
        displayName: joinDisplayName.trim(),
      });
      setIsJoinModalOpen(false);
      addToast({
        type: 'success',
        title: 'Joined Household Successfully!',
        message: 'You are now connected to your family clean air hub.',
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to join household.');
    } finally {
      setIsJoiningHh(false);
    }
  };

  // Handle Generate Invitation
  const handleGenerateInvite = async () => {
    if (!familyData?.household) return;
    try {
      const inv = await familyCommunityService.createInvitation(familyData.household.id);
      setInviteCodeGenerated(inv.code);
      setIsInviteModalOpen(true);
    } catch (err: any) {
      alert(err.message || 'Failed to generate invitation.');
    }
  };

  // Handle Copy Code
  const handleCopyCode = () => {
    if (!inviteCodeGenerated) return;
    navigator.clipboard.writeText(inviteCodeGenerated);
    setHasCopiedCode(true);
    addToast({
      type: 'success',
      title: 'Code Copied!',
      message: 'Share this code with your family members to let them join.',
    });
    setTimeout(() => setHasCopiedCode(false), 2500);
  };

  // Handle Create Task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyData?.household || !taskTitle.trim()) return;

    setIsSavingTask(true);
    try {
      const assignedMember = familyData.members?.find((m) => m.userId === taskAssignedUser);
      await familyCommunityService.createTask(familyData.household.id, {
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        category: taskCategory,
        assignedToUserId: taskAssignedUser || undefined,
        assignedToName: assignedMember?.displayName || undefined,
        dueDate: taskDueDate,
        priority: taskPriority,
      });

      setIsTaskModalOpen(false);
      setTaskTitle('');
      setTaskDesc('');
      addToast({
        type: 'success',
        title: 'Clean-Air Task Added',
        message: 'Task successfully scheduled for your family checklist.',
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to create task.');
    } finally {
      setIsSavingTask(false);
    }
  };

  // Handle Toggle Task
  const handleToggleTask = async (taskId: string) => {
    if (!familyData?.household) return;
    try {
      await familyCommunityService.toggleTask(familyData.household.id, taskId);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle task.');
    }
  };

  // Handle Delete Task
  const handleDeleteTask = async (taskId: string) => {
    if (!familyData?.household) return;
    if (!window.confirm('Delete this task?')) return;
    try {
      await familyCommunityService.deleteTask(familyData.household.id, taskId);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to delete task.');
    }
  };

  // Handle Role Change
  const handleRoleChange = async (targetUserId: string, newRole: 'admin' | 'member') => {
    if (!familyData?.household) return;
    try {
      await familyCommunityService.updateMemberRole(familyData.household.id, targetUserId, newRole);
      addToast({
        type: 'success',
        title: 'Member Role Updated',
        message: `Member is now an ${newRole}.`,
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to update role.');
    }
  };

  // Handle Remove Member or Leave
  const handleRemoveMember = async (targetUserId: string, isSelf: boolean = false) => {
    if (!familyData?.household) return;
    const confirmPrompt = isSelf
      ? 'Are you sure you want to leave this household?'
      : 'Remove this member from your household?';

    if (!window.confirm(confirmPrompt)) return;

    try {
      await familyCommunityService.removeMember(familyData.household.id, targetUserId);
      addToast({
        type: 'info',
        title: isSelf ? 'Left Household' : 'Member Removed',
        message: isSelf ? 'You have left the household.' : 'Member removed successfully.',
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to remove member.');
    }
  };

  // Handle Delete Household
  const handleDeleteHousehold = async () => {
    if (!familyData?.household) return;
    if (!window.confirm('CAUTION: Are you sure you want to permanently delete this family household? All shared tasks and invitations will be revoked.')) {
      return;
    }

    try {
      await familyCommunityService.deleteHousehold(familyData.household.id);
      addToast({
        type: 'info',
        title: 'Household Disbanded',
        message: 'Household deleted successfully.',
      });
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Failed to delete household.');
    }
  };

  const isOwner = familyData?.membership?.role === 'owner';
  const isAdminOrOwner = isOwner || familyData?.membership?.role === 'admin';

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* 1. STATE: User is NOT in a Household */}
      {!isLoading && !familyData?.inHousehold && (
        <div className="space-y-8">
          {/* Hero Welcome */}
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-forest-900 via-forest-950 to-charcoal-950 text-white relative overflow-hidden shadow-2xl">
            <div className="relative z-10 max-w-2xl space-y-4">
              <Badge variant="emerald" size="md">
                BreatheWise Family Hub
              </Badge>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Protect Your Family from Urban Smog Together
              </h1>
              <p className="text-sm text-forest-100/90 leading-relaxed">
                Connect your household to synchronize daily clean-air routines, assign air purifier filter maintenance, follow coordinated school commute timing, and isolate sleeping quarters from night-time thermal inversions.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create a Family Household</span>
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsJoinModalOpen(true)}
                  className="bg-white/10 hover:bg-white/20 text-white border-white/20 flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Join with Invite Code</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Value Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card variant="default" padding="lg" className="bg-white border-charcoal-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-forest-50 flex items-center justify-center text-forest-700">
                <Wind className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="text-base font-bold text-charcoal-900">Synchronized Clean-Air Routine</h2>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Receive coordinated reminders for when to seal drafty perimeter windows before evening thermal smog traps surface smoke.
              </p>
            </Card>

            <Card variant="default" padding="lg" className="bg-white border-charcoal-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="text-base font-bold text-charcoal-900">Shared Purifier Checklist</h2>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Assign and track HEPA pre-filter vacuuming, kitchen exhaust degreasing, and bedroom air haven maintenance among family members.
              </p>
            </Card>

            <Card variant="default" padding="lg" className="bg-white border-charcoal-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
                <Shield className="w-5 h-5 text-amber-600" />
              </div>
              <h2 className="text-base font-bold text-charcoal-900">School & Commute Coordination</h2>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Coordinate shared carpooling or rapid transit travel to avoid exposing children to idling diesel soot lines at school gates.
              </p>
            </Card>
          </div>
        </div>
      )}

      {/* 2. STATE: User IS in a Household */}
      {!isLoading && familyData?.inHousehold && familyData.household && (
        <div className="space-y-8">
          {/* Household Header Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-forest-50 border border-forest-200 flex items-center justify-center text-forest-800">
                <Home className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold text-charcoal-900">
                    {familyData.household.name}
                  </h1>
                  <Badge variant="forest" size="sm">
                    {familyData.membership?.role.toUpperCase()}
                  </Badge>
                  <span className="text-xs text-charcoal-400 font-mono">
                    {familyData.household.cityName}
                  </span>
                </div>
                <p className="text-xs text-charcoal-500 mt-0.5">
                  Connected family ecosystem • {familyData.members?.length || 1} family members participating
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAdminOrOwner && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateInvite}
                  className="flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <span>Invite Family Member</span>
                </Button>
              )}

              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsTaskModalOpen(true)}
                className="flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Assign Task</span>
              </Button>

              {!isOwner && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRemoveMember(familyData.membership!.userId, true)}
                  className="text-charcoal-600 hover:text-red-600"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  <span>Leave</span>
                </Button>
              )}

              {isOwner && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDeleteHousehold}
                  className="text-charcoal-500 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  <span>Disband</span>
                </Button>
              )}
            </div>
          </div>

          {/* Household Air Quality Context Banner */}
          {familyData.aqiOverview && (
            <div className="p-6 rounded-3xl bg-gradient-to-r from-forest-50/80 via-emerald-50/70 to-white border border-forest-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Wind className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-forest-800">
                    Live Household Atmospheric Context ({familyData.aqiOverview.cityName})
                  </span>
                  <Badge
                    variant={
                      (familyData.aqiOverview.usAqi || 0) > 150
                        ? 'red'
                        : (familyData.aqiOverview.usAqi || 0) > 100
                        ? 'amber'
                        : 'emerald'
                    }
                    size="sm"
                  >
                    {familyData.aqiOverview.category} ({familyData.aqiOverview.usAqi || 'Live'} AQI)
                  </Badge>
                </div>
                <p className="text-xs text-charcoal-700 leading-relaxed max-w-2xl font-medium">
                  {familyData.aqiOverview.outdoorSafetyGuidance}
                </p>
              </div>

              <div className="flex-shrink-0 flex items-center gap-4 bg-white/80 p-3.5 rounded-2xl border border-forest-200">
                <div>
                  <div className="text-[11px] font-bold text-charcoal-500 uppercase tracking-wider">
                    Ventilation Status
                  </div>
                  <div className="text-sm font-bold text-forest-950 capitalize">
                    {familyData.aqiOverview.ventilationStatus.replace(/_/g, ' ')}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-forest-100 flex items-center justify-center text-forest-700 font-mono text-xs font-bold">
                  {familyData.aqiOverview.pm2_5 || '25'}µg
                </div>
              </div>
            </div>
          )}

          {/* 3. Main Dashboard Layout: Tasks & Members Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Shared Family Clean-Air Tasks */}
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-lg font-bold text-charcoal-900">Family Clean-Air Checklist</h2>
                    </div>
                    <p className="text-xs text-charcoal-500">
                      Coordinated tasks to protect household indoor air and eliminate toxic emissions
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-forest-800">
                    <span>
                      {familyData.taskSummary?.completed || 0}/{familyData.taskSummary?.total || 0} Done
                    </span>
                    <span className="text-charcoal-400">•</span>
                    <span className="text-emerald-700">
                      {familyData.taskSummary?.completionRatePct || 0}% Completed
                    </span>
                  </div>
                </div>

                {/* Task List */}
                {(familyData.tasks || []).length === 0 ? (
                  <div className="text-center py-12 p-6 rounded-2xl bg-canvas border border-dashed border-charcoal-200">
                    <CheckCircle2 className="w-8 h-8 text-forest-400 mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-charcoal-700">All household tasks completed!</h3>
                    <p className="text-xs text-charcoal-500 mt-1">
                      Schedule a filter check or window seal audit to maintain healthy indoor air.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsTaskModalOpen(true)}
                      className="mt-4"
                    >
                      Assign New Task
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {familyData.tasks?.map((task) => (
                      <div
                        key={task.id}
                        className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                          task.isCompleted
                            ? 'bg-canvas/60 border-charcoal-200/80 opacity-70'
                            : 'bg-white border-charcoal-200 hover:border-forest-300 shadow-subtle'
                        }`}
                      >
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            onClick={() => handleToggleTask(task.id)}
                            className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                              task.isCompleted
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-charcoal-300 hover:border-emerald-500 bg-white'
                            }`}
                          >
                            {task.isCompleted && <Check className="w-3.5 h-3.5" />}
                          </button>

                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-bold ${
                                  task.isCompleted
                                    ? 'line-through text-charcoal-400'
                                    : 'text-charcoal-900'
                                }`}
                              >
                                {task.title}
                              </span>
                              <Badge
                                variant={
                                  task.priority === 'high'
                                    ? 'red'
                                    : task.priority === 'medium'
                                    ? 'amber'
                                    : 'forest'
                                }
                                size="sm"
                              >
                                {task.priority}
                              </Badge>
                              <Badge variant="outline" size="sm">
                                {task.category.replace(/_/g, ' ')}
                              </Badge>
                            </div>

                            {task.description && (
                              <p className="text-xs text-charcoal-600 leading-relaxed">
                                {task.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-charcoal-400 font-mono pt-1">
                              {task.assignedToName && (
                                <span>Assigned to: {task.assignedToName}</span>
                              )}
                              <span>Due: {task.dueDate}</span>
                              {task.isCompleted && task.completedBy && (
                                <span className="text-emerald-700 font-semibold">
                                  ✓ Completed by {task.completedBy}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1 text-charcoal-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Gemini AI Family Smog Advisor */}
              {aiSuggestions && (
                <div className="p-6 rounded-3xl bg-forest-50/70 border border-forest-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-600" />
                      <h3 className="text-sm font-bold text-forest-950">
                        BreatheWise AI Family Smog Guidance
                      </h3>
                    </div>
                    <Badge variant="forest" size="sm">
                      {aiSuggestions.modelUsed}
                    </Badge>
                  </div>

                  <h4 className="text-xs font-bold text-forest-900">
                    {aiSuggestions.headline}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {aiSuggestions.actionableSuggestions?.map((sug: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-white border border-forest-100 space-y-1.5 shadow-subtle">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700">
                          {sug.category}
                        </span>
                        <div className="text-xs font-bold text-charcoal-900">{sug.title}</div>
                        <p className="text-[11px] text-charcoal-600 leading-relaxed">
                          {sug.actionText}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-forest-700 font-medium">
                    {aiSuggestions.safetyVerification}
                  </div>
                </div>
              )}
            </div>

            {/* Right Col: Family Members & Household Settings */}
            <div className="space-y-6">
              {/* Members Card */}
              <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-lg font-bold text-charcoal-900">Household Members</h2>
                  </div>
                  <Badge variant="emerald" size="sm">
                    {familyData.members?.length || 0} Connected
                  </Badge>
                </div>

                <div className="space-y-3">
                  {familyData.members?.map((member) => (
                    <div
                      key={member.id}
                      className="p-3.5 rounded-2xl bg-canvas border border-charcoal-100 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-charcoal-900 flex items-center gap-1.5">
                          <span>{member.displayName}</span>
                          {member.userId === familyData.membership?.userId && (
                            <span className="text-[10px] font-mono text-emerald-700 font-normal">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-charcoal-400 font-mono mt-0.5">
                          Joined {new Date(member.joinedAt).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            member.role === 'owner'
                              ? 'emerald'
                              : member.role === 'admin'
                              ? 'forest'
                              : 'outline'
                          }
                          size="sm"
                        >
                          {member.role}
                        </Badge>

                        {/* Owner can toggle admin role */}
                        {isOwner && member.role !== 'owner' && (
                          <button
                            onClick={() =>
                              handleRoleChange(
                                member.userId,
                                member.role === 'admin' ? 'member' : 'admin'
                              )
                            }
                            className="text-[11px] font-bold text-forest-700 hover:underline"
                          >
                            {member.role === 'admin' ? 'Demote' : 'Make Admin'}
                          </button>
                        )}

                        {/* Remove button */}
                        {isAdminOrOwner && member.role !== 'owner' && member.userId !== familyData.membership?.userId && (
                          <button
                            onClick={() => handleRemoveMember(member.userId, false)}
                            className="p-1 text-charcoal-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {isAdminOrOwner && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateInvite}
                    className="w-full flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-600" />
                    <span>Invite Family Member</span>
                  </Button>
                )}
              </div>

              {/* Shared Clean-Air Habit Tips Card */}
              <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium space-y-4">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <h3 className="text-sm font-bold text-charcoal-900">
                    Household Best Practices
                  </h3>
                </div>

                <ul className="space-y-2 text-xs text-charcoal-600">
                  {familyData.sharedRoutineTips?.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Create Household */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Establish a Clean-Air Family Household"
        description="Create a centralized clean-air hub for your family members and shared residence."
        maxWidth="md"
      >
        <form onSubmit={handleCreateHousehold} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Household Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Sharma Family Clean Air Hub"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Primary City
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Delhi"
              value={createCity}
              onChange={(e) => setCreateCity(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Your Display Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Rahul Sharma"
              value={createDisplayName}
              onChange={(e) => setCreateDisplayName(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isCreatingHh}
            >
              Create Household
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Join Household with Code */}
      <Modal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        title="Join an Existing Household"
        description="Enter the 6-character code provided by your household organizer."
        maxWidth="md"
      >
        <form onSubmit={handleJoinHousehold} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Invitation Code
            </label>
            <input
              type="text"
              required
              placeholder="e.g., BW-9J2KLA"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono uppercase font-bold text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Your Display Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Priya"
              value={joinDisplayName}
              onChange={(e) => setJoinDisplayName(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsJoinModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isJoiningHh}
            >
              Join Household
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Assign Household Clean-Air Task */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="Schedule a Household Clean-Air Task"
        description="Assign a maintenance task or routine precaution to a family member."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Wash Bedroom Purifier Mesh Pre-Filter"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-charcoal-700 mb-1">
                Category
              </label>
              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value as HouseholdTask['category'])}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="air_filter">Air Filter Maintenance</option>
                <option value="ventilation">Ventilation & Window Sealing</option>
                <option value="commute">Clean Commute & Anti-Idling</option>
                <option value="outdoor_safety">Outdoor Caution & Masks</option>
                <option value="energy">Energy Conservation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 mb-1">
                Priority
              </label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as HouseholdTask['priority'])}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="high">High (Winter Smog Episode)</option>
                <option value="medium">Medium</option>
                <option value="low">Low (Routine)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-charcoal-700 mb-1">
                Assign to Family Member
              </label>
              <select
                value={taskAssignedUser}
                onChange={(e) => setTaskAssignedUser(e.target.value)}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Any Family Member</option>
                {familyData?.members?.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.displayName} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-charcoal-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                required
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-mono text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Instructions or Context (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g., Vacuum off pet hair and air-dry thoroughly before reinstalling."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsTaskModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSavingTask}
            >
              Save Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: Share Invitation Code */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite Family Member"
        description="Share this secure invitation code. Valid for 7 days."
        maxWidth="md"
      >
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-canvas border border-charcoal-200 text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              Household Invitation Code
            </span>
            <div className="text-3xl font-extrabold font-mono text-forest-950 tracking-wider">
              {inviteCodeGenerated}
            </div>
            <p className="text-xs text-charcoal-500">
              Your family member can enter this code in the "Join with Invite Code" dialog.
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsInviteModalOpen(false)}
            >
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5"
            >
              {hasCopiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{hasCopiedCode ? 'Copied!' : 'Copy Code'}</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
