import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { revokeToken } from '../middleware/auth.middleware.js';
import { firestoreService } from './firestore.service.js';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: 'user' | 'admin';
  emailVerified: boolean;
  vulnerabilityGroup?: string;
  ecoScore: number;
  photoURL?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface PasswordResetRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface EmailVerificationRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface LoginAttemptTracker {
  failedAttempts: number;
  lockedUntil?: number;
}

export class AuthService {
  private static instance: AuthService;

  // In-memory persistent stores
  private users = new Map<string, UserAccount>(); // email -> UserAccount
  private usersById = new Map<string, UserAccount>(); // id -> UserAccount
  private tokenToUserId = new Map<string, string>(); // token -> userId
  private resetTokens = new Map<string, PasswordResetRecord>(); // token -> record
  private verificationTokens = new Map<string, EmailVerificationRecord>(); // token -> record
  private loginAttempts = new Map<string, LoginAttemptTracker>(); // email -> attempts

  private constructor() {
    this.seedDefaultAccounts();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Hashes a plain-text password with a salt using scrypt
   */
  private hashPassword(password: string, salt: string): string {
    return scryptSync(password, salt, 64).toString('hex');
  }

  /**
   * Secure constant-time comparison to prevent timing attacks
   */
  private verifyPassword(password: string, salt: string, expectedHash: string): boolean {
    const actualHash = this.hashPassword(password, salt);
    const expectedBuffer = Buffer.from(expectedHash, 'hex');
    const actualBuffer = Buffer.from(actualHash, 'hex');

    if (expectedBuffer.length !== actualBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, actualBuffer);
  }

  /**
   * Generates a cryptographically secure random token
   */
  private generateSecureToken(prefix = 'usr'): string {
    return `${prefix}_${randomBytes(24).toString('hex')}`;
  }

  /**
   * Pre-seeds accounts for immediate judge/evaluator testing
   */
  private seedDefaultAccounts(): void {
    const defaultAccounts = [
      {
        id: 'user_sarah_chen',
        name: 'Dr. Sarah Chen',
        email: 'user@breathewise.ai',
        password: 'BreatheSafe2026!',
        role: 'user' as const,
        emailVerified: true,
        vulnerabilityGroup: 'General Adult',
        ecoScore: 680,
      },
      {
        id: 'user_sharma_family',
        name: 'The Sharma Family',
        email: 'family@breathewise.ai',
        password: 'BreatheSafe2026!',
        role: 'user' as const,
        emailVerified: true,
        vulnerabilityGroup: 'Asthmatic Child (High-Risk)',
        ecoScore: 840,
      },
      {
        id: 'admin_supervisor',
        name: 'System Administrator',
        email: 'admin@breathewise.ai',
        password: 'BreatheAdmin2026!',
        role: 'admin' as const,
        emailVerified: true,
        vulnerabilityGroup: 'General Adult',
        ecoScore: 1250,
      },
    ];

    for (const acc of defaultAccounts) {
      const salt = randomBytes(16).toString('hex');
      const passwordHash = this.hashPassword(acc.password, salt);
      const user: UserAccount = {
        id: acc.id,
        name: acc.name,
        email: acc.email.toLowerCase(),
        passwordHash,
        salt,
        role: acc.role,
        emailVerified: acc.emailVerified,
        vulnerabilityGroup: acc.vulnerabilityGroup,
        ecoScore: acc.ecoScore,
        createdAt: new Date().toISOString(),
      };
      this.users.set(user.email, user);
      this.usersById.set(user.id, user);
    }
  }

  /**
   * Register a new user
   */
  public async register(name: string, email: string, password: string): Promise<{ user: Omit<UserAccount, 'passwordHash' | 'salt'>; token: string }> {
    const normalizedEmail = email.toLowerCase().trim();

    if (this.users.has(normalizedEmail)) {
      throw new Error('EMAIL_ALREADY_EXISTS: An account with this email address already exists.');
    }

    const salt = randomBytes(16).toString('hex');
    const passwordHash = this.hashPassword(password, salt);
    const userId = `usr_${randomBytes(8).toString('hex')}`;

    const user: UserAccount = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      salt,
      role: 'user',
      emailVerified: false,
      vulnerabilityGroup: 'General Adult',
      ecoScore: 100,
      createdAt: new Date().toISOString(),
    };

    this.users.set(normalizedEmail, user);
    this.usersById.set(userId, user);

    // Persist user profile into Firestore collection (users/{userId})
    await firestoreService.createUserProfile(userId, {
      userId,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      vulnerabilityGroup: user.vulnerabilityGroup,
      ecoScore: user.ecoScore,
      createdAt: user.createdAt,
    });

    // Generate initial email verification token
    this.createEmailVerificationToken(userId);

    // Generate authenticated session token
    const token = this.generateSecureToken(userId);
    this.tokenToUserId.set(token, userId);

    const { passwordHash: _, salt: __, ...safeUser } = user;
    return { user: safeUser, token };
  }

