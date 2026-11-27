import React, { useState } from 'react';
import {
  MOCK_TELEMETRY_DELHI_SMOG,
  MOCK_DAILY_ROUTINE,
  MOCK_INDOOR_AUDIT,
  MOCK_INDOOR_HACKS,
  MOCK_COMMUNITY_PLEDGES,
  MOCK_COMMUNITY_AGGREGATES,
  MOCK_NOTIFICATIONS,
  MOCK_USER_PROFILE,
} from './utils/mockData';
import { AppPage, Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { MobileNav } from './components/layout/MobileNav';
import { Footer } from './components/layout/Footer';
import { LocationSearchModal } from './components/air-quality/LocationSearchModal';
import { ToastProvider, useToast } from './context/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { useAirQuality } from './hooks/useAirQuality';

import { PageSkeleton } from './components/common/PageSkeleton';
import { AuthProvider, useAuth } from './context/AuthContext';
import { VerifyEmailBanner } from './components/common/VerifyEmailBanner';

// Code-split dynamic page imports for optimal initial page loading & performance
const LandingPage = React.lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AiAssistantPage = React.lazy(() => import('./pages/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage })));
const DailyPlannerPage = React.lazy(() => import('./pages/DailyPlannerPage').then((m) => ({ default: m.DailyPlannerPage })));
const IndoorAirGuidePage = React.lazy(() => import('./pages/IndoorAirGuidePage').then((m) => ({ default: m.IndoorAirGuidePage })));
const ImpactTrackerPage = React.lazy(() => import('./pages/ImpactTrackerPage').then((m) => ({ default: m.ImpactTrackerPage })));
const FamilyHubPage = React.lazy(() => import('./pages/FamilyHubPage').then((m) => ({ default: m.FamilyHubPage })));
const CommunityPage = React.lazy(() => import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const LoginPage = React.lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = React.lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
import { RoutineTask, IndoorAuditResult, UserProfile } from './types';

function AppContent() {
  const { addToast } = useToast();
  const { isAuthenticated } = useAuth();

  // Navigation State
  const [currentPage, setCurrentPage] = useState<AppPage>('dashboard');
  const [returnToPage, setReturnToPage] = useState<AppPage>('dashboard');
  const [resetPasswordToken, setResetPasswordToken] = useState<string>('demo_reset_token_active');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Protected route handling
  const protectedPages: AppPage[] = ['profile', 'settings'];
  const handleNavigate = (page: AppPage) => {
    if (protectedPages.includes(page) && !isAuthenticated) {
      setReturnToPage(page);
      addToast({
        type: 'info',
        title: 'Account Required',
        message: 'Please sign in or create an account to access this page.',
      });
      setCurrentPage('login');
      return;
    }
    setCurrentPage(page);
  };

  // Live Atmospheric Data Hook (Connected to Open-Meteo Backend Service)
  const {
    location,
    snapshot,
    forecast,
    isLoading,
    isRefreshing,
    isLiveConnected,
    lastRefreshedAt,
    refresh,
    selectLocation,
    requestGeolocation,
  } = useAirQuality();

  // App Data States
  const [routine, setRoutine] = useState(MOCK_DAILY_ROUTINE);
  const [auditResult, setAuditResult] = useState(MOCK_INDOOR_AUDIT);
  const [hacks] = useState(MOCK_INDOOR_HACKS);
  const [pledges, setPledges] = useState(MOCK_COMMUNITY_PLEDGES);
  const [aggregates] = useState(MOCK_COMMUNITY_AGGREGATES);
  const [notifications] = useState(MOCK_NOTIFICATIONS);
  const [profile, setProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [assistantPrompt, setAssistantPrompt] = useState<string | undefined>(undefined);

  // Toggle routine task completion
  const handleToggleTask = (taskId: string) => {
    setRoutine((prev) => {
      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t
      );
      const completedCount = updatedTasks.filter((t) => t.isCompleted).length;
      const targetTask = prev.tasks.find((t) => t.id === taskId);

      if (targetTask && !targetTask.isCompleted) {
        addToast({
          type: 'success',
          title: 'Action Completed',
          message: `Logged -${targetTask.pm25ExposureAvoidedPct}% particulate dose reduction!`,
        });
      }

      return {
        ...prev,
        tasks: updatedTasks,
        aggregateMetrics: {
          ...prev.aggregateMetrics,
          completedTasksCount: completedCount,
        },
      };
    });
  };

  // Add custom task
  const handleAddTask = (newTask: RoutineTask) => {
    setRoutine((prev) => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
      aggregateMetrics: {
        ...prev.aggregateMetrics,
        totalTasksCount: prev.tasks.length + 1,
      },
    }));
  };

  // Toggle community pledge
  const handleTogglePledge = (pledgeId: string) => {
    setPledges((prev) =>
      prev.map((p) => {
        if (p.id === pledgeId) {
          const nextState = !p.isPledgedByUser;
          addToast({
            type: 'info',
            title: nextState ? 'Pledge Committed' : 'Pledge Removed',
            message: nextState
              ? `Joined ${p.activePledgers + 1} neighbors for: "${p.title}"`
              : 'Pledge withdrawn from your personal ledger.',
          });
          return {
            ...p,
            isPledgedByUser: nextState,
            activePledgers: nextState ? p.activePledgers + 1 : p.activePledgers - 1,
          };
        }
        return p;
      })
    );
  };

  // Transform snapshot to AiAssistant telemetry interface
  const telemetryForAi = snapshot
    ? {
        locationName: location.name,
        country: location.country,
        coordinates: { lat: location.lat, lon: location.lon },
        lastUpdated: snapshot.provenance.lastUpdated,
        usAqi: snapshot.indices.usAqi.value || 150,
        europeanAqi: snapshot.indices.europeanAqi.value || 60,
        category: (snapshot.indices.usAqi.category as any) || 'Moderate',
        primaryPollutant: 'pm2_5' as const,
        pollutants: {
          pm2_5: {
            value: snapshot.pollutants.pm2_5.value || 0,
            unit: 'µg/m³',
            whoLimit: 15,
            exceedanceMultiple: snapshot.pollutants.pm2_5.exceedanceMultiple || 1,
            label: 'PM2.5',
          },
          pm10: {
            value: snapshot.pollutants.pm10.value || 0,
            unit: 'µg/m³',
            whoLimit: 45,
            exceedanceMultiple: snapshot.pollutants.pm10.exceedanceMultiple || 1,
            label: 'PM10',
          },
          no2: {
            value: snapshot.pollutants.nitrogenDioxide.value || 0,
            unit: 'µg/m³',
            whoLimit: 25,
            exceedanceMultiple: snapshot.pollutants.nitrogenDioxide.exceedanceMultiple || 1,
            label: 'NO2',
          },
          so2: {
            value: snapshot.pollutants.sulphurDioxide.value || 0,
            unit: 'µg/m³',
            whoLimit: 40,
            exceedanceMultiple: snapshot.pollutants.sulphurDioxide.exceedanceMultiple || 1,
            label: 'SO2',
          },
          o3: {
            value: snapshot.pollutants.ozone.value || 0,
            unit: 'µg/m³',
            whoLimit: 100,
            exceedanceMultiple: snapshot.pollutants.ozone.exceedanceMultiple || 1,
            label: 'O3',
          },
          co: {
            value: snapshot.pollutants.carbonMonoxide.value || 0,
            unit: 'µg/m³',
            whoLimit: 4000,
            exceedanceMultiple: snapshot.pollutants.carbonMonoxide.exceedanceMultiple || 1,
            label: 'CO',
          },
        },
        weather: {
          temperatureC: snapshot.weather.temperatureC || 20,
          humidityPct: snapshot.weather.humidityPct || 65,
          windSpeedKph: snapshot.weather.windSpeedKph || 8,
          windDirection: `${snapshot.weather.windDirectionDeg || 0}°`,
          thermalInversionLikely: snapshot.weather.thermalInversionLikely,
          visibilityKm: 3.5,
        },
        healthAdvisory: {
          general: snapshot.indices.usAqi.healthAdvisory,
          vulnerable: 'Sensitive individuals should limit prolonged outdoor exertion.',
          maskRecommendation:
            (snapshot.indices.usAqi.value || 0) > 150
              ? 'N95/FFP2 tightly fitted respirator recommended.'
              : 'Standard protection.',
          ventilationStatus: snapshot.weather.thermalInversionLikely
            ? ('keep_closed' as const)
            : ('micro_aerate' as const),
        },
      }
    : MOCK_TELEMETRY_DELHI_SMOG;

  return (
    <div className="flex min-h-screen bg-canvas text-charcoal-900 font-sans selection:bg-forest-100 selection:text-forest-900">
      {/* Skip to Main Content Link (WCAG 2.4.1 Bypass Blocks) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-forest-900 focus:text-white focus:rounded-xl focus:shadow-2xl focus:ring-2 focus:ring-emerald-400 focus:font-bold text-sm"
      >
        Skip to main content
      </a>

      {/* Responsive Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main App Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <VerifyEmailBanner />
        <Navbar
          snapshot={snapshot}
          locationName={location.name}
          countryName={location.country}
          isLiveConnected={isLiveConnected}
          notifications={notifications}
          onOpenLocationSearch={() => setIsLocationModalOpen(true)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onRequestGeolocation={requestGeolocation}
          onNavigate={handleNavigate}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto pb-24 md:pb-12 focus:outline-none"
        >
          <React.Suspense fallback={<PageSkeleton />}>
            {currentPage === 'landing' && (
              <LandingPage
                onNavigate={handleNavigate}
                currentAqi={snapshot?.indices.usAqi.value || 150}
              />
            )}

            {currentPage === 'dashboard' && (
              <DashboardPage
                snapshot={snapshot}
                forecast={forecast}
                isLoading={isLoading}
                isRefreshing={isRefreshing}
                onRefresh={refresh}
                lastRefreshedAt={lastRefreshedAt}
                isLiveConnected={isLiveConnected}
                routine={routine}
                onToggleTask={handleToggleTask}
                onNavigate={handleNavigate}
                onOpenAssistantWithPrompt={(prompt) => setAssistantPrompt(prompt)}
              />
            )}

            {currentPage === 'ai-assistant' && (
              <AiAssistantPage
                snapshot={snapshot}
                userProfile={profile}
                initialPrompt={assistantPrompt}
              />
            )}

            {currentPage === 'daily-planner' && (
              <DailyPlannerPage
                routine={routine}
                onToggleTask={handleToggleTask}
                onAddTask={handleAddTask}
                snapshot={snapshot}
                userProfile={profile}
              />
            )}

            {currentPage === 'indoor-air' && (
              <IndoorAirGuidePage
                auditResult={auditResult}
                hacks={hacks}
                onAuditUpdated={setAuditResult}
                snapshot={snapshot}
                userProfile={profile}
              />
            )}

            {currentPage === 'impact-tracker' && (
              <ImpactTrackerPage
                routine={routine}
                snapshot={snapshot}
                userProfile={profile}
              />
            )}

            {currentPage === 'family' && (
              <FamilyHubPage snapshot={snapshot} />
            )}

            {currentPage === 'community' && (
              <CommunityPage />
            )}

            {currentPage === 'profile' && (
              <ProfilePage
                profile={profile}
                onUpdateProfile={setProfile}
              />
            )}

            {currentPage === 'settings' && <SettingsPage />}

            {currentPage === 'login' && (
              <LoginPage
                onNavigate={handleNavigate}
                returnTo={returnToPage}
              />
            )}

            {currentPage === 'register' && (
              <RegisterPage
                onNavigate={handleNavigate}
              />
            )}

            {currentPage === 'forgot-password' && (
              <ForgotPasswordPage
                onNavigate={handleNavigate}
                onSetResetToken={(token) => setResetPasswordToken(token)}
              />
            )}

            {currentPage === 'reset-password' && (
              <ResetPasswordPage
                onNavigate={handleNavigate}
                resetToken={resetPasswordToken}
              />
            )}
          </React.Suspense>
        </main>

        <Footer />
      </div>

      {/* Mobile Navigation Dock */}
      <MobileNav
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      {/* Location Search Dialog with Geocoding and GPS */}
      <LocationSearchModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={(loc) => {
          selectLocation({
            name: loc.name,
            admin1: loc.admin1,
            country: loc.country,
            lat: loc.lat,
            lon: loc.lon,
            isUserGeolocation: false,
          });
        }}
        onRequestGeolocation={requestGeolocation}
        currentCityName={location.name}
      />

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
