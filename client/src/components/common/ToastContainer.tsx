import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/cn';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />,
    info: <Info className="w-5 h-5 text-forest-600 shrink-0" />,
  };

  const borders = {
    success: 'border-emerald-200 bg-white/95 text-emerald-950',
    warning: 'border-amber-200 bg-white/95 text-amber-950',
    error: 'border-red-200 bg-white/95 text-red-950',
    info: 'border-forest-200 bg-white/95 text-forest-950',
  };

  return (
    <div
      aria-live="polite"
      className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-card backdrop-blur-md animate-slide-up transition-all',
            borders[toast.type]
          )}
        >
          {icons[toast.type]}
          <div className="flex-1 text-sm">
            <h5 className="font-semibold">{toast.title}</h5>
            {toast.message && (
              <p className="mt-0.5 text-xs text-charcoal-600 leading-relaxed">
                {toast.message}
              </p>
            )}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="rounded-lg p-1 text-charcoal-400 hover:bg-black/5 hover:text-charcoal-700 transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
