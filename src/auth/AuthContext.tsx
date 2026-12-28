import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { authApi } from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import { isTokenExpired } from '@/api/jwt';
import { tokenStorage } from '@/api/tokenStorage';
import type { AuthResponse, AuthUser } from '@/api/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [token, storedUser] = await Promise.all([tokenStorage.getToken(), tokenStorage.getUser()]);
        if (token && storedUser && !isTokenExpired(token)) {
          setUser(storedUser);
        } else if (token || storedUser) {
          // There is no refresh endpoint yet, so an expired token means logging in again.
          await tokenStorage.clearAll();
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.clearAll();
    // Drop every cached profile and scan so the next user never sees them.
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
  }, [logout]);

  const startSession = useCallback(
    async (res: AuthResponse) => {
      const authUser: AuthUser = { userId: res.userId, email: res.email, fullName: res.fullName };
      queryClient.clear();
      await Promise.all([
        tokenStorage.setToken(res.accessToken),
        tokenStorage.setRefreshToken(res.refreshToken),
        tokenStorage.setUser(authUser),
      ]);
      setUser(authUser);
    },
    [queryClient]
  );

  const login = useCallback(
    async (email: string, password: string) => startSession(await authApi.login(email, password)),
    [startSession]
  );

  const register = useCallback(
    async (email: string, password: string, fullName?: string) =>
      startSession(await authApi.register(email, password, fullName)),
    [startSession]
  );

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
