import axios, { isAxiosError, isCancel } from 'axios';

import { API_BASE_URL, DEFAULT_TIMEOUT_MS } from '@/api/config';
import { isTokenExpired } from '@/api/jwt';
import { tokenStorage } from '@/api/tokenStorage';
import type { ProblemResponse } from '@/api/types';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler;
}

/**
 * The API returns 401 both for a bad/expired session and for "this resource
 * belongs to another user". Only the first should end the session: the auth
 * middleware answers with an empty body, while ownership errors carry the
 * app's error JSON. An expired token is treated as session expiry either way.
 */
function isSessionExpired(token: string | null, body: unknown): boolean {
  if (!token) return false;
  if (isTokenExpired(token)) return true;
  return body === undefined || body === null || body === '';
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      const sentAuth = error.config?.headers?.Authorization;
      const token = typeof sentAuth === 'string' ? sentAuth.replace(/^Bearer /, '') : null;
      if (isSessionExpired(token, error.response.data)) {
        onUnauthorized?.();
      }
    }
    return Promise.reject(error);
  }
);

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'canceled'
  | 'unauthorized'
  | 'notFound'
  | 'conflict'
  | 'validation'
  | 'server'
  | 'unknown';

export interface ApiError {
  kind: ApiErrorKind;
  status: number | null;
  /** Field errors from a 422 response, keyed by field name. */
  fieldErrors: Record<string, string[]>;
}

/** First 422 message for a field. Keys may be PascalCase ("Email") or nested ("Conditions[0].Severity"). */
export function fieldError(error: ApiError, field: string): string | undefined {
  const wanted = field.toLowerCase();
  const key = Object.keys(error.fieldErrors).find((k) => {
    const lower = k.toLowerCase();
    return lower === wanted || lower.endsWith(`.${wanted}`);
  });
  return key ? error.fieldErrors[key]?.[0] : undefined;
}

export function toApiError(error: unknown): ApiError {
  const base: ApiError = { kind: 'unknown', status: null, fieldErrors: {} };
  if (isCancel(error)) return { ...base, kind: 'canceled' };
  if (!isAxiosError(error)) return base;
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return { ...base, kind: 'timeout' };
  if (!error.response) return { ...base, kind: 'network' };

  const status = error.response.status;
  const body = error.response.data as Partial<ProblemResponse> | undefined;
  const fieldErrors = body && typeof body === 'object' && body.errors ? body.errors : {};
  const kind: ApiErrorKind =
    status === 401
      ? 'unauthorized'
      : status === 404
        ? 'notFound'
        : status === 409
          ? 'conflict'
          : status === 422 || status === 400
            ? 'validation'
            : status >= 500
              ? 'server'
              : 'unknown';
  return { kind, status, fieldErrors };
}
