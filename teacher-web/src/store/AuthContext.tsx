import React from 'react';

type AuthContextType = {
  isLoggedIn: boolean;
  role: 'student' | 'teacher' | null;
  username: string | null;
  email: string | null;
  fullName: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email: string, fullName: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [role, setRole] = React.useState<'student' | 'teacher' | null>(null);
  const [username, setUsername] = React.useState<string | null>(null);
  const [email, setEmail] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState<string | null>(null);

  const login = async (user: string, password: string) => {
    const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password }),
    });
    if (!res.ok) throw new Error('Invalid credentials');
    const data = await res.json();
    setRole(data.role);
    setUsername(user);
    setEmail(data.email || null);
    setFullName(data.fullName || null);
    setIsLoggedIn(true);
  };

  const register = async (user: string, password: string, email: string, fullName: string) => {
    const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password, email, fullName }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Registration failed');
    }
    // After successful registration, user is automatically logged in via the login screen
  };

  const logout = () => {
    setIsLoggedIn(false);
    setRole(null);
    setUsername(null);
    setEmail(null);
    setFullName(null);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, role, username, email, fullName, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
