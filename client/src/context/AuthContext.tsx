import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthUser, authService, AuthService } from '../services/authService';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ maskedEmail: string; demoResetToken?: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<string | undefined>;
  continueAsGuest: () => void;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'breathewise_auth_token';
const STORAGE_TYPE_KEY = 'breathewise_auth_storage_type'; // 'local' vs 'session'

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize authentication from storage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storageType = localStorage.getItem(STORAGE_TYPE_KEY);
        const storedToken =
          storageType === 'session'
            ? sessionStorage.getItem(TOKEN_KEY)
            : localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);

        if (storedToken) {
          setToken(storedToken);
          const response = await authService.getMe(storedToken);
          setUser(response.user);
        } else {
          // Default to guest demo user for initial seamless browsing
          setUser({
            id: 'guest_user',
            name: 'Guest Explorer',
            email: 'guest@breathewise.ai',
            role: 'guest',
            emailVerified: true,
            ecoScore: 50,
            isGuest: true,
          });
        }
      } catch (err) {
        console.warn('[AuthContext] Session restore failed, defaulting to guest session:', err);
        setUser({
          id: 'guest_user',
          name: 'Guest Explorer',
          email: 'guest@breathewise.ai',
          role: 'guest',
          emailVerified: true,
          ecoScore: 50,
          isGuest: true,
        });
        clearStorage();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const saveToken = (authToken: string, rememberMe = false) => {
    setToken(authToken);
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, authToken);
      localStorage.setItem(STORAGE_TYPE_KEY, 'local');
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, authToken);
      localStorage.setItem(STORAGE_TYPE_KEY, 'session');
      localStorage.removeItem(TOKEN_KEY);
    }
  };

  const clearStorage = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STORAGE_TYPE_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
  };

  const login = async (email: string, password: string, rememberMe = false) => {
    setIsLoading(true);
    try {
      const response = await authService.login(email, password, rememberMe);
      setUser(response.user);
      saveToken(response.token, rememberMe);
    } catch (err: any) {
      const formatted = AuthService.formatAuthError(err);
      const normalized = new Error(formatted.message);
      (normalized as any).code = formatted.code;
      throw normalized;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await authService.register(name, email, password);
      setUser(response.user);
      saveToken(response.token, false);
    } catch (err: any) {
      const formatted = AuthService.formatAuthError(err);
      const normalized = new Error(formatted.message);
      (normalized as any).code = formatted.code;
      throw normalized;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      // Simulated Google OAuth response with realistic verified Google credentials
      const googleId = `g_${Math.floor(100000000 + Math.random() * 900000000)}`;
      const response = await authService.googleAuth(
        googleId,
        'alex.johnson@gmail.com',
        'Alex Johnson',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'
      );
      setUser(response.user);
      saveToken(response.token, true);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (token) {
        await authService.logout(token);
      }
    } finally {
      clearStorage();
      setUser({
        id: 'guest_user',
        name: 'Guest Explorer',
        email: 'guest@breathewise.ai',
        role: 'guest',
        emailVerified: true,
        ecoScore: 50,
        isGuest: true,
      });
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    return authService.forgotPassword(email);
  };

  const resetPassword = async (resetToken: string, newPassword: string) => {
    await authService.resetPassword(resetToken, newPassword);
  };

  const verifyEmail = async (verificationToken: string): Promise<boolean> => {
    const res = await authService.verifyEmail(verificationToken);
    if (res.verified && user) {
      setUser({ ...user, emailVerified: true });
    }
    return res.verified;
  };

  const resendVerificationEmail = async (): Promise<string | undefined> => {
    if (!token) return undefined;
    const res = await authService.resendVerification(token);
    return res.demoVerificationToken;
  };

  const continueAsGuest = () => {
    clearStorage();
    setUser({
      id: 'guest_user',
      name: 'Guest Explorer',
      email: 'guest@breathewise.ai',
      role: 'guest',
      emailVerified: true,
      ecoScore: 50,
      isGuest: true,
    });
  };

  const isAuthenticated = !!user && !user.isGuest;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        login,
        register,
        loginWithGoogle,
        logout,
        forgotPassword,
        resetPassword,
        verifyEmail,
        resendVerificationEmail,
        continueAsGuest,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

const defaultAuthContext: AuthContextType = {
  user: {
    id: 'guest_user',
    name: 'Guest Explorer',
    email: 'guest@breathewise.ai',
    role: 'guest',
    emailVerified: true,
    ecoScore: 50,
    isGuest: true,
  },
  token: null,
  isAuthenticated: false,
  isLoading: false,
  login: async () => {},
  register: async () => {},
  loginWithGoogle: async () => {},
  logout: async () => {},
  forgotPassword: async () => ({ maskedEmail: '' }),
  resetPassword: async () => {},
  verifyEmail: async () => true,
  resendVerificationEmail: async () => undefined,
  continueAsGuest: () => {},
  setUser: () => {},
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  return context || defaultAuthContext;
};
