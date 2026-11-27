import React from 'react';
import {
  Wind,
  LayoutDashboard,
  Sparkles,
  CalendarDays,
  Home,
  TrendingDown,
  Users,
  User,
  Settings,
  ChevronRight,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { cn } from '../../utils/cn';

export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'ai-assistant'
  | 'daily-planner'
  | 'indoor-air'
  | 'impact-tracker'
  | 'family'
  | 'community'
  | 'profile'
  | 'settings';

export interface SidebarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  className?: string;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  className,
}) => {
  const mainNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Live Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'ai-assistant',
      label: 'AI Smog Advisor',
      icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
      badge: 'Gemini',
    },
    {
      id: 'daily-planner',
      label: 'Daily Planner',
      icon: <CalendarDays className="w-4 h-4" />,
    },
    {
      id: 'indoor-air',
      label: 'Indoor Air Guide',
      icon: <Home className="w-4 h-4" />,
      badge: 'DIY',
    },
    {
      id: 'impact-tracker',
      label: 'Impact Tracker',
      icon: <TrendingDown className="w-4 h-4" />,
    },
    {
      id: 'family',
      label: 'Family Hub',
      icon: <Users className="w-4 h-4 text-emerald-600" />,
      badge: 'Shared',
    },
    {
      id: 'community',
      label: 'Community Platform',
      icon: <Compass className="w-4 h-4" />,
    },
  ];

  const secondaryNavItems: NavItem[] = [
    {
      id: 'landing',
      label: 'Product Overview',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'profile',
      label: 'Household Profile',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const handleItemClick = (page: AppPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-charcoal-950/40 backdrop-blur-sm md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white border-r border-charcoal-100 shadow-premium transition-transform duration-300 md:static md:translate-x-0',
          isOpenMobile ? 'translate-x-0' : '-translate-x-full',
          className
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-charcoal-100">
          <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-forest-800 text-emerald-400 shadow-glow-emerald">
            <Wind className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-forest-900">
                BreatheWise
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                AI
              </span>
            </div>
            <p className="text-[11px] text-charcoal-500 font-medium">
              Urban Air Quality Assistant
            </p>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          <div>
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
              Intelligence Core
            </span>
            <nav className="mt-2 space-y-1">
              {mainNavItems.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={cn(
                      'group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150',
                      isActive
                        ? 'bg-forest-800 text-white shadow-sm'
                        : 'text-charcoal-600 hover:bg-forest-50/70 hover:text-forest-900'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'transition-colors',
                          isActive ? 'text-emerald-400' : 'text-charcoal-500 group-hover:text-forest-700'
                        )}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide',
                          isActive
                            ? 'bg-forest-700 text-emerald-300'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
              Account & Setup
            </span>
            <nav className="mt-2 space-y-1">
              {secondaryNavItems.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={cn(
                      'group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150',
                      isActive
                        ? 'bg-forest-800 text-white shadow-sm'
                        : 'text-charcoal-600 hover:bg-forest-50/70 hover:text-forest-900'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'transition-colors',
                          isActive ? 'text-emerald-400' : 'text-charcoal-500 group-hover:text-forest-700'
                        )}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Clean Air Collective Badge Card */}
        <div className="p-4 border-t border-charcoal-100 bg-canvas/60">
          <div className="p-3.5 rounded-2xl bg-white border border-charcoal-100 shadow-subtle">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-charcoal-900">
                Grounded Protection
              </span>
            </div>
            <p className="mt-1 text-[11px] text-charcoal-500 leading-snug">
              Open-Meteo live atmospheric telemetry verified with Google Gemini.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
