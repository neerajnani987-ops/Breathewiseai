import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { clearRevokedTokens } from '../middleware/auth.middleware.js';
import { firestoreService } from '../services/firestore.service.js';

function createMockFirebaseIdToken(uid: string, email: string, role = 'user', expiresInSeconds = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: 'https://securetoken.google.com/breathewise-ai',
      aud: 'breathewise-ai',
      auth_time: Math.floor(Date.now() / 1000),
      user_id: uid,
      sub: uid,
      email,
      email_verified: true,
      role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
    })
  ).toString('base64url');
  const signature = Buffer.from('mock_crypto_signature').toString('base64url');
  return `${header}.${payload}.${signature}`;
}

describe('BreatheWise AI - Authentication & Session Security Suite', () => {
  beforeEach(() => {
    clearRevokedTokens();
  });

  // =========================================================================
  // 1. REGISTRATION WORKFLOW & VALIDATION
  // =========================================================================
  describe('1. Registration Flow & Password Constraints', () => {
    it('registers a new user successfully with complex password', async () => {
      const email = `test_register_${Date.now()}@breathewise.ai`;
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Priya Sharma',
          email,
          password: 'BreatheSafe2026!#',
          termsAccepted: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe(email);
      expect(res.body.data.user.passwordHash).toBeUndefined(); // Zero credential leak
      expect(res.body.data.user.salt).toBeUndefined();
      expect(res.body.data.token).toBeDefined();
    });

    it('rejects registration with weak password lacking special characters', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Weak Pass User',
          email: 'weak@breathewise.ai',
          password: 'password123',
          termsAccepted: true,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects registration when terms are not accepted', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'No Terms User',
          email: 'noterms@breathewise.ai',
          password: 'BreatheSafe2026!',
          termsAccepted: false,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Duplicate User',
          email: 'user@breathewise.ai', // Default seeded account
          password: 'BreatheSafe2026!',
          termsAccepted: true,
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects registration with invalid email format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Invalid Email User',
          email: 'notanemail',
          password: 'BreatheSafe2026!',
          termsAccepted: true,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  // =========================================================================
  // 2. LOGIN & BRUTE FORCE LOCKOUT DEFENSE
  // =========================================================================
  describe('2. Login Authentication & Brute Force Defense', () => {
    it('authenticates pre-seeded user with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'user@breathewise.ai',
          password: 'BreatheSafe2026!',
          rememberMe: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('user@breathewise.ai');
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.rememberMe).toBe(true);
    });

    it('ensures newly registered user can sign in afterward and retrieves profile from Firestore', async () => {
      const uniqueEmail = `newly_registered_${Date.now()}@breathewise.ai`;
      const pass = 'BreatheSafe2026!#';

      // 1. Register new user
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Ananya Roy',
          email: uniqueEmail,
          password: pass,
          termsAccepted: true,
        });

      expect(regRes.status).toBe(201);
      const registeredUser = regRes.body.data.user;

      // 2. Sign in with the newly registered user credentials
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: uniqueEmail,
          password: pass,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.user.email).toBe(uniqueEmail);
      expect(loginRes.body.data.user.name).toBe('Ananya Roy');
      expect(loginRes.body.data.token).toBeDefined();

      // 3. Verify user profile was stored in Firestore
      const firestoreProfile = await firestoreService.getUserProfile(registeredUser.id);
      expect(firestoreProfile).toBeDefined();
      expect(firestoreProfile?.email).toBe(uniqueEmail);
      expect(firestoreProfile?.name).toBe('Ananya Roy');
    });

    it('rejects login for non-existent email address with 401 INVALID_CREDENTIALS', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent_user_999@breathewise.ai',
          password: 'BreatheSafe2026!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects invalid password with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'user@breathewise.ai',
          password: 'WrongPassword123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('locks account after 5 consecutive failed attempts (423 Locked)', async () => {
      const targetEmail = `lockout_test_${Date.now()}@breathewise.ai`;

      // Register account first
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Lockout Target',
          email: targetEmail,
          password: 'BreatheSafe2026!',
          termsAccepted: true,
        });

      // 4 failed attempts
      for (let i = 0; i < 4; i++) {
        const failRes = await request(app)
          .post('/api/v1/auth/login')
          .send({ email: targetEmail, password: 'BadPassword!' });
        expect(failRes.status).toBe(401);
      }

      // 5th failed attempt triggers lockout
      const fifthRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: targetEmail, password: 'BadPassword!' });

      expect(fifthRes.status).toBe(423);
      expect(fifthRes.body.error.code).toBe('ACCOUNT_LOCKED');
    });
  });

  // =========================================================================
  // 3. SECURE LOGOUT & TOKEN REVOCATION
  // =========================================================================
  describe('3. Secure Logout & Immediate Token Revocation', () => {
    it('revokes session token upon logout and prevents subsequent usage', async () => {
      // 1. Login to get token
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'family@breathewise.ai',
          password: 'BreatheSafe2026!',
        });

      const token = loginRes.body.data.token;
      expect(token).toBeDefined();

      // 2. Access protected endpoint before logout
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);

      // 3. Perform logout
      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      expect(logoutRes.status).toBe(200);

      // 4. Access protected endpoint after logout -> should be rejected with 401 TOKEN_REVOKED
      const postLogoutRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(postLogoutRes.status).toBe(401);
      expect(postLogoutRes.body.error.code).toBe('TOKEN_REVOKED');
    });
  });

  // =========================================================================
  // 4. PASSWORD RESET FLOW
  // =========================================================================
  describe('4. Password Reset Flow', () => {
    it('dispatches password reset token and completes password update', async () => {
      // 1. Request reset
      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'user@breathewise.ai' });

      expect(forgotRes.status).toBe(200);
      expect(forgotRes.body.data.demoResetToken).toBeDefined();
      const resetToken = forgotRes.body.data.demoResetToken;

      // 2. Perform reset
      const resetRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: 'BrandNewPassword2026!#',
        });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      // 3. Login with new password
      const newLoginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'user@breathewise.ai',
          password: 'BrandNewPassword2026!#',
        });

      expect(newLoginRes.status).toBe(200);
    });

    it('rejects password reset with invalid or expired token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid_expired_token_12345',
          newPassword: 'BrandNewPassword2026!#',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_RESET_TOKEN');
    });
  });

  // =========================================================================
  // 5. EMAIL VERIFICATION & GOOGLE AUTH
  // =========================================================================
  describe('5. Email Verification & Google Federated Auth', () => {
    it('authenticates or creates account seamlessly via Google OAuth payload', async () => {
      const res = await request(app)
        .post('/api/v1/auth/google')
        .send({
          googleId: 'g_1092837465',
          email: 'google_user@breathewise.ai',
          name: 'Alex Johnson',
          photoURL: 'https://lh3.googleusercontent.com/a/default-user',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.emailVerified).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('verifies email using valid verification token', async () => {
      // 1. Register a user
      const email = `verify_${Date.now()}@breathewise.ai`;
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Verify Candidate',
          email,
          password: 'BreatheSafe2026!',
          termsAccepted: true,
        });

      const token = regRes.body.data.token;

      // 2. Request verification token
      const resendRes = await request(app)
        .post('/api/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${token}`);

      expect(resendRes.status).toBe(200);
      const verifyToken = resendRes.body.data.demoVerificationToken;

      // 3. Verify
      const verifyRes = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: verifyToken });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.verified).toBe(true);
    });
  });

  // =========================================================================
  // 6. FIREBASE ID TOKEN VALIDATION & CROSS-USER AUTHORIZATION
  // =========================================================================
  describe('6. Firebase ID Token Verification & Cross-User Authorization Guard', () => {
    it('validates a standard Firebase ID token (JWT) on protected endpoints', async () => {
      const fbToken = createMockFirebaseIdToken('firebase_uid_123', 'firebase_user@breathewise.ai', 'user');

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${fbToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
    });

    it('rejects an expired Firebase ID token with 401 TOKEN_EXPIRED', async () => {
      const expiredFbToken = createMockFirebaseIdToken('firebase_uid_expired', 'expired@breathewise.ai', 'user', -120);

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredFbToken}`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    });

    it('enforces authorization guard to prevent user A from accessing user B data', async () => {
      const tokenUserA = createMockFirebaseIdToken('user_alice_456', 'alice@breathewise.ai', 'user');

      // Alice attempts to access Bob's chat history -> 403 FORBIDDEN
      const res = await request(app)
        .get('/api/v1/ai/history/user_bob_789')
        .set('Authorization', `Bearer ${tokenUserA}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });
});
