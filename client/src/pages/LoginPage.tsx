import React, { useState } from 'react';
import {
  Wind,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Activity,
  HeartPulse,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Alert } from '../components/common/Alert';
import { AppPage } from '../components/layout/Sidebar';

export interface LoginPageProps {
  onNavigate: (page: AppPage) => void;
  returnTo?: AppPage;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, returnTo = 'dashboard' }) => {
  const { login, loginWithGoogle, continueAsGuest } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both your email address and password.');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password, rememberMe);
      addToast({
        type: 'success',
        title: 'Welcome Back',
        message: 'Successfully signed in to your clean-air companion.',
      });
      onNavigate(returnTo);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithGoogle();
      addToast({
        type: 'success',
        title: 'Google Sign-In Successful',
        message: 'Welcome to BreatheWise AI.',
      });
      onNavigate(returnTo);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to complete Google sign-in.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col md:flex-row rounded-3xl overflow-hidden border border-charcoal-100 shadow-premium bg-white my-4">
      {/* =========================================================================
          LEFT SECTION: BRANDING, VALUE PROPOSITION & TRUST FOUNDATION
          ========================================================================= */}
      <div className="relative flex-1 bg-gradient-to-br from-forest-900 via-forest-800 to-forest-950 p-8 sm:p-12 text-white flex flex-col justify-between overflow-hidden">
        {/* Subtle Atmospheric Grid Background Effect */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]" />
        
        {/* Subtle Glowing Orb Accents */}
        <div className="absolute top-1/4 -left-12 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-0 w-72 h-72 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-white/10 border border-white/20 text-emerald-400 shadow-glow-emerald backdrop-blur-md">
              <Wind className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight text-white">
                  BreatheWise
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  AI
                </span>
              </div>
              <p className="text-xs text-forest-200">Urban Air Quality Assistant</p>
            </div>
          </div>

          <div className="pt-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/20 text-xs font-semibold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Grounded Respiratory Intelligence</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Breathe Better.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                Live Smarter.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-forest-200 leading-relaxed max-w-md">
              Personalized clean-air routines, scientific indoor filtration sizing, and thermal inversion protection tailored for you and your family.
            </p>
          </div>
        </div>

        {/* Center: Interactive Value Proof Card */}
        <div className="relative z-10 my-8 p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md shadow-card space-y-3.5">
          <div className="flex items-center justify-between text-xs text-forest-200">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              Diurnal Inversion Shield
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 font-bold">
              Real-Time
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-forest-950/40 border border-white/5">
              <p className="text-[11px] text-forest-300">Morning Trap</p>
              <p className="text-sm font-bold text-amber-300 mt-0.5">06:00 – 09:30 AM</p>
              <p className="text-[10px] text-forest-200/80">Windows strictly sealed</p>
            </div>
            <div className="p-3 rounded-xl bg-forest-950/40 border border-white/5">
              <p className="text-[11px] text-forest-300">Micro-Aeration</p>
              <p className="text-sm font-bold text-emerald-300 mt-0.5">01:30 – 03:30 PM</p>
              <p className="text-[10px] text-forest-200/80">Solar convective trough</p>
            </div>
          </div>
        </div>

        {/* Bottom Trust Guarantee */}
        <div className="relative z-10 border-t border-white/15 pt-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero-PHI Cryptographic Privacy</span>
          </div>
          <p className="text-[11px] text-forest-300 leading-normal">
            Your respiratory profile and location coordinates are protected with strict multi-tenant isolation. We never sell your personal data.
          </p>
        </div>
      </div>

      {/* =========================================================================
          RIGHT SECTION: SECURE LOGIN FORM
          ========================================================================= */}
      <div className="flex-1 p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-white">
        <div className="max-w-md w-full mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              Welcome back
            </h2>
            <p className="text-xs sm:text-sm text-charcoal-500">
              Sign in to manage your family's clean-air routines and impact.
            </p>
          </div>

          {/* Quick Demo Credentials Bar (For Competition Evaluators & Judges) */}
          <div className="p-3 rounded-2xl bg-canvas border border-charcoal-100 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-charcoal-600">
              <span>Quick Demo Accounts:</span>
              <span className="text-[10px] text-forest-700 font-semibold">1-Click Fill</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickDemoFill('user@breathewise.ai', 'BreatheSafe2026!')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-charcoal-200 text-charcoal-700 font-medium hover:border-forest-500 hover:text-forest-800 transition-colors shadow-subtle"
              >
                Dr. Sarah Chen
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoFill('family@breathewise.ai', 'BreatheSafe2026!')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-charcoal-200 text-charcoal-700 font-medium hover:border-forest-500 hover:text-forest-800 transition-colors shadow-subtle"
              >
                Sharma Family
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoFill('admin@breathewise.ai', 'BreatheAdmin2026!')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-charcoal-200 text-charcoal-700 font-medium hover:border-forest-500 hover:text-forest-800 transition-colors shadow-subtle"
              >
                Admin
              </button>
            </div>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <Alert
              type="error"
              title="Authentication Issue"
              message={errorMessage}
              className="animate-fade-in"
            />
          )}

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              id="login-email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              leftIcon={<Mail className="w-4 h-4 text-charcoal-400" />}
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-charcoal-700 tracking-wide uppercase"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate('forgot-password')}
                  className="text-xs font-semibold text-forest-700 hover:text-forest-900 transition-colors focus:outline-none focus:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full rounded-xl border border-charcoal-200 bg-white py-2.5 pl-10 pr-10 text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20 transition-all shadow-subtle"
                />
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-charcoal-400">
                  <Lock className="w-4 h-4" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-charcoal-400 hover:text-charcoal-700 transition-colors focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Option with Secure Session Semantics */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-forest-700 border-charcoal-300 focus:ring-forest-500 cursor-pointer"
                />
                <span className="text-xs text-charcoal-600 font-medium">
                  Remember me for 30 days
                </span>
              </label>
              <span className="text-[11px] text-charcoal-400">Secure Session</span>
            </div>

            {/* Sign In Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full shadow-card mt-2"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to BreatheWise
            </Button>
          </form>

          {/* Social Auth Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-charcoal-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider">
              <span className="bg-white px-3 text-charcoal-400 font-semibold">
                Or continue with
              </span>
            </div>
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-charcoal-200 bg-white text-charcoal-800 text-sm font-semibold hover:bg-canvas hover:border-charcoal-300 transition-all shadow-subtle disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Continue as Guest option */}
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                continueAsGuest();
                onNavigate('dashboard');
              }}
              className="text-xs text-charcoal-500 hover:text-forest-700 font-semibold underline underline-offset-2 transition-colors"
            >
              Explore without an account (Guest Mode)
            </button>
          </div>

          {/* Footer link to Register */}
          <div className="border-t border-charcoal-100 pt-4 text-center">
            <p className="text-xs text-charcoal-500">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-bold text-forest-700 hover:text-forest-900 transition-colors focus:outline-none focus:underline"
              >
                Sign up for free
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
