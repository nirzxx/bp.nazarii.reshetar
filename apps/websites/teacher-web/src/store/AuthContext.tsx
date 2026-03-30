import React from 'react';
import { apiJson, login as apiLogin } from 'src/services/api';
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

  const applyLogoutState = React.useCallback(() => {
    setIsLoggedIn(false);
    setRole(null);
    setUserId(null);
    setEmail(null);
    setFullName(null);
  }, []);

  React.useEffect(() => {
    const stored = loadStoredTeacherAuth();
    if (stored?.email && stored?.role) {
      setRole(stored.role);
      setUserId(typeof stored.userId === 'number' ? stored.userId : null);
      setEmail(stored.email || null);
      setFullName(stored.fullName || null);
      setIsLoggedIn(true);
    }
    setIsAuthReady(true);
  }, [applyLogoutState]);

  const login = async (email: string, password: string) => {
    const data = await apiLogin(email, password);
    if (!data?.role) {
      throw new Error('Invalid credentials');
    }
    setRole(data.role);
    setUserId(typeof data.userId === 'number' ? data.userId : null);
    setEmail(data.email || null);
    setFullName(data.fullName || null);
    saveStoredTeacherAuth({
      accessToken: null,
      refreshToken: null,
      role: data.role,
      userId: typeof data.userId === 'number' ? data.userId : null,
      email: data.email || null,
      fullName: data.fullName || null,
    });
    setIsLoggedIn(true);
  };

  const register = async (fullName: string, password: string, email: string, registrationCode: string) => {
    await apiJson('/auth/register', { method: 'POST' }, {
      fullName,
      password,
      email,
      registrationCode,
    });
    // After successful registration, user is automatically logged in via the login screen
  };



  const logout = () => {
    applyLogoutState();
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
