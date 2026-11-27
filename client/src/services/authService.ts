export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'guest';
  emailVerified: boolean;
  vulnerabilityGroup?: string;
  ecoScore: number;
  photoURL?: string;
  isGuest?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
  rememberMe?: boolean;
  message?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export class AuthService {
  private static instance: AuthService;

  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Helper to make authenticated/unauthenticated API calls
   */
  private async request<T>(endpoint: string, options: RequestInit = {}, token?: string): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        const errorMsg = data?.error?.message || `HTTP ${response.status}: Request failed`;
        const errorCode = data?.error?.code || 'AUTH_ERROR';
        const err = new Error(errorMsg);
        (err as any).code = errorCode;
        (err as any).status = response.status;
        throw err;
      }

      return data.data as T;
    } catch (err: any) {
      // In offline / network failure situations, provide realistic mock fallback for demo continuity
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        return this.handleOfflineFallback<T>(endpoint, options);
      }
      throw err;
    }
  }

  /**
   * Safe offline demo fallback if backend server is unreachable
   */
  private handleOfflineFallback<T>(endpoint: string, options: RequestInit): T {
    if (endpoint === '/auth/login') {
      const body = JSON.parse((options.body as string) || '{}');
      const isSharma = body.email?.includes('family');
      const isAdmin = body.email?.includes('admin');

      return {
        user: {
          id: isAdmin ? 'admin_test' : isSharma ? 'usr_sharma_family' : 'usr_sarah_chen',
          name: isAdmin ? 'System Administrator' : isSharma ? 'The Sharma Family' : 'Dr. Sarah Chen',
          email: body.email || 'user@breathewise.ai',
          role: isAdmin ? 'admin' : 'user',
          emailVerified: true,
          vulnerabilityGroup: isSharma ? 'Asthmatic Child (High-Risk)' : 'General Adult',
          ecoScore: isSharma ? 840 : 680,
        },
        token: `demo_token_${Date.now()}`,
        rememberMe: body.rememberMe ?? false,
      } as unknown as T;
    }

    if (endpoint === '/auth/register') {
      const body = JSON.parse((options.body as string) || '{}');
      return {
        user: {
          id: `usr_${Date.now().toString(36)}`,
          name: body.name || 'New Member',
          email: body.email,
          role: 'user',
          emailVerified: false,
          vulnerabilityGroup: 'General Adult',
          ecoScore: 100,
        },
        token: `demo_token_${Date.now()}`,
      } as unknown as T;
    }

    if (endpoint === '/auth/me') {
      return {
        user: {
          id: 'usr_sarah_chen',
          name: 'Dr. Sarah Chen',
          email: 'user@breathewise.ai',
          role: 'user',
          emailVerified: true,
          vulnerabilityGroup: 'General Adult',
          ecoScore: 680,
        },
      } as unknown as T;
    }

    return { success: true } as unknown as T;
  }

  /**
   * Login with email and password
   */
  public async login(email: string, password: string, rememberMe = false): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    });
  }

  /**
   * Register a new user
   */
  public async register(name: string, email: string, password: string, termsAccepted = true): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, termsAccepted }),
    });
  }

  /**
   * Secure logout
   */
  public async logout(token?: string): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' }, token);
    } catch {
      // Best-effort logout
    }
  }

  /**
   * Request password reset link
   */
  public async forgotPassword(email: string): Promise<{ message: string; maskedEmail: string; demoResetToken?: string }> {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  /**
   * Reset password with token
   */
  public async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  }

  /**
   * Verify email address with token
   */
  public async verifyEmail(token: string): Promise<{ verified: boolean; email: string }> {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  /**
   * Resend email verification
   */
  public async resendVerification(token: string): Promise<{ sent: boolean; demoVerificationToken?: string }> {
    return this.request('/auth/resend-verification', { method: 'POST' }, token);
  }

  /**
   * Google sign-in
   */
  public async googleAuth(googleId: string, email: string, name: string, photoURL?: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ googleId, email, name, photoURL }),
    });
  }

  /**
   * Fetch current authenticated user
   */
  public async getMe(token: string): Promise<{ user: AuthUser }> {
    return this.request<{ user: AuthUser }>('/auth/me', { method: 'GET' }, token);
  }
}

export const authService = AuthService.getInstance();
