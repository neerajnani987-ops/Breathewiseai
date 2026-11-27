import { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import {
  RegisterSchema,
  LoginSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  VerifyEmailSchema,
  GoogleAuthSchema,
} from '../schemas/auth.schema.js';

export class AuthController {
  /**
   * POST /api/v1/auth/register
   */
  public async register(req: Request, res: Response): Promise<void> {
    const parseResult = RegisterSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid registration input.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { name, email, password } = parseResult.data;
      const { user, token } = await authService.register(name, email, password);

      res.status(201).json({
        success: true,
        data: {
          user,
          token,
          message: 'Registration successful. Please verify your email address.',
        },
      });
    } catch (err: any) {
      const statusCode = err.message.includes('EMAIL_ALREADY_EXISTS') ? 409 : 500;
      res.status(statusCode).json({
        success: false,
        error: {
          code: err.message.includes('EMAIL_ALREADY_EXISTS') ? 'EMAIL_ALREADY_EXISTS' : 'SERVER_ERROR',
          message: err.message.replace(/^[A-Z_]+:\s*/, ''),
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/login
   */
  public async login(req: Request, res: Response): Promise<void> {
    const parseResult = LoginSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid login credentials format.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { email, password, rememberMe } = parseResult.data;
      const { user, token } = await authService.login(email, password);

      res.status(200).json({
        success: true,
        data: {
          user,
          token,
          rememberMe,
          message: 'Authentication successful.',
        },
      });
    } catch (err: any) {
      const isLocked = err.message.includes('ACCOUNT_LOCKED');
      const statusCode = isLocked ? 423 : 401; // 423 Locked or 401 Unauthorized
      res.status(statusCode).json({
        success: false,
        error: {
          code: isLocked ? 'ACCOUNT_LOCKED' : 'INVALID_CREDENTIALS',
          message: err.message.replace(/^[A-Z_]+:\s*/, ''),
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  public async logout(req: Request, res: Response): Promise<void> {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1]?.trim() : '';

    if (token) {
      await authService.logout(token);
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'Successfully logged out. Session token has been revoked.',
      },
    });
  }

  /**
   * POST /api/v1/auth/forgot-password
   */
  public async forgotPassword(req: Request, res: Response): Promise<void> {
    const parseResult = ForgotPasswordSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Valid email address is required.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { email } = parseResult.data;
      const result = await authService.requestPasswordReset(email);

      res.status(200).json({
        success: true,
        data: {
          message: `If an account with this email exists, password reset instructions have been dispatched.`,
          maskedEmail: result.maskedEmail,
          // Included for test/demo ease
          demoResetToken: result.resetToken,
        },
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Unable to process password reset request at this time.',
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/reset-password
   */
  public async resetPassword(req: Request, res: Response): Promise<void> {
    const parseResult = ResetPasswordSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid reset token or new password format.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { token, newPassword } = parseResult.data;
      await authService.resetPassword(token, newPassword);

      res.status(200).json({
        success: true,
        data: {
          message: 'Password has been successfully updated. Please sign in with your new credentials.',
        },
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_RESET_TOKEN',
          message: err.message.replace(/^[A-Z_]+:\s*/, ''),
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/verify-email
   */
  public async verifyEmail(req: Request, res: Response): Promise<void> {
    const parseResult = VerifyEmailSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Verification token is required.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { token } = parseResult.data;
      const result = await authService.verifyEmail(token);

      res.status(200).json({
        success: true,
        data: {
          verified: result.verified,
          email: result.email,
          message: 'Email address has been successfully verified.',
        },
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_VERIFICATION_TOKEN',
          message: err.message.replace(/^[A-Z_]+:\s*/, ''),
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/resend-verification
   */
  public async resendVerification(req: Request, res: Response): Promise<void> {
    if (!req.user || req.user.isGuest) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'You must be signed in to resend email verification.',
        },
      });
      return;
    }

    try {
      const result = await authService.resendVerification(req.user.uid);
      res.status(200).json({
        success: true,
        data: {
          sent: result.sent,
          demoVerificationToken: result.token,
          message: result.sent
            ? 'A fresh email verification link has been dispatched.'
            : 'Email address is already verified.',
        },
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VERIFICATION_ERROR',
          message: err.message.replace(/^[A-Z_]+:\s*/, ''),
        },
      });
    }
  }

  /**
   * POST /api/v1/auth/google
   */
  public async googleAuth(req: Request, res: Response): Promise<void> {
    const parseResult = GoogleAuthSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid Google authentication payload.',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    try {
      const { googleId, email, name, photoURL } = parseResult.data;
      const { user, token } = await authService.authenticateGoogle(googleId, email, name, photoURL);

      res.status(200).json({
        success: true,
        data: {
          user,
          token,
          message: 'Google authentication successful.',
        },
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: {
          code: 'AUTH_ERROR',
          message: 'Unable to complete Google sign in.',
        },
      });
    }
  }

  /**
   * GET /api/v1/auth/me
   */
  public async getMe(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid authentication token.',
        },
      });
      return;
    }

    const user = authService.getUserById(req.user.uid);

    if (!user) {
      // If user is from legacy token or mock
      res.status(200).json({
        success: true,
        data: {
          user: {
            id: req.user.uid,
            email: req.user.email || 'user@breathewise.ai',
            name: req.user.uid.replace(/_/g, ' '),
            role: req.user.role || 'user',
            emailVerified: true,
            ecoScore: 680,
            vulnerabilityGroup: 'General Adult',
          },
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  }
}

export const authController = new AuthController();
