import React from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  TrendingDown,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { DailyRoutinePlan, RoutineTask } from '../../types';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export interface DailyRecommendationsCardProps {
  routine: DailyRoutinePlan;
  onToggleTask: (taskId: string) => void;
  onOpenPlanner: () => void;
}

export const DailyRecommendationsCard: React.FC<DailyRecommendationsCardProps> = ({
  routine,
  onToggleTask,
  onOpenPlanner,
}) => {
  return (
    <Card variant="default" padding="lg" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-charcoal-100">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-forest-700" />
            <h3 className="text-base font-bold text-charcoal-900">
              Low-Emission Daily Routine & Interventions
            </h3>
          </div>
          <p className="mt-1 text-xs text-charcoal-500">
            Personalized schedule aligning household routines with diurnal smog troughs to minimize inhaled particulate dose
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {routine.aggregateMetrics.completedTasksCount}/{routine.aggregateMetrics.totalTasksCount} Completed
          </Badge>
          <Button
            onClick={onOpenPlanner}
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Full Planner
          </Button>
        </div>
      </div>

      {/* Routine Task Items */}
      <div className="space-y-3.5">
        {routine.tasks.map((task) => (
          <div
            key={task.id}
            className={`p-4 rounded-2xl border transition-all duration-200 ${
              task.isCompleted
                ? 'bg-forest-50/40 border-forest-200/60'
                : 'bg-white border-charcoal-100/90 hover:border-forest-200 hover:shadow-subtle'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => onToggleTask(task.id)}
                  className="mt-0.5 text-forest-700 hover:text-forest-900 transition-colors focus:outline-none"
                  aria-label={task.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                >
                  {task.isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                  ) : (
                    <Circle className="w-5 h-5 text-charcoal-300 hover:text-forest-600" />
                  )}
                </button>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-forest-800 bg-forest-100/70 px-2 py-0.5 rounded-md">
                      {task.timeSlot}
                    </span>
                    <h4
                      className={`text-sm font-bold ${
                        task.isCompleted
                          ? 'text-charcoal-500 line-through'
                          : 'text-charcoal-900'
                      }`}
                    >
                      {task.title}
                    </h4>
                  </div>

                  <p className="text-xs text-charcoal-600 leading-relaxed">
                    {task.description}
                  </p>

                  {/* Causal Health Mechanism Box */}
                  <div className="mt-2.5 p-2.5 rounded-xl bg-canvas border border-charcoal-100/80 text-[11px] text-charcoal-700 space-y-1">
                    <div>
                      <strong className="text-charcoal-900">Health Impact Mechanism: </strong>
                      {task.healthImpactReasoning}
                    </div>
                    {task.communityImpactReasoning && (
                      <div className="text-emerald-800 font-medium">
                        <strong>Community Abatement: </strong>
                        {task.communityImpactReasoning}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Impact Badges */}
              <div className="shrink-0 flex flex-col items-end gap-1.5">
                <Badge variant="emerald" size="sm">
                  -{task.pm25ExposureAvoidedPct}% Inhaled Dose
                </Badge>
                {task.emissionsAvoidedGrams > 0 && (
                  <span className="text-[10px] font-mono font-semibold text-charcoal-500">
                    -{task.emissionsAvoidedGrams}g PM2.5 abated
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
