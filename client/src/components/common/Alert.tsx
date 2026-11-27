import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface AlertProps {
  type?: 'info' | 'warning' | 'danger' | 'error' | 'success';
  title?: string;
  message?: string;
  children?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  type = 'info',
  title,
  message,
  children,
  onDismiss,
  className,
}) => {
  const styles = {
    info: {
      bg: 'bg-forest-50/70 border-forest-200/80 text-forest-900',
      icon: <Info className="w-5 h-5 text-forest-700 shrink-0 mt-0.5" />,
    },
    warning: {
      bg: 'bg-amber-50/80 border-amber-200 text-amber-900',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
    },
    danger: {
      bg: 'bg-red-50/80 border-red-200 text-red-900',
      icon: <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />,
    },
    success: {
      bg: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
    },
  };

  const resolvedType = type === 'error' ? 'danger' : type;
  const current = styles[resolvedType] || styles.info;

  return (
    <div
      role="alert"
      className={cn(
        'relative flex items-start gap-3 rounded-2xl border p-4 shadow-subtle',
        current.bg,
        className
      )}
    >
      {current.icon}
      <div className="flex-1 text-sm">
        {title && <h4 className="font-semibold mb-0.5">{title}</h4>}
        <div className="text-charcoal-700 leading-relaxed">{children || message}</div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="rounded-lg p-1 text-charcoal-400 hover:bg-black/5 hover:text-charcoal-700 transition-colors"
          aria-label="Dismiss alert"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
