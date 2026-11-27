import React, { useState } from 'react';
import {
  Wind,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Alert } from '../components/common/Alert';
import { AppPage } from '../components/layout/Sidebar';

export interface RegisterPageProps {
  onNavigate: (page: AppPage) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate }) => {
  const { register, loginWithGoogle } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live Password Strength Calculation
  const hasMinLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const strengthScore = [hasMinLength, hasUpperCase, hasLowerCase, hasNumber, hasSpecial].filter(Boolean).length;
  const getStrengthLabel = () => {
    if (strengthScore <= 2) return { text: 'Weak', color: 'bg-red-500', textColor: 'text-red-600' };
    if (strengthScore <= 4) return { text: 'Moderate', color: 'bg-amber-500', textColor: 'text-amber-600' };
    return { text: 'Strong', color: 'bg-emerald-500', textColor: 'text-emerald-600' };
  };
  const strengthInfo = getStrengthLabel();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!termsAccepted) {
      setErrorMessage('You must agree to the Terms of Service and Privacy Policy to continue.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify both inputs.');
      return;
    }

    if (strengthScore < 4) {
      setErrorMessage('Please create a stronger password with uppercase, lowercase, numbers, and symbols.');
      return;
    }

    setIsLoading(true);
    try {
      await register(name, email, password);
      addToast({
        type: 'success',
        title: 'Account Created',
        message: 'Welcome to BreatheWise AI! Please check your email to verify your address.',
      });
      onNavigate('dashboard');
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithGoogle();
      addToast({
        type: 'success',
        title: 'Google Sign-Up Successful',
        message: 'Welcome to the BreatheWise clean-air collective.',
      });
      onNavigate('dashboard');
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to register via Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col md:flex-row rounded-3xl overflow-hidden border border-charcoal-100 shadow-premium bg-white my-4">
      {/* =========================================================================
          LEFT SECTION: JOIN THE COLLECTIVE & COMMUNITY PROOF
          ========================================================================= */}
      <div className="relative flex-1 bg-gradient-to-br from-forest-900 via-forest-800 to-forest-950 p-8 sm:p-12 text-white flex flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="absolute top-1/3 -right-12 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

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
              <span>Public Health Defense</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Join the Clean Air{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                Collective.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-forest-200 leading-relaxed max-w-md">
              Empower your household with scientifically grounded smog defense, clean air CADR sizing, and shared neighborhood resilience.
            </p>
          </div>
        </div>

        {/* Center: Community Proof Pillars */}
        <div className="relative z-10 my-8 space-y-3">
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md flex items-center gap-3.5">
            <div className="p-2 rounded-xl bg-emerald-400/20 text-emerald-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Family Household Hubs</p>
              <p className="text-[11px] text-forest-200">Connect family members with 6-character invitation codes.</p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md flex items-center gap-3.5">
            <div className="p-2 rounded-xl bg-emerald-400/20 text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Verified DEFRA Carbon Accounting</p>
              <p className="text-[11px] text-forest-200">Every sustainable commute shift calculates verified emissions avoided.</p>
            </div>
          </div>
        </div>

        {/* Bottom Guarantee */}
        <div className="relative z-10 border-t border-white/15 pt-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero-PHI Guarantee</span>
          </div>
          <p className="text-[11px] text-forest-300 leading-normal">
            We store zero medical diagnoses. Vulnerability indicators are stored as general behavioral flags only.
          </p>
        </div>
      </div>

      {/* =========================================================================
          RIGHT SECTION: REGISTRATION FORM
          ========================================================================= */}
      <div className="flex-1 p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-white">
        <div className="max-w-md w-full mx-auto space-y-5">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              Create your account
            </h2>
            <p className="text-xs sm:text-sm text-charcoal-500">
              Free access to live atmospheric intelligence & indoor air guides.
            </p>
          </div>

          {errorMessage && (
            <Alert
              type="error"
              title="Registration Notice"
              message={errorMessage}
              className="animate-fade-in"
            />
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Input
              label="Full Name"
              type="text"
              id="register-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Sarah Chen"
              leftIcon={<User className="w-4 h-4 text-charcoal-400" />}
            />

            <Input
              label="Email Address"
              type="email"
              id="register-email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              leftIcon={<Mail className="w-4 h-4 text-charcoal-400" />}
            />

            {/* Password with Show/Hide */}
            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold text-charcoal-700 mb-1 tracking-wide uppercase"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters with symbol"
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

              {/* Password Strength Meter */}
              {password.length > 0 && (
                <div className="mt-2 space-y-1.5 animate-fade-in">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-charcoal-500 font-medium">Strength:</span>
                    <span className={`font-bold ${strengthInfo.textColor}`}>
                      {strengthInfo.text}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-charcoal-100 rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full transition-all duration-300 ${strengthInfo.color}`}
                      style={{ width: `${(strengthScore / 5) * 100}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-charcoal-500 pt-0.5">
                    <span className={hasMinLength ? 'text-emerald-700 font-bold' : ''}>
                      {hasMinLength ? '✓' : '•'} 8+ chars
                    </span>
                    <span className={hasUpperCase ? 'text-emerald-700 font-bold' : ''}>
                      {hasUpperCase ? '✓' : '•'} Uppercase
                    </span>
                    <span className={hasNumber ? 'text-emerald-700 font-bold' : ''}>
                      {hasNumber ? '✓' : '•'} Number
                    </span>
                    <span className={hasSpecial ? 'text-emerald-700 font-bold' : ''}>
                      {hasSpecial ? '✓' : '•'} Symbol
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold text-charcoal-700 mb-1 tracking-wide uppercase"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="block w-full rounded-xl border border-charcoal-200 bg-white py-2.5 pl-10 pr-10 text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20 transition-all shadow-subtle"
                />
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-charcoal-400">
                  <Lock className="w-4 h-4" />
                </div>
                {confirmPassword.length > 0 && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none">
                    {passwordsMatch ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Terms of Service Acceptance */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-forest-700 border-charcoal-300 focus:ring-forest-500 cursor-pointer"
                />
                <span className="text-xs text-charcoal-600 leading-snug">
                  I agree to the{' '}
                  <span className="font-semibold text-forest-800 underline">Terms of Service</span> and{' '}
                  <span className="font-semibold text-forest-800 underline">Privacy Policy</span>.
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full shadow-card mt-3"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create Account
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-charcoal-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider">
              <span className="bg-white px-3 text-charcoal-400 font-semibold">
                Or sign up with
              </span>
            </div>
          </div>

          {/* Google Button */}
          <button
            type="button"
            onClick={handleGoogleSignUp}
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
            <span>Sign up with Google</span>
          </button>

          {/* Link to Login */}
          <div className="border-t border-charcoal-100 pt-4 text-center">
            <p className="text-xs text-charcoal-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-bold text-forest-700 hover:text-forest-900 transition-colors focus:outline-none focus:underline"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
