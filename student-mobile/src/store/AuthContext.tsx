import React from 'react';
import { clearAuthTokens, login as apiLogin, refreshSession, register as apiRegister, setAuthFailureHandler, setAuthTokens, setAuthTokensListener, updateProfileFullName as apiUpdateProfileFullName } from 'src/services/api';
import { getCurrentLanguage, getLocalizedText } from './LanguageContext';
import { logFail, logSuccess } from 'src/utils/actionLogger';
import { clearStoredAuthTokens, loadStoredAuthTokens, saveStoredAuthTokens } from './tokenStorage';

type AuthContextType = {
  isAuthReady: boolean;
  isLoggedIn: boolean;
  role: 'student' | 'teacher' | null;
  email: string | null;
  fullName: string | null;
  userId: number | null;
  login: (email: string, password: string, roleHint?: 'student' | 'teacher') => Promise<void>;
  register: (password: string, email: string, fullName: string) => Promise<void>;
  updateFullName: (fullName: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

const toTitleCase = (value: string) =>
  value
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

const buildNameFromEmail = (email: string | null | undefined) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail.includes('@')) return null;

  const localPart = normalizedEmail.split('@')[0];
  const tokens = localPart
    .split(/[._-]+/)
    .map((part) => part.trim())
    .filter((part) => /^[a-zA-Z]+$/.test(part));

  if (tokens.length < 2) return null;
  return toTitleCase(tokens.join(' '));
};

const normalizeFullName = (fullName: string | null | undefined, email: string | null | undefined) => {
  const normalizedName = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!normalizedName) {
    return buildNameFromEmail(email);
  }

  const nameTokens = normalizedName.split(' ').filter(Boolean);
  if (nameTokens.length >= 2) {
    return normalizedName;
  }

  const derivedFromEmail = buildNameFromEmail(email);
  if (derivedFromEmail) {
    const derivedTokens = derivedFromEmail.toLowerCase().split(' ');
    if (derivedTokens.includes(normalizedName.toLowerCase())) {
      return derivedFromEmail;
    }
  }

  return normalizedName;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthReady, setIsAuthReady] = React.useState(false);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [role, setRole] = React.useState<'student' | 'teacher' | null>(null);
  const [email, setEmail] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState<string | null>(null);
  const [userId, setUserId] = React.useState<number | null>(null);

  const authProfileRef = React.useRef({
    role: null as 'student' | 'teacher' | null,
    userId: null as number | null,
    email: null as string | null,
    fullName: null as string | null,
  });

  const applyLogoutState = React.useCallback(() => {
    setIsLoggedIn(false);
    setRole(null);
    setEmail(null);
    setFullName(null);
    setUserId(null);
  }, []);

  React.useEffect(() => {
    authProfileRef.current = { role, userId, email, fullName };
  }, [role, userId, email, fullName]);

  React.useEffect(() => {
    setAuthTokensListener((tokens) => {
      if (!tokens.accessToken || !tokens.refreshToken) {
        void clearStoredAuthTokens();
        return;
      }
      void saveStoredAuthTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    });

    setAuthFailureHandler(() => {
      applyLogoutState();
      clearAuthTokens();
      void clearStoredAuthTokens();
    });

    const restoreSession = async () => {
      try {
        const stored = await loadStoredAuthTokens();
        if (!stored?.refreshToken) {
          setIsAuthReady(true);
          return;
        }

        setAuthTokens({ accessToken: stored.accessToken, refreshToken: stored.refreshToken });
        const refreshed = await refreshSession();
        if (!refreshed?.accessToken || !refreshed?.refreshToken || !refreshed?.role) {
          applyLogoutState();
          clearAuthTokens();
          await clearStoredAuthTokens();
          setIsAuthReady(true);
          return;
        }

        setRole(refreshed.role);
        setUserId(typeof refreshed.userId === 'number' ? refreshed.userId : null);
        setEmail(refreshed.email || null);
        setFullName(normalizeFullName(refreshed.fullName || null, refreshed.email || null));
        await saveStoredAuthTokens({
          accessToken: refreshed.accessToken || null,
          refreshToken: refreshed.refreshToken || null,
        });
        setIsLoggedIn(true);
      } catch (_err) {
        applyLogoutState();
        clearAuthTokens();
        await clearStoredAuthTokens();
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

  const login = async (emailInput: string, password: string, roleHint: 'student' | 'teacher' = 'student') => {
    const normalizedEmail = String(emailInput || '').trim().toLowerCase();
    try {
      const data = await apiLogin(normalizedEmail, password, roleHint);
      if (!data?.role) {
        logFail('LOGIN');
        throw new Error(getLocalizedText(getCurrentLanguage(), 'authInvalidCredentials'));
      }

      setRole(data.role);
      const resolvedEmail = data.email || normalizedEmail || null;
      setEmail(resolvedEmail);
      setFullName(normalizeFullName(data.fullName || null, resolvedEmail));
      setUserId(data.userId ? Number(data.userId) : null);

      if (data.accessToken && data.refreshToken) {
        setAuthTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        await saveStoredAuthTokens({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
      } else {
        clearAuthTokens();
        await clearStoredAuthTokens();
      }

      setIsLoggedIn(true);
      logSuccess('LOGIN');
    } catch (error) {
      logFail('LOGIN');
      throw error;
    }
  };

  const register = async (password: string, email: string, fullName: string) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    try {
      await apiRegister(password, normalizedEmail, fullName);
      logSuccess('REGISTER');
    } catch (error) {
      logFail('REGISTER');
      throw error;
    }
    // After successful registration, user is automatically logged in via the login screen
  };

  const updateFullName = async (fullName: string) => {
    if (!userId) {
      throw new Error(getLocalizedText(getCurrentLanguage(), 'errorNotLoggedIn'));
    }

    const normalizedFullName = String(fullName || '').trim().replace(/\s+/g, ' ');
    const updated = await apiUpdateProfileFullName(normalizedFullName);
    setFullName(normalizeFullName(updated.fullName || normalizedFullName, email));
    logSuccess('UPDATE_FULL_NAME');
  };

  const logout = () => {
    applyLogoutState();
    clearAuthTokens();
    void clearStoredAuthTokens();
    logSuccess('LOGOUT');
  };

  return (
    <AuthContext.Provider value={{ isAuthReady, isLoggedIn, role, email, fullName, userId, login, register, updateFullName, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
