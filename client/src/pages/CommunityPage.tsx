import React, { useState, useEffect } from 'react';
import {
  Users,
  Compass,
  Award,
  AlertTriangle,
  MessageSquare,
  ThumbsUp,
  Flag,
  Trash2,
  Plus,
  Flame,
  CheckCircle2,
  Sparkles,
  TrendingDown,
  Info,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  Send,
  Eye,
  EyeOff,
  Filter,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Alert } from '../components/common/Alert';
import { useToast } from '../context/ToastContext';
import {
  familyCommunityService,
  CommunityDashboardData,
  CommunityChallenge,
  CommunityPost,
  LeaderboardEntry,
} from '../services/familyCommunityService';

export const CommunityPage: React.FC = () => {
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<'challenges' | 'feed' | 'leaderboard'>('challenges');
  const [dashboard, setDashboard] = useState<CommunityDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Challenges state
  const [selectedChallenge, setSelectedChallenge] = useState<CommunityChallenge | null>(null);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [challengeDisplayName, setChallengeDisplayName] = useState('Clean Air Neighbor');
  const [isJoiningChallenge, setIsJoiningChallenge] = useState(false);

  // Community Posts state
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState<CommunityPost['category']>('tip');
  const [postAuthorName, setPostAuthorName] = useState('Neighborhood Resident');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  // Report Post state
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<'misleading_aqi' | 'harassment' | 'spam' | 'unsafe_advice' | 'other'>('misleading_aqi');
  const [reportDetails, setReportDetails] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Leaderboard opt-in state
  const [isLeaderboardModalOpen, setIsLeaderboardModalOpen] = useState(false);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(true);
  const [leaderboardPseudonym, setLeaderboardPseudonym] = useState('CleanAir_Neighbor');
  const [isSavingLeaderboard, setIsSavingLeaderboard] = useState(false);
  const [leaderboardList, setLeaderboardList] = useState<LeaderboardEntry[]>([]);

  // Load Community Dashboard
  const loadCommunityData = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await familyCommunityService.getCommunityDashboard();
      setDashboard(data);
      const lb = await familyCommunityService.getLeaderboard(25);
      setLeaderboardList(lb);
      if (data.userLeaderboardStatus) {
        setLeaderboardOptIn(data.userLeaderboardStatus.isOptedIn);
        setLeaderboardPseudonym(data.userLeaderboardStatus.displayName);
      }
    } catch (err: any) {
      console.error('Error loading community data:', err);
      setErrorMsg(err.message || 'Unable to connect to Community Platform.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCommunityData();
  }, []);

  // Handle Join Challenge
  const handleConfirmJoinChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChallenge) return;

    setIsJoiningChallenge(true);
    try {
      await familyCommunityService.joinChallenge(selectedChallenge.id, challengeDisplayName.trim());
      setIsJoinModalOpen(false);
      addToast({
        type: 'success',
        title: 'Joined Community Challenge!',
        message: `You are now enrolled in ${selectedChallenge.title}.`,
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to join challenge.');
    } finally {
      setIsJoiningChallenge(false);
    }
  };

  // Handle Leave Challenge
  const handleLeaveChallenge = async (challengeId: string) => {
    if (!window.confirm('Leave this community challenge?')) return;
    try {
      await familyCommunityService.leaveChallenge(challengeId);
      addToast({
        type: 'info',
        title: 'Left Challenge',
        message: 'You have unenrolled from this challenge.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to leave challenge.');
    }
  };

  // Handle Log Challenge Activity Progress
  const handleLogActivity = async (challengeId: string) => {
    try {
      await familyCommunityService.logChallengeProgress(challengeId, 34);
      addToast({
        type: 'success',
        title: 'Activity Progress Logged!',
        message: 'Your verified sustainable action has contributed to the community goal.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to log progress.');
    }
  };

  // Handle Create Post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;

    setIsSubmittingPost(true);
    try {
      await familyCommunityService.createPost({
        title: postTitle.trim(),
        content: postContent.trim(),
        category: postCategory,
        authorName: postAuthorName.trim(),
      });
      setIsCreatePostModalOpen(false);
      setPostTitle('');
      setPostContent('');
      addToast({
        type: 'success',
        title: 'Community Post Published',
        message: 'Your clean-air insight has been shared with neighborhood families.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to create post.');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  // Handle Like Post
  const handleLikePost = async (postId: string) => {
    try {
      await familyCommunityService.toggleLikePost(postId);
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to like post.');
    }
  };

  // Handle Report Post
  const handleReportPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPostId) return;

    setIsSubmittingReport(true);
    try {
      await familyCommunityService.reportPost(reportingPostId, {
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setReportingPostId(null);
      setReportDetails('');
      addToast({
        type: 'info',
        title: 'Report Submitted',
        message: 'Thank you for keeping our community feed truthful and safe.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to submit report.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Handle Delete Post
  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Delete this community post?')) return;
    try {
      await familyCommunityService.deletePost(postId);
      addToast({
        type: 'info',
        title: 'Post Deleted',
        message: 'Your post was removed.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete post.');
    }
  };

  // Handle Leaderboard Opt-In Update
  const handleSaveLeaderboardSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingLeaderboard(true);
    try {
      await familyCommunityService.updateLeaderboardOptIn(
        leaderboardOptIn,
        leaderboardPseudonym.trim()
      );
      setIsLeaderboardModalOpen(false);
      addToast({
        type: 'success',
        title: 'Leaderboard Settings Updated',
        message: leaderboardOptIn ? 'You are visible on the clean-air leaderboard.' : 'You have opted out of the public leaderboard.',
      });
      await loadCommunityData();
    } catch (err: any) {
      alert(err.message || 'Failed to update leaderboard settings.');
    } finally {
      setIsSavingLeaderboard(false);
    }
  };

  const filteredPosts = (dashboard?.recentPosts || []).filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* 1. Community Header Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest-50 border border-forest-200 flex items-center justify-center text-forest-700">
              <Compass className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-charcoal-900 tracking-tight">
                Community Clean-Air Ecosystem
              </h1>
              <p className="text-xs text-charcoal-500 font-medium">
                Collective environmental action, verified challenges, and transparent neighborhood stewardship
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1 bg-canvas rounded-2xl border border-charcoal-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('challenges')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'challenges'
                ? 'bg-white text-forest-950 shadow-sm font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Clean-Air Challenges
          </button>
          <button
            onClick={() => setActiveTab('feed')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'feed'
                ? 'bg-white text-forest-950 shadow-sm font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Awareness Feed ({dashboard?.recentPosts.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'leaderboard'
                ? 'bg-white text-forest-950 shadow-sm font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Community Leaderboard
          </button>
        </div>
      </div>

      {errorMsg && (
        <Alert type="danger" title="Connection Notice">
          {errorMsg}
        </Alert>
      )}

      {/* 2. Aggregate Community Statistics Banner */}
      {dashboard?.aggregateStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card variant="default" padding="lg" className="bg-forest-50/70 border-forest-200/80 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700">
              Active Families
            </span>
            <div className="text-3xl font-extrabold font-mono text-forest-950">
              {dashboard.aggregateStats.activeFamiliesCount}
            </div>
            <p className="text-xs text-forest-700">Households coordinating clean-air routines</p>
          </Card>

          <Card variant="default" padding="lg" className="bg-emerald-50/70 border-emerald-200/80 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Community CO2e Mitigated
            </span>
            <div className="text-3xl font-extrabold font-mono text-emerald-950">
              {dashboard.aggregateStats.totalAvoidedCo2eKg}{' '}
              <span className="text-sm font-semibold">kg</span>
            </div>
            <p className="text-xs text-emerald-700">Greenhouse gases displaced through transit shifts</p>
          </Card>

          <Card variant="default" padding="lg" className="bg-white border-charcoal-200 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              Challenges Completed
            </span>
            <div className="text-3xl font-extrabold font-mono text-charcoal-900">
              {dashboard.aggregateStats.totalChallengesCompleted}
            </div>
            <p className="text-xs text-charcoal-500">Verified community habit completions</p>
          </Card>

          <Card variant="default" padding="lg" className="bg-white border-charcoal-200 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              Active Campaigns
            </span>
            <div className="text-3xl font-extrabold font-mono text-charcoal-900">
              {dashboard.aggregateStats.activeCampaignsCount}
            </div>
            <p className="text-xs text-charcoal-500">Public transit, carpool & indoor awareness</p>
          </Card>
        </div>
      )}

      {/* 3. Community Clean-Air Announcements Banner */}
      {dashboard?.announcements && dashboard.announcements.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-amber-950">
              <span className="font-bold">{dashboard.announcements[0].title}: </span>
              {dashboard.announcements[0].content}
            </div>
          </div>
          <Badge variant="amber" size="sm" className="self-start md:self-auto flex-shrink-0">
            {dashboard.announcements[0].date}
          </Badge>
        </div>
      )}

      {/* 4. TAB 1: Community Clean-Air Challenges */}
      {activeTab === 'challenges' && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-charcoal-900">
                Active Community Clean-Air Challenges
              </h2>
            </div>
            <p className="text-xs text-charcoal-500">
              Collective action campaigns designed for realistic urban smog mitigation and safe transit shifts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(dashboard?.challenges || []).map((chal) => (
              <Card
                key={chal.id}
                variant="default"
                padding="lg"
                className={`flex flex-col justify-between transition-all ${
                  chal.isJoined
                    ? 'border-forest-300 bg-gradient-to-b from-forest-50/50 to-white shadow-sm'
                    : 'border-charcoal-200 bg-white hover:border-forest-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={chal.isJoined ? 'emerald' : 'outline'} size="sm">
                      {chal.category.replace(/_/g, ' ').toUpperCase()}
                    </Badge>
                    <span className="text-[11px] text-charcoal-400 font-mono">
                      {chal.participantCount} participants
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-charcoal-900">{chal.title}</h3>
                    <p className="text-xs text-charcoal-600 mt-1 leading-relaxed">
                      {chal.description}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-canvas border border-charcoal-100 text-[11px] text-charcoal-700 space-y-1">
                    <div className="font-bold text-forest-900">Objective:</div>
                    <p className="leading-relaxed">{chal.objective}</p>
                  </div>

                  {/* Educational Impact & Inclusivity */}
                  <div className="space-y-1 text-[11px]">
                    <div className="text-emerald-800 font-medium">
                      💡 {chal.educationalImpact}
                    </div>
                    <div className="text-charcoal-500">
                      ♿ <span className="font-semibold">Inclusive alternative:</span> {chal.inclusiveAlternatives}
                    </div>
                  </div>

                  {/* Progress Indicator if joined */}
                  {chal.isJoined && (
                    <div className="space-y-1.5 pt-2 border-t border-charcoal-100">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-forest-900">Your Progress</span>
                        <span className="font-mono text-emerald-700">
                          {chal.progressPct}% {chal.isCompleted && '✓ Completed'}
                        </span>
                      </div>
                      <div className="w-full bg-forest-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, chal.progressPct || 0)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions Strip */}
                <div className="pt-4 border-t border-charcoal-100 mt-4 flex items-center justify-between gap-3">
                  {chal.isJoined ? (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleLogActivity(chal.id)}
                        className="flex-1"
                      >
                        Log Activity (+30 pts)
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleLeaveChallenge(chal.id)}
                        className="text-charcoal-400 hover:text-red-600 text-xs"
                      >
                        Leave
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedChallenge(chal);
                        setIsJoinModalOpen(true);
                      }}
                      className="w-full text-forest-800 hover:bg-forest-50"
                    >
                      Join Challenge
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 5. TAB 2: Community Awareness Feed */}
      {activeTab === 'feed' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-charcoal-900">
                  Neighborhood Awareness & Clean-Air Feed
                </h2>
              </div>
              <p className="text-xs text-charcoal-500">
                Share practical clean-air hacks, report smoke hotspots, and celebrate community milestones
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreatePostModalOpen(true)}
              className="flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Share Community Post</span>
            </Button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {(
              [
                { id: 'all', label: 'All Posts' },
                { id: 'tip', label: '💡 Clean-Air Tips' },
                { id: 'hazard', label: '⚠️ Hotspot Hazard Alerts' },
                { id: 'milestone', label: '🏆 Community Milestones' },
                { id: 'question', label: '❓ Questions & Advice' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-forest-900 text-white shadow-sm font-bold'
                    : 'bg-canvas text-charcoal-600 hover:text-charcoal-900 border border-charcoal-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Posts List */}
          {filteredPosts.length === 0 ? (
            <div className="text-center py-12 p-6 rounded-2xl bg-canvas border border-dashed border-charcoal-200">
              <MessageSquare className="w-8 h-8 text-forest-400 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-charcoal-700">No community posts in this category</h3>
              <p className="text-xs text-charcoal-500 mt-1">
                Be the first neighbor to post a clean-air tip or local atmospheric update.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 rounded-2xl bg-white border border-charcoal-100 shadow-premium space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-charcoal-900">{post.authorName}</span>
                      <span className="text-charcoal-300">•</span>
                      <Badge variant="outline" size="sm">
                        {post.category.toUpperCase()}
                      </Badge>
                      <span className="text-[10px] text-charcoal-400 font-mono">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setReportingPostId(post.id);
                          setReportReason('misleading_aqi');
                          setReportDetails('');
                        }}
                        className="p-1 text-charcoal-400 hover:text-amber-600 rounded-lg text-xs flex items-center gap-1"
                        title="Report inappropriate content"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Report</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-charcoal-900">{post.title}</h3>
                    <p className="text-xs text-charcoal-700 mt-1 leading-relaxed whitespace-pre-line">
                      {post.content}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-charcoal-100 flex items-center justify-between">
                    <button
                      onClick={() => handleLikePost(post.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-forest-800 hover:text-emerald-700 p-1 rounded-lg"
                    >
                      <ThumbsUp className="w-4 h-4 text-emerald-600" />
                      <span>Support ({post.likesCount})</span>
                    </button>

                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="text-[11px] text-charcoal-400 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. TAB 3: Opt-In Community Leaderboard */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-bold text-charcoal-900">
                  Opt-In Clean Air Contributor Leaderboard
                </h2>
              </div>
              <p className="text-xs text-charcoal-500">
                Celebrating verified community challenge participation and sustainable habit milestones
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLeaderboardModalOpen(true)}
              className="flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Users className="w-4 h-4 text-forest-700" />
              <span>Leaderboard Visibility Settings</span>
            </Button>
          </div>

          {/* Privacy Notice */}
          <div className="p-4 rounded-2xl bg-canvas border border-charcoal-200 text-charcoal-700 flex items-start gap-3">
            <Info className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <span className="font-bold text-charcoal-900">Privacy & Transparency Guarantee: </span>
              All leaderboard entries use voluntary user-selected pseudonyms. Private family household details, physical addresses, and sensitive health profiles are never made public. Contributions reflect verified clean-air actions (such as rapid transit displacement and filter checks) rather than unverified estimates.
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="p-6 rounded-3xl bg-white border border-charcoal-100 shadow-premium overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal-200 text-charcoal-500 font-bold uppercase tracking-wider">
                  <th className="pb-3 pl-2">Rank</th>
                  <th className="pb-3">Contributor Pseudonym</th>
                  <th className="pb-3 text-center">Verified Challenges</th>
                  <th className="pb-3 text-center">Clean Activities</th>
                  <th className="pb-3 text-center">Badges Earned</th>
                  <th className="pb-3 text-right pr-2">Contribution Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100">
                {leaderboardList.map((entry, idx) => (
                  <tr key={entry.userId} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3.5 pl-2 font-mono font-bold text-charcoal-600">
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                    </td>
                    <td className="py-3.5">
                      <div className="font-bold text-charcoal-900 flex items-center gap-2">
                        <span>{entry.displayName}</span>
                        {entry.userId === dashboard?.userLeaderboardStatus?.userId && (
                          <Badge variant="emerald" size="sm">
                            You
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 text-center font-mono font-semibold text-charcoal-700">
                      {entry.verifiedChallengesCount}
                    </td>
                    <td className="py-3.5 text-center font-mono font-semibold text-charcoal-700">
                      {entry.completedActivitiesCount}
                    </td>
                    <td className="py-3.5 text-center font-mono text-amber-600 font-bold">
                      {entry.badgesCount} 🏅
                    </td>
                    <td className="py-3.5 text-right pr-2 font-mono font-extrabold text-forest-900">
                      {entry.points} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Join Challenge Modal */}
      <Modal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        title={selectedChallenge?.title || 'Join Community Challenge'}
        description="Enroll in this collective clean-air challenge to log verified activities."
        maxWidth="md"
      >
        <form onSubmit={handleConfirmJoinChallenge} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-canvas border border-charcoal-100 text-xs text-charcoal-700 space-y-1">
            <span className="font-bold text-charcoal-900">Participation Instructions:</span>
            <p>{selectedChallenge?.participationInstructions}</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Your Public Display Pseudonym
            </label>
            <input
              type="text"
              required
              value={challengeDisplayName}
              onChange={(e) => setChallengeDisplayName(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
            <p className="text-[11px] text-charcoal-400 mt-1">
              Personal addresses or full names are never published.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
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
              isLoading={isJoiningChallenge}
            >
              Confirm Enrollment
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Create Community Post */}
      <Modal
        isOpen={isCreatePostModalOpen}
        onClose={() => setIsCreatePostModalOpen(false)}
        title="Share Community Post"
        description="Contribute practical clean-air knowledge, report open-burning, or share local transit tips."
        maxWidth="lg"
      >
        <form onSubmit={handleCreatePost} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Category
            </label>
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as CommunityPost['category'])}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="tip">Clean-Air Tip or Purifier Maintenance</option>
              <option value="hazard">Neighborhood Smoke or Idling Alert</option>
              <option value="milestone">Community Milestone or Group Pledge</option>
              <option value="question">Question for Clean-Air Neighbors</option>
              <option value="general">General Community Discussion</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Post Headline
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Delhi Metro Running Additional Services During GRAP"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Content & Context
            </label>
            <textarea
              rows={4}
              required
              placeholder="Provide constructive context or observation to help neighbors minimize toxic smoke exposure..."
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Author Display Pseudonym
            </label>
            <input
              type="text"
              required
              value={postAuthorName}
              onChange={(e) => setPostAuthorName(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreatePostModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingPost}
            >
              Publish Post
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Report Post */}
      <Modal
        isOpen={Boolean(reportingPostId)}
        onClose={() => setReportingPostId(null)}
        title="Report Community Post"
        description="Help keep the BreatheWise AI community safe, truthful, and free of hazardous misinformation."
        maxWidth="md"
      >
        <form onSubmit={handleReportPost} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Reason for Report
            </label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as any)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="misleading_aqi">Fabricated or Misleading AQI Readings</option>
              <option value="unsafe_advice">Unsafe Environmental or Health Advice</option>
              <option value="harassment">Harassment or Inappropriate Language</option>
              <option value="spam">Commercial Spam or Unrelated Promotion</option>
              <option value="other">Other Concern</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Explain why this content violates community safety boundaries..."
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReportingPostId(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingReport}
            >
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: Leaderboard Privacy & Opt-In Settings */}
      <Modal
        isOpen={isLeaderboardModalOpen}
        onClose={() => setIsLeaderboardModalOpen(false)}
        title="Leaderboard Privacy Settings"
        description="Control your visibility on the public clean-air contributor board."
        maxWidth="md"
      >
        <form onSubmit={handleSaveLeaderboardSettings} className="space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-charcoal-200">
            <div>
              <div className="text-xs font-bold text-charcoal-900">
                Show on Public Leaderboard
              </div>
              <div className="text-[11px] text-charcoal-500">
                Displays your pseudonym, points, and badges to other verified neighbors.
              </div>
            </div>
            <input
              type="checkbox"
              checked={leaderboardOptIn}
              onChange={(e) => setLeaderboardOptIn(e.target.checked)}
              className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal-700 mb-1">
              Your Public Pseudonym
            </label>
            <input
              type="text"
              required
              disabled={!leaderboardOptIn}
              value={leaderboardPseudonym}
              onChange={(e) => setLeaderboardPseudonym(e.target.value)}
              className="w-full text-xs rounded-xl border-charcoal-200 bg-white p-2.5 font-medium text-charcoal-900 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsLeaderboardModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSavingLeaderboard}
            >
              Save Preferences
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
