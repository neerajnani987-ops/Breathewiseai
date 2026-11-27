import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, RefreshCw, X, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const VerifyEmailBanner: React.FC = () => {
  const { user, resendVerificationEmail, verifyEmail } = useAuth();
  const { addToast } = useToast();

  const [cooldown, setCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [lastToken, setLastToken] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  if (!user || user.isGuest || user.emailVerified || isDismissed) {
    return null;
  }

  const handleResend = async () => {
    if (cooldown > 0) return;
    setIsResending(true);
    try {
      const demoToken = await resendVerificationEmail();
      if (demoToken) {
        setLastToken(demoToken);
      }
      setCooldown(60);
      addToast({
        type: 'info',
        title: 'Verification Dispatched',
        message: `Fresh verification instructions sent to ${user.email}.`,
      });
    } catch {
      addToast({
        type: 'error',
        title: 'Unable to Resend',
        message: 'Could not dispatch verification email at this time.',
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleSimulateVerification = async () => {
    setIsVerifying(true);
    try {
      // Use token from resend or demo token
      const tokenToVerify = lastToken || 'demo_verify_email_token_active';
      const success = await verifyEmail(tokenToVerify);
      if (success) {
        addToast({
          type: 'success',
          title: 'Email Verified',
          message: 'Your email address has been successfully confirmed!',
        });
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Verification Failed',
        message: 'Could not complete email verification.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Email verification alert"
      className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white px-4 py-2.5 shadow-subtle border-b border-amber-600 animate-slide-up"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-center sm:text-left">
          <div className="p-1.5 rounded-lg bg-black/10 shrink-0">
            <Mail className="w-4 h-4 text-amber-100" />
          </div>
          <span className="font-medium text-amber-50">
            Please verify your email address (
            <strong className="text-white underline">{user.email}</strong>
            ) to enable multi-household synchronization.
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending || cooldown > 0}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors disabled:opacity-60 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
            <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Email'}</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateVerification}
            disabled={isVerifying}
            className="px-3 py-1 rounded-lg bg-white text-amber-900 font-bold hover:bg-amber-50 transition-colors shadow-subtle flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isVerifying ? 'Verifying...' : 'Verify Now (Demo)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg hover:bg-white/10 text-amber-200 hover:text-white transition-colors"
            aria-label="Dismiss email verification banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
