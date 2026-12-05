import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { api, resetCsrf, SESSION_EXPIRED_EVENT } from '../lib/api';
import type { User } from '../types';

export interface RegisterInput {
  nom: string;
  emailUqo: string;
  motDePasse: string;
  programme?: string;
  nouveauArrivant: boolean;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (emailUqo: string, motDePasse: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<{ needsVerification: boolean; message?: string }>;
  setSession: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  const meQuery = useQuery({
    queryKey: ['me'],
    staleTime: Infinity,
    retry: false,
    queryFn: async (): Promise<User | null> => {
      try {
        return (await api.get<{ user: User }>('/auth/me')).data.user;
      } catch (e) {
        if (axios.isAxiosError(e) && e.response?.status === 401) return null;
        throw e;
      }
    },
  });

  const setSession = useCallback((user: User) => qc.setQueryData(['me'], user), [qc]);

  // Session expirée détectée par n'importe quelle requête : on revient à l'écran de connexion.
  useEffect(() => {
    const onExpired = () => {
      qc.setQueryData(['me'], null);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [qc]);

  const loginMutation = useMutation({
    mutationFn: async (v: { emailUqo: string; motDePasse: string }) => (await api.post<{ user: User }>('/auth/login', v)).data.user,
    onSuccess: setSession,
  });

  const registerMutation = useMutation({
    mutationFn: async (v: RegisterInput) =>
      (await api.post<{ user?: User; needsVerification: boolean; message?: string }>('/auth/register', v)).data,
    onSuccess: (data) => {
      if (data.user) setSession(data.user);
    },
  });

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      resetCsrf(); // le cookie CSRF est lié à la session : on en redemande un
      qc.clear();
      qc.setQueryData(['me'], null);
    }
  }, [qc]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isPending,
      login: (emailUqo, motDePasse) => loginMutation.mutateAsync({ emailUqo, motDePasse }),
      register: async (input) => {
        const d = await registerMutation.mutateAsync(input);
        return { needsVerification: d.needsVerification, message: d.message };
      },
      setSession,
      logout,
    }),
    [meQuery.data, meQuery.isPending, loginMutation, registerMutation, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return ctx;
}
