import React, { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { AqiCategory } from '../../types';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'forest' | 'emerald' | 'amber' | 'red' | 'purple' | 'rose' | 'outline';
  aqiCategory?: AqiCategory;
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      variant = 'default',
      aqiCategory,
      size = 'md',
      dot = false,
      children,
      ...props
    },
    ref
  ) => {
    let computedVariant = variant;
    let computedDotColor = 'bg-charcoal-400';

    if (aqiCategory) {
      switch (aqiCategory) {
        case 'Good':
          computedVariant = 'emerald';
          computedDotColor = 'bg-emerald-500';
          break;
        case 'Moderate':
          computedVariant = 'amber';
          computedDotColor = 'bg-amber-500';
          break;
        case 'Unhealthy for Sensitive':
          computedVariant = 'amber';
          computedDotColor = 'bg-orange-500';
          break;
        case 'Unhealthy':
          computedVariant = 'red';
          computedDotColor = 'bg-red-500';
          break;
        case 'Very Unhealthy':
          computedVariant = 'purple';
          computedDotColor = 'bg-purple-500';
          break;
        case 'Hazardous':
          computedVariant = 'rose';
          computedDotColor = 'bg-rose-600 animate-pulse';
          break;
      }
    }

    const variants = {
      default: 'bg-charcoal-100 text-charcoal-800 border-charcoal-200/50',
      forest: 'bg-forest-100 text-forest-900 border-forest-200/60',
      emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
      amber: 'bg-amber-50 text-amber-800 border-amber-200/60',
      red: 'bg-red-50 text-red-800 border-red-200/60',
      purple: 'bg-purple-50 text-purple-800 border-purple-200/60',
      rose: 'bg-rose-950 text-rose-100 border-rose-800',
      outline: 'bg-transparent text-charcoal-700 border-charcoal-300',
    };

    const sizes = {
      sm: 'text-xs px-2 py-0.5 gap-1 font-medium',
      md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold tracking-wide',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full border',
          variants[computedVariant],
          sizes[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn('w-1.5 h-1.5 rounded-full shrink-0', computedDotColor)}
            aria-hidden="true"
          />
        )}
        <span>{children}</span>
      </span>
    );
  }
);

Badge.displayName = 'Badge';
