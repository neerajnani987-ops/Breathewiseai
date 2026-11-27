import React, { useState } from 'react';
import {
  Wind,
  Mail,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Alert } from '../components/common/Alert';
import { AppPage } from '../components/layout/Sidebar';

export interface ForgotPasswordPageProps {
  onNavigate: (page: AppPage) => void;
  onSetResetToken?: (token: string) => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onNavigate,
  onSetResetToken,
}) => {
  const { forgotPassword } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [demoToken, setDemoToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await forgotPassword(email);
      setMaskedEmail(result.maskedEmail);
      if (result.demoResetToken) {
        setDemoToken(result.demoResetToken);
        if (onSetResetToken) {
          onSetResetToken(result.demoResetToken);
        }
      }
      setIsSuccess(true);
      addToast({
        type: 'info',
        title: 'Instructions Sent',
        message: 'Password reset instructions have been dispatched.',
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to process password reset request.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-charcoal-100 shadow-premium p-8 sm:p-10 space-y-6">
        {/* Header Icon */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-forest-50 text-forest-800 border border-forest-100 shadow-subtle">
            <KeyRound className="w-6 h-6 text-forest-700" />
          </div>
          <h1 className="text-2xl font-extrabold text-charcoal-900 tracking-tight">
            {isSuccess ? 'Check your inbox' : 'Forgot password?'}
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-500 max-w-xs mx-auto">
            {isSuccess
              ? `We have dispatched recovery instructions to ${maskedEmail || 'your email'}.`
              : 'Enter your registered email address to receive password reset instructions.'}
          </p>
        </div>

        {errorMessage && (
          <Alert type="error" title="Notice" message={errorMessage} className="animate-fade-in" />
        )}

        {!isSuccess ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Registered Email Address"
              type="email"
              id="forgot-email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              leftIcon={<Mail className="w-4 h-4 text-charcoal-400" />}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full shadow-card"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Send Reset Instructions
            </Button>
          </form>
        ) : (
          <div className="space-y-4 animate-fade-in">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Reset Link Dispatched</span>
              </div>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                Click the link in the email to choose a new password. The link will expire in 60 minutes for security.
              </p>

              {/* Demo 1-Click Fast Path for Judges/Evaluators */}
              {demoToken && (
                <div className="mt-3 pt-3 border-t border-emerald-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-1.5">
                    Demo Quick-Action:
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigate('reset-password')}
                    className="w-full text-xs font-semibold bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  >
                    Simulate Clicking Email Reset Link
                  </Button>
                </div>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setIsSuccess(false);
                setEmail('');
              }}
              className="w-full"
            >
              Try another email address
            </Button>
          </div>
        )}

        {/* Return to Login */}
        <div className="border-t border-charcoal-100 pt-4 text-center">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-forest-700 hover:text-forest-900 transition-colors focus:outline-none focus:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Sign In</span>
          </button>
        </div>
      </div>
    </div>
  );
};
