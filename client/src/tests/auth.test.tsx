import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { VerifyEmailBanner } from '../components/common/VerifyEmailBanner';
import { AuthService, DEMO_ACCOUNTS } from '../services/authService';

// Mock contexts
const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockLoginWithGoogle = vi.fn();
const mockContinueAsGuest = vi.fn();
const mockForgotPassword = vi.fn();
const mockResetPassword = vi.fn();
const mockVerifyEmail = vi.fn();
const mockResendVerificationEmail = vi.fn();
const mockAddToast = vi.fn();

let mockUser: any = null;

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    token: mockUser ? 'mock_jwt_token' : null,
    isAuthenticated: !!mockUser && !mockUser.isGuest,
    isLoading: false,
    login: mockLogin,
    register: mockRegister,
    loginWithGoogle: mockLoginWithGoogle,
    logout: vi.fn(),
    forgotPassword: mockForgotPassword,
    resetPassword: mockResetPassword,
    verifyEmail: mockVerifyEmail,
    resendVerificationEmail: mockResendVerificationEmail,
    continueAsGuest: mockContinueAsGuest,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    addToast: mockAddToast,
    removeToast: vi.fn(),
    toasts: [],
  }),
}));

describe('BreatheWise AI - Security-First Authentication Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = null;
  });

  // =========================================================================
  // 1. LOGIN PAGE TESTS
  // =========================================================================
  describe('LoginPage Component', () => {
    it('renders split-screen layout with branding and value proposition', () => {
      const handleNavigate = vi.fn();
      render(<LoginPage onNavigate={handleNavigate} />);

      // Left branding section
      expect(screen.getByRole('heading', { name: /Breathe Better.*Live Smarter/i })).toBeDefined();
      expect(screen.getByText(/Zero-PHI Cryptographic Privacy/i)).toBeDefined();
      expect(screen.getByText(/Diurnal Inversion Shield/i)).toBeDefined();

      // Right form section
      expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeDefined();
      expect(screen.getByLabelText(/Email Address/i)).toBeDefined();
      expect(screen.getByLabelText(/^Password/i)).toBeDefined();
      expect(screen.getByText(/Remember me for 30 days/i)).toBeDefined();
    });

    it('toggles password visibility when eye button is clicked', () => {
      render(<LoginPage onNavigate={vi.fn()} />);

      const passwordInput = screen.getByLabelText(/^Password/i) as HTMLInputElement;
      expect(passwordInput.type).toBe('password');

      const toggleButton = screen.getByRole('button', { name: /show password/i });
      fireEvent.click(toggleButton);
      expect(passwordInput.type).toBe('text');

      const hideButton = screen.getByRole('button', { name: /hide password/i });
      fireEvent.click(hideButton);
      expect(passwordInput.type).toBe('password');
    });

    it('fills credentials when quick-demo buttons are clicked', () => {
      render(<LoginPage onNavigate={vi.fn()} />);

      const demoButton = screen.getByRole('button', { name: /Dr\. Sarah Chen/i });
      fireEvent.click(demoButton);

      const emailInput = screen.getByLabelText(/Email Address/i) as HTMLInputElement;
      const passwordInput = screen.getByLabelText(/^Password/i) as HTMLInputElement;

      expect(emailInput.value).toBe('user@breathewise.ai');
      expect(passwordInput.value).toBe('BreatheSafe2026!');
    });

    it('handles guest flow and navigation', () => {
      const handleNavigate = vi.fn();
      render(<LoginPage onNavigate={handleNavigate} />);

      const guestButton = screen.getByRole('button', { name: /Explore without an account/i });
      fireEvent.click(guestButton);

      expect(mockContinueAsGuest).toHaveBeenCalledTimes(1);
      expect(handleNavigate).toHaveBeenCalledWith('dashboard');
    });

    it('submits login form and triggers navigation', async () => {
      mockLogin.mockResolvedValueOnce(undefined);
      const handleNavigate = vi.fn();

      render(<LoginPage onNavigate={handleNavigate} returnTo="daily-planner" />);

      const emailInput = screen.getByLabelText(/Email Address/i);
      const passwordInput = screen.getByLabelText(/^Password/i);
      const submitButton = screen.getByRole('button', { name: /Sign In to BreatheWise/i });

      fireEvent.change(emailInput, { target: { value: 'user@breathewise.ai' } });
      fireEvent.change(passwordInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('user@breathewise.ai', 'BreatheSafe2026!', false);
        expect(handleNavigate).toHaveBeenCalledWith('daily-planner');
      });
    });

    it('displays friendly error message when login fails with invalid credentials', async () => {
      mockLogin.mockRejectedValueOnce(
        new Error('The email or password entered is incorrect. Please verify your credentials and try again.')
      );

      render(<LoginPage onNavigate={vi.fn()} />);

      const emailInput = screen.getByLabelText(/Email Address/i);
      const passwordInput = screen.getByLabelText(/^Password/i);
      const submitButton = screen.getByRole('button', { name: /Sign In to BreatheWise/i });

      fireEvent.change(emailInput, { target: { value: 'unknown@breathewise.ai' } });
      fireEvent.change(passwordInput, { target: { value: 'WrongPass123!' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/The email or password entered is incorrect/i)).toBeDefined();
      });
    });
  });

  // =========================================================================
  // 2. REGISTER PAGE TESTS
  // =========================================================================
  describe('RegisterPage Component', () => {
    it('renders split-screen registration layout with community proof', () => {
      render(<RegisterPage onNavigate={vi.fn()} />);

      // Left branding
      expect(screen.getByRole('heading', { name: /Join the Clean Air.*Collective/i })).toBeDefined();
      expect(screen.getByText(/Family Household Hubs/i)).toBeDefined();

      // Right form
      expect(screen.getByRole('heading', { name: /Create your account/i })).toBeDefined();
      expect(screen.getByLabelText(/Full Name/i)).toBeDefined();
      expect(screen.getByLabelText(/Email Address/i)).toBeDefined();
      expect(screen.getByLabelText(/^Password/i)).toBeDefined();
      expect(screen.getByLabelText(/Confirm Password/i)).toBeDefined();
    });

    it('updates password strength indicator dynamically', () => {
      render(<RegisterPage onNavigate={vi.fn()} />);

      const passwordInput = screen.getByLabelText(/^Password/i);

      // Weak password
      fireEvent.change(passwordInput, { target: { value: 'short' } });
      expect(screen.getByText(/Weak/i)).toBeDefined();

      // Stronger password
      fireEvent.change(passwordInput, { target: { value: 'BreatheSafe2026!' } });
      expect(screen.getByText(/Strong/i)).toBeDefined();
    });

    it('validates password match before submission', async () => {
      render(<RegisterPage onNavigate={vi.fn()} />);

      const nameInput = screen.getByLabelText(/Full Name/i);
      const emailInput = screen.getByLabelText(/Email Address/i);
      const passwordInput = screen.getByLabelText(/^Password/i);
      const confirmInput = screen.getByLabelText(/Confirm Password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      const submitButton = screen.getByRole('button', { name: /Create Account/i });

      fireEvent.change(nameInput, { target: { value: 'Jane Citizen' } });
      fireEvent.change(emailInput, { target: { value: 'jane@breathewise.ai' } });
      fireEvent.change(passwordInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.change(confirmInput, { target: { value: 'MismatchPassword!' } });
      fireEvent.click(termsCheckbox);
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Passwords do not match/i)).toBeDefined();
        expect(mockRegister).not.toHaveBeenCalled();
      });
    });

    it('submits registration successfully when valid', async () => {
      mockRegister.mockResolvedValueOnce(undefined);
      const handleNavigate = vi.fn();

      render(<RegisterPage onNavigate={handleNavigate} />);

      const nameInput = screen.getByLabelText(/Full Name/i);
      const emailInput = screen.getByLabelText(/Email Address/i);
      const passwordInput = screen.getByLabelText(/^Password/i);
      const confirmInput = screen.getByLabelText(/Confirm Password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      const submitButton = screen.getByRole('button', { name: /Create Account/i });

      fireEvent.change(nameInput, { target: { value: 'Jane Citizen' } });
      fireEvent.change(emailInput, { target: { value: 'jane@breathewise.ai' } });
      fireEvent.change(passwordInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.change(confirmInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.click(termsCheckbox);
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith('Jane Citizen', 'jane@breathewise.ai', 'BreatheSafe2026!');
        expect(handleNavigate).toHaveBeenCalledWith('dashboard');
      });
    });

    it('displays error message when registration fails due to duplicate email', async () => {
      mockRegister.mockRejectedValueOnce(
        new Error('An account with this email address already exists. Please sign in or use another email.')
      );

      render(<RegisterPage onNavigate={vi.fn()} />);

      const nameInput = screen.getByLabelText(/Full Name/i);
      const emailInput = screen.getByLabelText(/Email Address/i);
      const passwordInput = screen.getByLabelText(/^Password/i);
      const confirmInput = screen.getByLabelText(/Confirm Password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      const submitButton = screen.getByRole('button', { name: /Create Account/i });

      fireEvent.change(nameInput, { target: { value: 'Duplicate User' } });
      fireEvent.change(emailInput, { target: { value: 'user@breathewise.ai' } });
      fireEvent.change(passwordInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.change(confirmInput, { target: { value: 'BreatheSafe2026!' } });
      fireEvent.click(termsCheckbox);
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/An account with this email address already exists/i)).toBeDefined();
      });
    });
  });

  // =========================================================================
  // 3. FORGOT PASSWORD & RESET PASSWORD TESTS
  // =========================================================================
  describe('ForgotPasswordPage Component', () => {
    it('renders recovery instructions and dispatches reset request', async () => {
      mockForgotPassword.mockResolvedValueOnce({
        maskedEmail: 'u***@breathewise.ai',
        demoResetToken: 'demo_token_123',
      });

      render(<ForgotPasswordPage onNavigate={vi.fn()} />);

      expect(screen.getByRole('heading', { name: /Forgot password\?/i })).toBeDefined();
      const emailInput = screen.getByLabelText(/Registered Email Address/i);
      const submitButton = screen.getByRole('button', { name: /Send Reset Instructions/i });

      fireEvent.change(emailInput, { target: { value: 'user@breathewise.ai' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockForgotPassword).toHaveBeenCalledWith('user@breathewise.ai');
        expect(screen.getByText(/Check your inbox/i)).toBeDefined();
        expect(screen.getByText(/u\*\*\*@breathewise\.ai/i)).toBeDefined();
      });
    });
  });

  describe('ResetPasswordPage Component', () => {
    it('enforces password criteria checklist and submits new password', async () => {
      mockResetPassword.mockResolvedValueOnce(undefined);
      const handleNavigate = vi.fn();

      render(<ResetPasswordPage onNavigate={handleNavigate} resetToken="valid_token_xyz" />);

      expect(screen.getByRole('heading', { name: /Set New Password/i })).toBeDefined();
      const newPasswordInput = screen.getByLabelText(/^New Password/i);
      const confirmInput = screen.getByLabelText(/Confirm New Password/i);
      const submitButton = screen.getByRole('button', { name: /Save New Password/i });

      fireEvent.change(newPasswordInput, { target: { value: 'FreshSecure2026!' } });
      fireEvent.change(confirmInput, { target: { value: 'FreshSecure2026!' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockResetPassword).toHaveBeenCalledWith('valid_token_xyz', 'FreshSecure2026!');
        expect(screen.getByText(/Password Changed Successfully/i)).toBeDefined();
      });
    });
  });

  // =========================================================================
  // 4. VERIFY EMAIL BANNER TESTS
  // =========================================================================
  describe('VerifyEmailBanner Component', () => {
    it('does not render when user is verified or guest', () => {
      mockUser = { id: 'u1', email: 'user@breathewise.ai', emailVerified: true, role: 'user' };
      const { rerender } = render(<VerifyEmailBanner />);
      expect(screen.queryByText(/Please verify your email address/i)).toBeNull();

      mockUser = { id: 'g1', email: 'guest@breathewise.ai', isGuest: true, emailVerified: false };
      rerender(<VerifyEmailBanner />);
      expect(screen.queryByText(/Please verify your email address/i)).toBeNull();
    });

    it('renders for unverified user and triggers 1-click verification', async () => {
      mockUser = { id: 'u1', email: 'unverified@breathewise.ai', emailVerified: false, role: 'user' };
      mockVerifyEmail.mockResolvedValueOnce(true);

      render(<VerifyEmailBanner />);

      expect(screen.getByText(/Please verify your email address/i)).toBeDefined();

      const verifyButton = screen.getByRole('button', { name: /Verify Now \(Demo\)/i });
      fireEvent.click(verifyButton);

      await waitFor(() => {
        expect(mockVerifyEmail).toHaveBeenCalled();
      });
    });
  });

  // =========================================================================
  // 5. FIREBASE ERROR FORMATTING & VALIDATION UTILITIES
  // =========================================================================
  describe('5. Firebase Error Formatting, Email & Password Validation Utilities', () => {
    it('correctly maps Firebase error codes to user-friendly messages', () => {
      expect(AuthService.formatAuthError({ code: 'auth/email-already-in-use' }).message).toContain(
        'already exists'
      );
      expect(AuthService.formatAuthError({ code: 'auth/invalid-email' }).message).toContain(
        'valid email address'
      );
      expect(AuthService.formatAuthError({ code: 'auth/weak-password' }).message).toContain(
        'Password is too weak'
      );
      expect(AuthService.formatAuthError({ code: 'auth/user-not-found' }).message).toContain(
        'No account found'
      );
      expect(AuthService.formatAuthError({ code: 'auth/wrong-password' }).message).toContain(
        'email or password entered is incorrect'
      );
      expect(AuthService.formatAuthError({ code: 'auth/network-request-failed' }).message).toContain(
        'Network connection failure'
      );
    });

    it('validates email syntax according to RFC pattern', () => {
      expect(AuthService.isValidEmail('valid.user@breathewise.ai')).toBe(true);
      expect(AuthService.isValidEmail('invalid-email')).toBe(false);
      expect(AuthService.isValidEmail('')).toBe(false);
    });

    it('enforces secure password complexity rules', () => {
      expect(AuthService.validatePassword('short').valid).toBe(false);
      expect(AuthService.validatePassword('nocapitals123!').valid).toBe(false);
      expect(AuthService.validatePassword('NOLOWERCASE123!').valid).toBe(false);
      expect(AuthService.validatePassword('NoDigitsHere!#').valid).toBe(false);
      expect(AuthService.validatePassword('NoSpecialSymbols123').valid).toBe(false);
      expect(AuthService.validatePassword('BreatheSafe2026!#').valid).toBe(true);
    });

    it('preserves all three pre-seeded demo accounts', () => {
      expect(DEMO_ACCOUNTS['user@breathewise.ai']).toBeDefined();
      expect(DEMO_ACCOUNTS['family@breathewise.ai']).toBeDefined();
      expect(DEMO_ACCOUNTS['admin@breathewise.ai']).toBeDefined();
    });
  });
});
