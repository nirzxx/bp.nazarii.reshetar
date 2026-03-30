import React from 'react';
import { logFail, logSuccess } from 'src/utils/actionLogger';

type AuthContextType = {
  isAuthReady: boolean;
  isLoggedIn: boolean;
  role: 'student' | 'teacher' | null;
  email: string | null;
  fullName: string | null;
  userId: number | null;
  login: (email: string, password: string) => Promise<void>;
  register: (password: string, email: string, fullName: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthReady, setIsAuthReady] = React.useState(false);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [role, setRole] = React.useState<'student' | 'teacher' | null>(null);
  const [email, setEmail] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState<string | null>(null);
  const [userId, setUserId] = React.useState<number | null>(null);

  // Initialize auth state on mount
  React.useEffect(() => {
    // TODO: Restore session from AsyncStorage if available
    // For now, just mark as ready immediately
    setIsAuthReady(true);
  }, []);

  const login = async (emailInput: string, password: string) => {
    const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
    const normalizedEmail = String(emailInput || '').trim().toLowerCase();
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      if (!res.ok) {
        logFail('LOGIN');
        throw new Error('Invalid credentials');
      }
      const data = await res.json();
      setRole(data.role);
      setEmail(data.email || normalizedEmail || null);
      setFullName(data.fullName || null);
      setUserId(data.userId ? Number(data.userId) : null);
      setIsLoggedIn(true);
      logSuccess('LOGIN');
    } catch (error) {
      logFail('LOGIN');
      throw error;
    }
  };

  const register = async (password: string, email: string, fullName: string) => {
    const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
    const normalizedEmail = String(email || '').trim().toLowerCase();
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, email: normalizedEmail, fullName }),
      });
      if (!res.ok) {
        const data = await res.json();
        logFail('REGISTER');
        throw new Error(data.error || 'Registration failed');
      }
      logSuccess('REGISTER');
    } catch (error) {
      logFail('REGISTER');
      throw error;
    }
    // After successful registration, user is automatically logged in via the login screen
  };

  const logout = () => {
    setIsLoggedIn(false);
    setRole(null);
    setEmail(null);
    setFullName(null);
    setUserId(null);
    logSuccess('LOGOUT');
  };

  return (
    <AuthContext.Provider value={{ isAuthReady, isLoggedIn, role, email, fullName, userId, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
