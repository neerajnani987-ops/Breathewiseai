import React from 'react';
import { cn } from '../../utils/cn';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  className,
  label = 'Loading...',
}) => {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-3',
  };

  return (
    <div className="inline-flex items-center gap-2" role="status">
      <div
        className={cn(
          'rounded-full border-forest-200 border-t-forest-800 animate-spin',
          sizes[size],
          className
        )}
      />
      {label && <span className="sr-only">{label}</span>}
    </div>
  );
};
