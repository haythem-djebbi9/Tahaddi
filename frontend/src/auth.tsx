import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from './api';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'TEACHER' | 'PARENT' | 'STUDENT' | 'PARTNER';
  region?: string;
  phone?: string;
  avatarUrl?: string;
  points?: number;
  level?: number;
  linkCode?: string;
  age?: number;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null as any);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const token = localStorage.getItem('tahaddi_token');
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('tahaddi_token');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('tahaddi_token', data.token);
    setUser(data.user);
    return data.user as User;
  };

  const register = async (payload: any) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('tahaddi_token', data.token);
    setUser(data.user);
    return data.user as User;
  };

  const logout = () => {
    localStorage.removeItem('tahaddi_token');
    setUser(null);
  };

  const refresh = async () => {
    try { const { data } = await api.get('/auth/me'); setUser(data); } catch {}
  };

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

export const homeFor = (role?: string) =>
  role === 'ADMIN' ? '/admin'
  : role === 'TEACHER' ? '/teacher'
  : role === 'PARENT' ? '/parent'
  : role === 'STUDENT' ? '/learn'
  : role === 'PARTNER' ? '/partner'
  : '/';
