import React from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

export interface AiAssistantPreviewProps {
  onOpenFullAssistant: (initialPrompt?: string) => void;
  currentAqi: number;
}

export const AiAssistantPreview: React.FC<AiAssistantPreviewProps> = ({
  onOpenFullAssistant,
  currentAqi,
}) => {
  const quickPills = [
    'Is it safe for kids to play soccer at 4 PM?',
    'Step-by-step Corsi-Rosenthal purifier instructions',
    'Which mask seal is best for bike commutes?',
    'Should I run my kitchen exhaust right now?',
  ];

  return (
    <Card
      variant="default"
      padding="lg"
      className="relative overflow-hidden bg-gradient-to-br from-forest-900 via-forest-950 to-charcoal-950 text-white shadow-premium"
    >
      {/* Background Subtle Gradient Blobs */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-60 h-60 bg-forest-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Grounded Gemini Intelligence
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Ask Your Urban Smog & Exposure Copilot
          </h3>

          <p className="text-xs sm:text-sm text-forest-100/80 leading-relaxed">
            Instant, scientifically grounded guidance for your family’s exact situation. Never hallucinates metrics; reasons directly over real-time Open-Meteo atmospheric readings.
          </p>

          {/* Quick Prompts */}
          <div className="pt-2 flex flex-wrap gap-2">
            {quickPills.map((pill) => (
              <button
                key={pill}
                onClick={() => onOpenFullAssistant(pill)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-medium text-forest-100 transition-all text-left"
              >
                {pill}
              </button>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <div className="shrink-0 w-full md:w-auto">
          <Button
            onClick={() => onOpenFullAssistant()}
            variant="secondary"
            size="lg"
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full md:w-auto bg-emerald-400 hover:bg-emerald-300 text-forest-950 font-bold shadow-glow-emerald"
          >
            Launch Smog Assistant
          </Button>
          <div className="mt-2.5 flex items-center justify-center md:justify-start gap-1.5 text-[11px] text-forest-200/70">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Telemetry Grounding: Active (AQI {currentAqi})</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
