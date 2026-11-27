import React, { useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Alert } from '../components/common/Alert';
import { AppPage } from '../components/layout/Sidebar';

export interface ResetPasswordPageProps {
  onNavigate: (page: AppPage) => void;
  resetToken?: string;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({
  onNavigate,
  resetToken = 'demo_reset_token_active',
}) => {
  const { resetPassword } = useAuth();
  const { addToast } = useToast();

  const [tokenInput, setTokenInput] = useState(resetToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Live password validation
  const hasMinLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!tokenInput.trim()) {
      setErrorMessage('Missing password reset token.');
      return;
    }

    if (!passwordsMatch) {
      setErrorMessage('Passwords do not match. Please verify both fields.');
      return;
    }

    if (!hasMinLength || !hasUpperCase || !hasNumber || !hasSpecial) {
      setErrorMessage('Password must be 8+ characters and contain uppercase, numbers, and symbols.');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword(tokenInput, newPassword);
      setIsSuccess(true);
      addToast({
        type: 'success',
        title: 'Password Updated',
        message: 'Your account password has been successfully reset.',
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Password reset failed. The link may have expired.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-charcoal-100 shadow-premium p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-forest-50 text-forest-800 border border-forest-100 shadow-subtle">
            <Lock className="w-6 h-6 text-forest-700" />
          </div>
          <h1 className="text-2xl font-extrabold text-charcoal-900 tracking-tight">
            {isSuccess ? 'Password Reset Complete' : 'Set New Password'}
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-500">
            {isSuccess
              ? 'Your credentials have been securely updated. You can now sign in.'
              : 'Choose a strong, unique password to secure your clean-air dashboard.'}
          </p>
        </div>

        {errorMessage && (
          <Alert type="error" title="Notice" message={errorMessage} className="animate-fade-in" />
        )}

        {!isSuccess ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Optional visible token input if user came with raw token */}
            <div>
              <label
                htmlFor="reset-token"
                className="block text-xs font-semibold text-charcoal-700 mb-1 tracking-wide uppercase"
              >
                Security Reset Token
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste token or link code"
                className="block w-full rounded-xl border border-charcoal-200 bg-canvas py-2 px-3.5 text-xs font-mono text-charcoal-700 focus:border-forest-600 focus:outline-none"
              />
            </div>

            {/* New Password */}
            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-charcoal-700 mb-1 tracking-wide uppercase"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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

              {/* Requirement Checkpoints */}
              <div className="grid grid-cols-2 gap-1 text-[11px] text-charcoal-500 pt-2">
                <span className={hasMinLength ? 'text-emerald-700 font-bold' : ''}>
                  {hasMinLength ? '✓' : '•'} 8+ characters
                </span>
                <span className={hasUpperCase ? 'text-emerald-700 font-bold' : ''}>
                  {hasUpperCase ? '✓' : '•'} 1+ uppercase letter
                </span>
                <span className={hasNumber ? 'text-emerald-700 font-bold' : ''}>
                  {hasNumber ? '✓' : '•'} 1+ digit
                </span>
                <span className={hasSpecial ? 'text-emerald-700 font-bold' : ''}>
                  {hasSpecial ? '✓' : '•'} 1+ symbol
                </span>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-semibold text-charcoal-700 mb-1 tracking-wide uppercase"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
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

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full shadow-card mt-2"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Save New Password
            </Button>
          </form>
        ) : (
          <div className="space-y-4 animate-fade-in text-center">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-bold text-sm text-emerald-800">Password Changed Successfully</p>
              <p className="text-[11px] text-emerald-700">
                All prior sessions have been revoked. Please sign in with your updated credentials.
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => onNavigate('login')}
              className="w-full shadow-card"
            >
              Sign In to Your Account
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
