import { createContext, useContext, useState, type ReactNode } from 'react';
import type { UserSession } from '../types/auth';
import { apiRequest } from '../services/apiClient';

interface AuthContextData {
  user: UserSession | null;
  signIn: (email: string, password: string, captchaToken: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SESSION_META_KEY = 'calebe_user_meta';
const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(() => {
    const saved = sessionStorage.getItem(SESSION_META_KEY);
    return saved ? (JSON.parse(saved) as UserSession) : null;
  });

  async function signIn(email: string, password: string, captchaToken: string): Promise<void> {
    const response = await apiRequest<{ user: UserSession }>('/api/auth/login', {
      method: 'POST',
      body: { email, password, captchaToken },
    });

    setUser(response.user);
    sessionStorage.setItem(SESSION_META_KEY, JSON.stringify(response.user));
  }

  async function signOut(): Promise<void> {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => null);
    setUser(null);
    sessionStorage.removeItem(SESSION_META_KEY);
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextData {
  return useContext(AuthContext);
}