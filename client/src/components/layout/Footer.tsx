import React from 'react';
import { Wind, Shield, Database, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-charcoal-100/80 bg-white/60 py-8 px-4 sm:px-8 text-xs text-charcoal-500">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Branding & Mission */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-xl bg-forest-800 text-emerald-400">
            <Wind className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-bold text-charcoal-800">BreatheWise AI</span>
            <span className="mx-2 text-charcoal-300">•</span>
            <span>Virtual Prompt Wars Challenge 6: Urban Air Quality Assistant</span>
          </div>
        </div>

        {/* Data Provenance & Grounding Guarantee */}
        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <div className="flex items-center gap-1.5 text-charcoal-600">
            <Database className="w-3.5 h-3.5 text-forest-600" />
            <span>Open-Meteo Air Quality Telemetry</span>
          </div>
          <div className="flex items-center gap-1.5 text-charcoal-600">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Google Gemini Structured GenAI</span>
          </div>
          <div className="flex items-center gap-1.5 text-charcoal-600">
            <Shield className="w-3.5 h-3.5 text-forest-600" />
            <span>Zero Hallucinated Metrics Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
