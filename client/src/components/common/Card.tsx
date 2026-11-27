import React, { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'interactive' | 'outline' | 'subtle';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant = 'default',
      padding = 'md',
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'rounded-2xl transition-all duration-200';

    const variants = {
      default: 'bg-white border border-charcoal-100 shadow-premium',
      glass: 'glass-panel shadow-premium',
      interactive:
        'bg-white border border-charcoal-100 shadow-premium hover:shadow-card hover:-translate-y-0.5 cursor-pointer',
      outline: 'bg-transparent border border-charcoal-200',
      subtle: 'bg-forest-50/50 border border-forest-100/60',
    };

    const paddings = {
      none: 'p-0',
      sm: 'p-3.5',
      md: 'p-5 sm:p-6',
      lg: 'p-6 sm:p-8',
    };

    return (
      <div
        ref={ref}
        className={cn(baseStyles, variants[variant], paddings[padding], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
