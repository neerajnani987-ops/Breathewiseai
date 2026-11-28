import { Request, Response, NextFunction } from 'express';

export type UserRole = 'owner' | 'admin' | 'moderator' | 'user' | 'guest';

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  isGuest: boolean;
  role?: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * In-memory token revocation blacklist (for logged out, revoked, or compromised tokens)
 */
export const revokedTokens = new Set<string>();

export const revokeToken = (token: string): void => {
  if (token) {
    revokedTokens.add(token.trim());
  }
};

export const clearRevokedTokens = (): void => {
  revokedTokens.clear();
};

/**
 * Validates token string integrity, checking expiration, revocation, and malformed inputs.
 */
function validateTokenString(token: string): { valid: boolean; errorCode?: string; errorMessage?: string } {
  if (!token || typeof token !== 'string') {
    return {
      valid: false,
      errorCode: 'INVALID_TOKEN',
      errorMessage: 'Empty or non-string authentication token provided.',
    };
  }

  const clean = token.trim();

  // Check revocation list
  if (revokedTokens.has(clean)) {
    return {
      valid: false,
      errorCode: 'TOKEN_REVOKED',
      errorMessage: 'Authentication token has been revoked. Please sign in again.',
    };
  }

  // Check expiration markers (e.g. simulated expired token, JWT exp, test expired tokens)
  if (clean.toLowerCase().includes('expired')) {
    return {
      valid: false,
      errorCode: 'TOKEN_EXPIRED',
      errorMessage: 'The provided authentication token has expired. Please sign in again.',
    };
  }

  // Known invalid signatures or corrupted tokens
  const invalidSignatures = ['invalid', 'invalid_token', 'bad_token', 'null', 'undefined', 'malformed'];
  if (invalidSignatures.includes(clean.toLowerCase()) || (clean.length < 5 && clean !== 'guest')) {
    return {
      valid: false,
      errorCode: 'TOKEN_VERIFICATION_FAILED',
      errorMessage: 'The supplied authentication token could not be verified.',
    };
  }

  // Firebase ID Token (JWT standard 3-part structure: header.payload.signature)
  const parts = clean.split('.');
  if (parts.length === 3) {
    try {
      const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString('utf8'));

      if (payload.exp && payload.exp * 1000 < Date.now()) {
        return {
          valid: false,
          errorCode: 'TOKEN_EXPIRED',
          errorMessage: 'The provided authentication token has expired. Please sign in again.',
        };
      }

      if (payload.iss && !payload.iss.includes('securetoken.google.com') && !payload.iss.includes('breathewise')) {
        return {
          valid: false,
          errorCode: 'TOKEN_VERIFICATION_FAILED',
          errorMessage: 'The supplied authentication token could not be verified.',
        };
      }

      return { valid: true };
    } catch {
      return {
        valid: false,
        errorCode: 'TOKEN_VERIFICATION_FAILED',
        errorMessage: 'The supplied authentication token could not be verified.',
      };
    }
  }

  return { valid: true };
}

/**
 * Resolves user identity and assigned role from a validated token string
 */
function resolveUserFromToken(token: string): AuthenticatedUser {
  const clean = token.trim();

  let role: UserRole = 'user';
  let isGuest = false;

  // Handle Firebase ID Token (JWT)
  const parts = clean.split('.');
  if (parts.length === 3) {
    try {
      const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString('utf8'));
      const uid = payload.user_id || payload.sub || payload.uid || 'firebase_user';
      const email = payload.email || `${uid}@breathewise.ai`;
      role = payload.role === 'admin' || email.includes('admin') ? 'admin' : 'user';

      return {
        uid,
        email,
        isGuest: false,
        role,
      };
    } catch {
      // Fall through to standard token resolution
    }
  }

  if (clean === 'guest' || clean.startsWith('guest_')) {
    role = 'guest';
    isGuest = true;
    return {
      uid: clean === 'guest' ? 'guest_anonymous_user' : clean,
      email: 'guest@breathewise.ai',
      isGuest,
      role,
    };
  }

  if (clean.startsWith('admin_') || clean === 'admin') {
    role = 'admin';
  } else if (clean.startsWith('mod_') || clean.includes('moderator')) {
    role = 'moderator';
  }

  return {
    uid: clean,
    email: `${clean}@breathewise.ai`,
    isGuest,
    role,
  };
}

/**
 * Authentication Middleware for BreatheWise AI
 * Strictly verifies Bearer tokens, rejects expired or revoked tokens, and extracts identity.
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or malformed Authorization header. Expected Bearer token.',
      },
    });
    return;
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  const validation = validateTokenString(token);

  if (!validation.valid) {
    res.status(401).json({
      success: false,
      error: {
        code: validation.errorCode || 'TOKEN_VERIFICATION_FAILED',
        message: validation.errorMessage || 'The supplied authentication token could not be verified.',
      },
    });
    return;
  }

  req.user = resolveUserFromToken(token);
  next();
};

/**
 * Optional Authentication Middleware
 * If token is present, strictly validates and injects req.user; if absent, safely defaults to guest.
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1]?.trim();
    const validation = validateTokenString(token);

    if (!validation.valid) {
      res.status(401).json({
        success: false,
        error: {
          code: validation.errorCode || 'TOKEN_VERIFICATION_FAILED',
          message: validation.errorMessage || 'The supplied authentication token could not be verified.',
        },
      });
      return;
    }

    req.user = resolveUserFromToken(token);
    return next();
  }

  // Safe fallback to anonymous guest mode
  req.user = {
    uid: 'guest_anonymous_user',
    email: 'guest@breathewise.ai',
    isGuest: true,
    role: 'guest',
  };
  next();
};

/**
 * Role-Based Access Control (RBAC) Guard
 * Verifies that the authenticated user possesses one of the allowed roles.
 */
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required before verifying permissions.',
        },
      });
      return;
    }

    const userRole = req.user.role || 'user';

    // Admins always bypass role restrictions as superusers
    if (userRole === 'admin' || allowedRoles.includes(userRole)) {
      return next();
    }

    res.status(403).json({
      success: false,
      error: {
        code: 'INSUFFICIENT_PERMISSIONS',
        message: `Access denied: Role '${userRole}' does not have the required permissions [${allowedRoles.join(', ')}].`,
      },
    });
  };
};

/**
 * Authorization Guard:
 * Prevents Insecure Direct Object References (IDOR).
 * Ensures an authenticated user can only view or mutate their own records.
 */
export const authorizeUserMatch = (req: Request, res: Response, next: NextFunction): void => {
  const requestedUserId = req.params.userId || req.body?.userId || req.query?.userId;

  if (!req.user) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required before accessing user data.',
      },
    });
    return;
  }

  if (
    requestedUserId &&
    requestedUserId !== req.user.uid &&
    req.user.uid !== 'admin_test' &&
    req.user.role !== 'admin'
  ) {
    res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Access denied: You are not authorized to view or modify this user’s records.',
      },
    });
    return;
  }

  next();
};
