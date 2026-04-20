import React from 'react';
import { clearAuthTokens, login as apiLogin, refreshSession, register as apiRegister, setAuthFailureHandler, setAuthTokens, setAuthTokensListener } from 'src/services/api';
import { clearStoredTeacherAuth, loadStoredTeacherAuth, saveStoredTeacherAuth } from './tokenStorage';

type AuthContextType = {
  isAuthReady: boolean;
  isLoggedIn: boolean;
  role: 'student' | 'teacher' | null;
  userId: number | null;
  email: string | null;
  fullName: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, password: string, email: string, registrationCode: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthReady, setIsAuthReady] = React.useState(false);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [role, setRole] = React.useState<'student' | 'teacher' | null>(null);
  const [userId, setUserId] = React.useState<number | null>(null);
  const [email, setEmail] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState<string | null>(null);
  const authProfileRef = React.useRef({
    role: null as 'student' | 'teacher' | null,
    userId: null as number | null,
    email: null as string | null,
    fullName: null as string | null,
  });

  const applyLogoutState = React.useCallback(() => {
    setIsLoggedIn(false);
    setRole(null);
    setUserId(null);
    setEmail(null);
    setFullName(null);
  }, []);

  React.useEffect(() => {
    authProfileRef.current = { role, userId, email, fullName };
  }, [role, userId, email, fullName]);

  React.useEffect(() => {
    setAuthTokensListener((tokens) => {
      if (!tokens.accessToken || !tokens.refreshToken) {
        clearStoredTeacherAuth();
        return;
      }
      const profile = authProfileRef.current;
      saveStoredTeacherAuth({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        role: profile.role,
        userId: profile.userId,
        email: profile.email,
        fullName: profile.fullName,
      });
    });

    setAuthFailureHandler(() => {
      applyLogoutState();
      clearAuthTokens();
      clearStoredTeacherAuth();
    });

    const restoreSession = async () => {
      try {
        const stored = loadStoredTeacherAuth();
        if (!stored?.refreshToken) {
          setIsAuthReady(true);
          return;
        }

        setAuthTokens({ accessToken: stored.accessToken, refreshToken: stored.refreshToken });
        const refreshed = await refreshSession();
        if (!refreshed?.accessToken || !refreshed?.refreshToken || !refreshed?.role) {
          applyLogoutState();
          clearAuthTokens();
          clearStoredTeacherAuth();
          setIsAuthReady(true);
          return;
        }

        const nextUserId = Number(refreshed.userId ?? stored.userId ?? 0) || null;
        const nextEmail = refreshed.email || stored.email || null;
        const nextFullName = refreshed.fullName || stored.fullName || null;
        setRole(refreshed.role);
        setUserId(nextUserId);
        setEmail(nextEmail);
        setFullName(nextFullName);
        saveStoredTeacherAuth({
          accessToken: refreshed.accessToken || null,
          refreshToken: refreshed.refreshToken || null,
          role: refreshed.role,
          userId: nextUserId,
          email: nextEmail,
          fullName: nextFullName,
        });
        setIsLoggedIn(true);
      } catch (_err) {
        applyLogoutState();
        clearAuthTokens();
        clearStoredTeacherAuth();
      } finally {
        setIsAuthReady(true);
      }
    };

    void restoreSession();

    return () => {
      setAuthTokensListener(null);
      setAuthFailureHandler(null);
    };
  }, [applyLogoutState]);

  const login = async (emailInput: string, password: string) => {
    const normalizedEmail = String(emailInput || '').trim().toLowerCase();
    const data = await apiLogin(normalizedEmail, password);
    if (!data?.role) {
      throw new Error('Invalid credentials');
    }
    if (data.role !== 'teacher') {
      throw new Error('This account is not a teacher account. Use teacher credentials or register with a teacher code.');
    }
    setRole(data.role);
    setUserId(typeof data.userId === 'number' ? data.userId : null);
    setEmail(data.email || normalizedEmail || null);
    setFullName(data.fullName || null);
    if (data.accessToken && data.refreshToken) {
      setAuthTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      saveStoredTeacherAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        role: data.role,
        userId: typeof data.userId === 'number' ? data.userId : null,
        email: data.email || normalizedEmail || null,
        fullName: data.fullName || null,
      });
    } else {
      clearAuthTokens();
      clearStoredTeacherAuth();
    }
    setIsLoggedIn(true);
  };

  const register = async (fullName: string, password: string, email: string, registrationCode: string) => {
    const result = await apiRegister(fullName, password, email, registrationCode);
    if (result?.role !== 'teacher') {
      throw new Error('Registration created a student account. Please use a valid teacher registration code.');
    }
    // After successful registration, user is automatically logged in via the login screen
  };

  const logout = () => {
    applyLogoutState();
    clearAuthTokens();
    clearStoredTeacherAuth();
  };

  return (
    <AuthContext.Provider value={{ isAuthReady, isLoggedIn, role, userId, email, fullName, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
