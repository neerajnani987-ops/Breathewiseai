import React, { useState } from 'react';
import {
  MapPin,
  Bell,
  Search,
  Sparkles,
  ChevronDown,
  Wind,
  ShieldAlert,
  Navigation,
  Menu,
  Activity,
  Globe,
} from 'lucide-react';
import { EnvironmentalSnapshot } from '../../types/environmental';
import { AppNotification } from '../../types';
import { Badge } from '../common/Badge';
import { useAuth } from '../../context/AuthContext';
import { AppPage } from './Sidebar';

export interface NavbarProps {
  snapshot: EnvironmentalSnapshot | null;
  locationName: string;
  countryName: string;
  isLiveConnected: boolean;
  notifications: AppNotification[];
  onOpenLocationSearch: () => void;
  onOpenMobileSidebar: () => void;
  onRequestGeolocation: () => void;
  onNavigate?: (page: AppPage) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  snapshot,
  locationName,
  countryName,
  isLiveConnected,
  notifications,
  onOpenLocationSearch,
  onOpenMobileSidebar,
  onRequestGeolocation,
  onNavigate,
}) => {
  const { user, isAuthenticated } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const currentUsAqi = snapshot?.indices.usAqi.value ?? 348;
  const currentCategory = snapshot?.indices.usAqi.category ?? 'Hazardous';

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-charcoal-100/80 px-4 sm:px-8 py-3 transition-all">
      <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Left: Mobile Menu + Location Selector */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileSidebar}
            className="md:hidden p-2 rounded-xl text-charcoal-600 hover:bg-charcoal-100 transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Location Badge Selector */}
          <button
            onClick={onOpenLocationSearch}
            className="group flex items-center gap-2 rounded-2xl bg-white/90 border border-charcoal-100 px-3.5 py-2 text-left shadow-subtle hover:border-forest-400 hover:shadow-premium transition-all"
          >
            <div className="p-1.5 rounded-lg bg-forest-50 text-forest-700 group-hover:bg-forest-100 transition-colors">
              <MapPin className="w-4 h-4 text-forest-700" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-charcoal-900 line-clamp-1 max-w-[130px] sm:max-w-[200px]">
                  {locationName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-charcoal-400 group-hover:text-charcoal-700 transition-colors" />
              </div>
              <p className="text-[11px] text-charcoal-500 font-medium">
                {countryName ? `${countryName} • ` : ''}Open-Meteo Grid
              </p>
            </div>
          </button>

          {/* Live Data Connection Indicator */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-charcoal-200/80 bg-white/60 text-xs font-medium text-charcoal-600">
            <span
              className={`w-2 h-2 rounded-full ${
                isLiveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="font-semibold text-charcoal-800">
              {isLiveConnected ? 'Live Model Stream' : 'Cached Local Grid'}
            </span>
          </div>
        </div>

        {/* Right: AQI Indicator Pill + Notifications */}
        <div className="flex items-center gap-3">
          {/* Quick AQI Status Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white border border-charcoal-100 shadow-subtle">
            <span className="text-xs font-medium text-charcoal-500 hidden sm:inline">US AQI:</span>
            <span className="text-sm font-bold font-mono text-charcoal-900">
              {currentUsAqi}
            </span>
            <Badge aqiCategory={currentCategory as any} size="sm" dot>
              {currentCategory}
            </Badge>
          </div>

          {/* Quick GPS Locate Button */}
          <button
            onClick={onRequestGeolocation}
            title="Detect location with browser GPS"
            className="p-2.5 rounded-2xl bg-white border border-charcoal-100 text-charcoal-600 hover:text-forest-800 hover:border-forest-300 shadow-subtle transition-all"
            aria-label="Use current location"
          >
            <Navigation className="w-4 h-4 text-forest-700" />
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 rounded-2xl bg-white border border-charcoal-100 text-charcoal-600 hover:text-charcoal-900 hover:border-forest-300 shadow-subtle transition-all focus:outline-none focus:ring-2 focus:ring-forest-600"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
            </button>

            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowNotifications(false)}
                />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-charcoal-100 shadow-card z-50 p-4 animate-slide-up">
                  <div className="flex items-center justify-between pb-3 border-b border-charcoal-100">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-charcoal-900">
                        Atmospheric Alerts
                      </h4>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-forest-100 text-forest-800">
                          {unreadCount} New
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-charcoal-400">Diurnal & Inversion</span>
                  </div>

                  <div className="mt-3 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-canvas border border-charcoal-100/70 hover:bg-forest-50/40 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {item.type === 'inversion' ? (
                              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                            ) : (
                              <Wind className="w-4 h-4 text-forest-600 shrink-0" />
                            )}
                            <h5 className="text-xs font-semibold text-charcoal-900">
                              {item.title}
                            </h5>
                          </div>
                          <span className="text-[10px] text-charcoal-400 shrink-0">
                            {item.timeAgo}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-charcoal-600 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Profile Avatar or Sign In Button */}
          {isAuthenticated && user ? (
            <button
              onClick={() => onNavigate?.('profile')}
              title={`Signed in as ${user.name} (${user.email})`}
              className="flex items-center gap-2 p-1 pl-2 pr-3 rounded-2xl bg-white border border-charcoal-100 hover:border-forest-300 shadow-subtle transition-all focus:outline-none focus:ring-2 focus:ring-forest-600"
            >
              <div className="w-7 h-7 rounded-full bg-forest-800 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="text-xs font-semibold text-charcoal-800 hidden sm:inline max-w-[100px] truncate">
                {user.name}
              </span>
            </button>
          ) : (
            <button
              onClick={() => onNavigate?.('login')}
              className="py-1.5 px-3 rounded-2xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold transition-all shadow-subtle focus:outline-none focus:ring-2 focus:ring-forest-600"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