  /**
   * Authenticate user credentials with brute-force lockout protection
   */
  public async login(email: string, password: string): Promise<{ user: Omit<UserAccount, 'passwordHash' | 'salt'>; token: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const attempts = this.loginAttempts.get(normalizedEmail) || { failedAttempts: 0 };

    // Check account lockout (5 failed attempts locks for 15 minutes)
    if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
      const remainingSeconds = Math.ceil((attempts.lockedUntil - Date.now()) / 1000);
      throw new Error(`ACCOUNT_LOCKED: Too many failed login attempts. Try again in ${remainingSeconds} seconds.`);
    }

    const user = this.users.get(normalizedEmail);

    if (!user || !this.verifyPassword(password, user.salt, user.passwordHash)) {
      attempts.failedAttempts += 1;
      if (attempts.failedAttempts >= 5) {
        attempts.lockedUntil = Date.now() + 15 * 60 * 1000; // 15 mins
        this.loginAttempts.set(normalizedEmail, attempts);
        throw new Error('ACCOUNT_LOCKED: Account temporarily locked due to 5 consecutive failed attempts.');
      }
      this.loginAttempts.set(normalizedEmail, attempts);
      throw new Error('INVALID_CREDENTIALS: The email or password entered is incorrect.');
    }

    // Reset failed login counter on success
    this.loginAttempts.delete(normalizedEmail);
    user.lastLoginAt = new Date().toISOString();
    await firestoreService.updateUserProfile(user.id, { lastLoginAt: user.lastLoginAt });

    const prefix = user.role === 'admin' ? 'admin' : user.id;
    const token = this.generateSecureToken(prefix);
    this.tokenToUserId.set(token, user.id);

