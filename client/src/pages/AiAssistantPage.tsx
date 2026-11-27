import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  TrendingDown,
  Layers,
  ArrowRight,
  Flame,
  Wind,
  HeartPulse,
  Trash2,
  CalendarDays,
  ShieldAlert,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { aiApiService, ChatMessagePayload } from '../services/aiService';
import { EnvironmentalSnapshot } from '../types/environmental';
import { UserProfile } from '../types';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { useToast } from '../context/ToastContext';

export interface AiAssistantPageProps {
  snapshot: EnvironmentalSnapshot | null;
  userProfile?: UserProfile;
  initialPrompt?: string;
}

interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedFollowUps?: string[];
  isError?: boolean;
}

const DEFAULT_SUGGESTED_QUESTIONS = [
  "What does today's AQI mean?",
  "How can I protect my family from winter smog?",
  "When should I ventilate my house?",
  "What are safer commuting alternatives?",
  "How can I reduce indoor pollution?",
  "Create a clean-air daily routine for me.",
];

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  snapshot,
  userProfile,
  initialPrompt,
}) => {
  const { addToast } = useToast();

  const currentAqi = snapshot?.indices.usAqi.value ?? 155;
  const currentCategory = snapshot?.indices.usAqi.category ?? 'Unhealthy';
  const pm25 = snapshot?.pollutants.pm2_5.value ?? 36.2;
  const locationName = snapshot?.location.cityName || 'Selected Urban Grid';

  const welcomeMessage: UiChatMessage = {
    id: 'welcome-msg',
    role: 'assistant',
    content: `Hello! I am **BreatheWise AI**, your environmental health copilot.

I am grounded in atmospheric readings for **${locationName}**:
- **US EPA AQI:** **${currentAqi}** (${currentCategory})
- **PM2.5 Concentration:** **${pm25} µg/m³** (${((pm25 / 15)).toFixed(1)}x WHO 24h ceiling)
- **Atmospheric Boundary:** ${snapshot?.weather.thermalInversionLikely ? 'Surface thermal inversion active (cold air traps ground exhaust).' : 'Standard convective dispersion.'}

How can I help your family plan low-exposure activities, optimize home filtration, or navigate winter smog today?`,
    timestamp: 'Just now',
    suggestedFollowUps: DEFAULT_SUGGESTED_QUESTIONS.slice(0, 4),
  };

  const [messages, setMessages] = useState<UiChatMessage[]>([welcomeMessage]);
  const [input, setInput] = useState(initialPrompt || '');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [latestAssistantAnnouncement, setLatestAssistantAnnouncement] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Load persistent chat history from server on mount
  useEffect(() => {
    let isMounted = true;
    aiApiService
      .getChatHistory('demo_user_123', 'demo_user_123')
      .then((history) => {
        if (isMounted && history && history.length > 0) {
          const formatted: UiChatMessage[] = history.map((h: any) => ({
            id: h.id,
            role: h.role,
            content: h.content,
            timestamp: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }));
          setMessages([welcomeMessage, ...formatted]);
        }
      })
      .catch((err) => {
        console.warn('Could not load remote history, using local session:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Handle sending message to backend
  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || isTyping) return;

    setLastFailedPrompt(null);

    const userMessage: UiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const historyPayload: ChatMessagePayload[] = messages.slice(-8).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        content: m.content,
      }));

      const aiData = await aiApiService.sendMessage(
        {
          message: textToSend.trim(),
          location: {
            name: snapshot?.location.cityName || 'Selected Station',
            country: snapshot?.location.country || '',
            latitude: snapshot?.location.latitude || 28.61,
            longitude: snapshot?.location.longitude || 77.21,
          },
          environmentalSnapshot: snapshot,
          userProfile,
          conversationHistory: historyPayload,
        },
        'demo_user_123'
      );

      const assistantMessage: UiChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: aiData.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedFollowUps: aiData.suggestedFollowUps,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setLatestAssistantAnnouncement(`BreatheWise AI responded: ${aiData.content.slice(0, 160)}`);
    } catch (err: any) {
      console.error('Chat error:', err);
      setLastFailedPrompt(textToSend.trim());

      const errMessage: UiChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Connection Note:** I was unable to connect to the backend server. Please verify the server is running on port 5000.\n\n*Error details: ${err.message || 'Network timeout'}*`,
        timestamp: 'Just now',
        isError: true,
      };
      setMessages((prev) => [...prev, errMessage]);
      setLatestAssistantAnnouncement('BreatheWise AI connection error: unable to reach the backend server.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      await aiApiService.clearChatHistory('demo_user_123', 'demo_user_123');
      setMessages([welcomeMessage]);
      addToast({
        type: 'info',
        title: 'Conversation Cleared',
        message: 'Your chat history has been reset.',
      });
    } catch {
      setMessages([welcomeMessage]);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const quickActionButtons = [
    { label: '🏃 Exercise Safety', prompt: 'Is it safe for outdoor exercise or running today in these conditions?' },
    { label: '📦 Corsi-Rosenthal Box', prompt: 'Give me the step-by-step instructions to build a DIY Corsi-Rosenthal box purifier.' },
    { label: '🪟 Ventilation Timing', prompt: 'When should I ventilate my house?' },
    { label: '🪴 Houseplant Truth', prompt: 'Can houseplants really clean PM2.5 urban smog from indoor air?' },
    { label: '🚗 Commuting Alternatives', prompt: 'What are safer commuting alternatives?' },
    { label: '📅 Clean-Air Routine', prompt: 'Create a clean-air daily routine for me.' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in pb-12">
      {/* Top Banner with Grounding Identity */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-forest-900 via-forest-800 to-emerald-950 text-white shadow-premium">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </span>
            <h1 className="text-lg font-bold">AI Clean-Air Health Advisor</h1>
          </div>
          <p className="mt-1 text-xs text-forest-100/80">
            Powered by Google Gemini & Open-Meteo • Direct Impact Framework Verified
          </p>
        </div>

        {/* Telemetry Indicator + Clear Button */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white/10 px-3.5 py-1.5 rounded-2xl border border-white/10 text-xs font-mono">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {locationName}: <strong>{currentAqi} AQI</strong> ({currentCategory})
            </span>
          </div>

          <button
            onClick={handleClearHistory}
            title="Clear conversation history"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Clear conversation history"
          >
            <Trash2 className="w-4 h-4 text-rose-300" />
          </button>
        </div>
      </header>

      {/* Isolated Screen Reader Live Announcements (WCAG 4.1.3 Status Messages) */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {latestAssistantAnnouncement}
      </div>
      <div role="status" aria-live="polite" className="sr-only">
        {isTyping ? 'BreatheWise AI is analyzing real-time atmospheric readings and drafting a response...' : ''}
      </div>

      {/* Suggested Questions Grid */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
          Suggested Questions & Quick Recommendations
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {quickActionButtons.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(item.prompt)}
              className="px-3 py-1.5 rounded-xl bg-white border border-charcoal-200/80 hover:border-forest-400 hover:bg-forest-50/60 text-xs font-semibold text-charcoal-700 whitespace-nowrap shadow-subtle transition-all"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Interface */}
      <Card variant="default" padding="none" className="overflow-hidden flex flex-col h-[620px] shadow-card bg-white">
        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-canvas/30">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3.5 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-9 h-9 rounded-2xl bg-forest-800 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 shadow-subtle">
                  <Bot className="w-5 h-5" />
                </div>
              )}

              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-forest-800 text-white shadow-subtle'
                    : msg.isError
                    ? 'bg-amber-50 border border-amber-200 text-amber-900 shadow-subtle'
                    : 'bg-white border border-charcoal-100 text-charcoal-800 shadow-subtle'
                }`}
              >
                {/* Formatted Markdown Content */}
                <div className="prose prose-sm max-w-none space-y-2.5 whitespace-pre-line font-sans">
                  {msg.content}
                </div>

                {/* Suggested Follow-Up Question Pills */}
                {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-charcoal-100 space-y-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-400">
                      Recommended Follow-up Questions:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestedFollowUps.map((pill, pIdx) => (
                        <button
                          key={pIdx}
                          onClick={() => handleSendMessage(pill)}
                          aria-label={`Ask follow-up question: ${pill}`}
                          className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-forest-50 border border-charcoal-200 text-charcoal-700 text-xs font-medium hover:border-forest-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 transition-all text-left"
                        >
                          {pill} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Retry action for errors */}
                {msg.isError && lastFailedPrompt && (
                  <div className="mt-3 pt-2">
                    <Button
                      onClick={() => handleSendMessage(lastFailedPrompt)}
                      variant="outline"
                      size="sm"
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Retry Question
                    </Button>
                  </div>
                )}

                {/* Footer Actions (Timestamp & Copy) */}
                <div className="mt-3 pt-2 flex items-center justify-between text-[11px] text-charcoal-400">
                  <span>{msg.timestamp}</span>
                  {msg.role === 'assistant' && !msg.isError && (
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="flex items-center gap-1 hover:text-charcoal-700 transition-colors"
                      aria-label="Copy response text"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700 font-medium">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-9 h-9 rounded-2xl bg-charcoal-200 text-charcoal-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-5 h-5" />
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex gap-3 items-center text-xs text-charcoal-500 pl-12 py-1">
              <span className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-forest-600 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-forest-600 animate-bounce delay-100" />
                <span className="w-2 h-2 rounded-full bg-forest-600 animate-bounce delay-200" />
              </span>
              <span>Reasoning over real-time atmospheric readings & health mechanisms...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-charcoal-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="ai-chat-input" className="sr-only">
              Ask BreatheWise AI a question about air quality, ventilation, or protective routines
            </label>
            <input
              id="ai-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask a situation-specific question about ${locationName}...`}
              disabled={isTyping}
              className="flex-1 rounded-xl border border-charcoal-200 bg-canvas/40 px-4 py-3 text-xs sm:text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:border-forest-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus-visible:ring-2 focus-visible:ring-forest-600 transition-all disabled:opacity-50"
            />
            <Button
              type="submit"
              variant="primary"
              aria-label="Send question to BreatheWise AI"
              disabled={!input.trim() || isTyping}
              isLoading={isTyping}
              rightIcon={<Send className="w-4 h-4" />}
            >
              Send
            </Button>
          </form>

          <div className="mt-2 flex items-center justify-between text-[11px] text-charcoal-400 px-1">
            <span>BreatheWise AI is an environmental data assistant and does not provide medical diagnoses.</span>
            <span className="hidden sm:inline">Provider: Open-Meteo & Copernicus CAMS</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
