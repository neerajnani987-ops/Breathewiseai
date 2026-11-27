import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  Home,
  TrendingDown,
} from 'lucide-react';
import { AppPage } from './Sidebar';
import { cn } from '../../utils/cn';

export interface MobileNavProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentPage,
  onNavigate,
}) => {
  const items = [
    {
      id: 'dashboard' as AppPage,
      label: 'Live',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      id: 'daily-planner' as AppPage,
      label: 'Planner',
      icon: <CalendarDays className="w-5 h-5" />,
    },
    {
      id: 'ai-assistant' as AppPage,
      label: 'AI Advisor',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      id: 'indoor-air' as AppPage,
      label: 'Indoor',
      icon: <Home className="w-5 h-5" />,
    },
    {
      id: 'impact-tracker' as AppPage,
      label: 'Impact',
      icon: <TrendingDown className="w-5 h-5" />,
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden glass-panel border-t border-charcoal-100/90 px-3 py-2">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all duration-150',
                isActive
                  ? 'text-forest-900 font-bold'
                  : 'text-charcoal-400 font-medium hover:text-charcoal-700'
              )}
            >
              <div
                className={cn(
                  'p-1 rounded-lg transition-colors',
                  isActive ? 'bg-forest-100 text-forest-900' : 'text-charcoal-500'
                )}
              >
                {item.icon}
              </div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