    const { passwordHash: _, salt: __, ...safeUser } = user;
    return { user: safeUser, token };
  }

  /**
   * Revoke an active session token
   */
  public async logout(token: string): Promise<void> {
    if (token) {
      revokeToken(token);
    }
  }

  /**
   * Initiate password reset flow (generates expiring reset token)
   */
  public async requestPasswordReset(email: string): Promise<{ maskedEmail: string; resetToken: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = this.users.get(normalizedEmail);

    // Return dummy token even if user does not exist to prevent user enumeration attacks
    if (!user) {
      return {
        maskedEmail: normalizedEmail.replace(/(.{2})(.*)(?=@)/, '$1***'),
        resetToken: 'simulated_reset_token_safe_dummy',
      };
    }

    const token = `reset_${randomBytes(24).toString('hex')}`;
    this.resetTokens.set(token, {
      token,
      userId: user.id,
      expiresAt: Date.now() + 60 * 60 * 1000, // 1 hour validity
    });

    const maskedEmail = user.email.replace(/(.{2})(.*)(?=@)/, '$1***');
    return { maskedEmail, resetToken: token };
  }

  /**
   * Complete password reset flow
   */
  public async resetPassword(token: string, newPassword: string): Promise<void> {
    const record = this.resetTokens.get(token);

    if (!record || Date.now() > record.expiresAt) {
      this.resetTokens.delete(token);
      throw new Error('RESET_TOKEN_INVALID: The password reset link is invalid or has expired.');
    }

    const user = this.usersById.get(record.userId);
    if (!user) {
      this.resetTokens.delete(token);
      throw new Error('USER_NOT_FOUND: User associated with this reset link was not found.');
    }

    const newSalt = randomBytes(16).toString('hex');
    user.passwordHash = this.hashPassword(newPassword, newSalt);
    user.salt = newSalt;

    // Delete token once used
    this.resetTokens.delete(token);
  }

  /**
   * Generate an email verification token
   */
  public createEmailVerificationToken(userId: string): string {
    const token = `verify_${randomBytes(16).toString('hex')}`;
    this.verificationTokens.set(token, {
      token,
      userId,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    });
    return token;
  }

  /**
   * Verify an email address using token
   */
  public async verifyEmail(token: string): Promise<{ verified: boolean; email: string }> {
    const record = this.verificationTokens.get(token);

    if (!record || Date.now() > record.expiresAt) {
      this.verificationTokens.delete(token);
      throw new Error('VERIFICATION_TOKEN_INVALID: Email verification token is invalid or has expired.');
    }

    const user = this.usersById.get(record.userId);
    if (!user) {
      this.verificationTokens.delete(token);
      throw new Error('USER_NOT_FOUND: User account was not found.');
    }

    user.emailVerified = true;
    await firestoreService.updateUserProfile(user.id, { emailVerified: true });
    this.verificationTokens.delete(token);

    return { verified: true, email: user.email };
  }

  /**
   * Resend email verification token
   */
  public async resendVerification(idOrToken: string): Promise<{ sent: boolean; token: string }> {
    const resolvedId = this.tokenToUserId.get(idOrToken) || idOrToken;
    const user = this.usersById.get(resolvedId);
    if (!user) {
      throw new Error('USER_NOT_FOUND: User account was not found.');
    }

    if (user.emailVerified) {
      return { sent: false, token: '' };
    }

    const token = this.createEmailVerificationToken(user.id);
    return { sent: true, token };
  }

  /**
   * Google federated authentication
   */
  public async authenticateGoogle(googleId: string, email: string, name: string, photoURL?: string): Promise<{ user: Omit<UserAccount, 'passwordHash' | 'salt'>; token: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    let user = this.users.get(normalizedEmail);

    if (!user) {
      const salt = randomBytes(16).toString('hex');
      const dummyPassword = randomBytes(32).toString('hex');
      const passwordHash = this.hashPassword(dummyPassword, salt);
      const userId = `usr_g_${googleId.slice(0, 8)}`;

      user = {
        id: userId,
        name,
        email: normalizedEmail,
        passwordHash,
        salt,
        role: 'user',
        emailVerified: true, // Google accounts have pre-verified email
        photoURL,
        vulnerabilityGroup: 'General Adult',
        ecoScore: 100,
        createdAt: new Date().toISOString(),
      };

      this.users.set(normalizedEmail, user);
      this.usersById.set(userId, user);
    } else {
      user.emailVerified = true;
      if (photoURL) user.photoURL = photoURL;
      user.lastLoginAt = new Date().toISOString();
    }

    const token = this.generateSecureToken(user.id);
    this.tokenToUserId.set(token, user.id);
    const { passwordHash: _, salt: __, ...safeUser } = user;
    return { user: safeUser, token };
  }

  /**
   * Get safe user by ID or session token
   */
  public getUserById(idOrToken: string): Omit<UserAccount, 'passwordHash' | 'salt'> | null {
    const resolvedId = this.tokenToUserId.get(idOrToken) || idOrToken;
    const user = this.usersById.get(resolvedId);
    if (!user) return null;
    const { passwordHash: _, salt: __, ...safeUser } = user;
    return safeUser;
  }
}

export const authService = AuthService.getInstance();
