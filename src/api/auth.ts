import { apiClient } from '@/api/client';
import type { AuthResponse } from '@/api/types';

export const authApi = {
  register: (email: string, password: string, fullName?: string) =>
    apiClient
      .post<AuthResponse>('/api/auth/register', { email, password, fullName: fullName || null })
      .then((r) => r.data),

  login: (email: string, password: string) =>
    apiClient.post<AuthResponse>('/api/auth/login', { email, password }).then((r) => r.data),
};
