import React from 'react';

/**
 * Accessible Page Skeleton Loading Component
 * Rendered during code-split dynamic route transitions.
 * Complies with WCAG: uses role="status", aria-live="polite", and respects prefers-reduced-motion.
 */
export const PageSkeleton: React.FC = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page content"
      className="space-y-6 animate-pulse motion-reduce:animate-none"
    >
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-charcoal-100">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-charcoal-200 rounded-lg"></div>
          <div className="h-4 w-96 max-w-full bg-charcoal-100 rounded"></div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-28 bg-charcoal-200 rounded-lg"></div>
          <div className="h-10 w-28 bg-charcoal-200 rounded-lg"></div>
        </div>
      </div>

      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-5 bg-white rounded-xl border border-charcoal-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 bg-charcoal-100 rounded"></div>
              <div className="h-8 w-8 bg-charcoal-100 rounded-full"></div>
            </div>
            <div className="h-7 w-20 bg-charcoal-200 rounded"></div>
            <div className="h-3 w-32 bg-charcoal-100 rounded"></div>
          </div>
        ))}
      </div>

      {/* Main Content Area Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 bg-white rounded-xl border border-charcoal-100 shadow-sm space-y-4">
          <div className="h-6 w-48 bg-charcoal-200 rounded"></div>
          <div className="h-64 bg-charcoal-50 rounded-lg border border-dashed border-charcoal-200"></div>
        </div>
        <div className="p-6 bg-white rounded-xl border border-charcoal-100 shadow-sm space-y-4">
          <div className="h-6 w-36 bg-charcoal-200 rounded"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-charcoal-50 rounded-lg border border-charcoal-100"></div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading page content, please wait...</span>
    </div>
  );
};
