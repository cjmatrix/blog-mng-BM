import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { SHARED_MESSAGES } from '../constants/messages';
import type { ApiErrorResponse, ApiFieldError } from '../types/api.types';

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors: ApiFieldError[];

  constructor(
    message: string,
    statusCode = 500,
    fieldErrors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/refresh-token',
  '/auth/logout',
];

let onUnauthorizedHandler: (() => void) | null = null;
let refreshRequestPromise: Promise<boolean> | null = null;

export function setOnUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

async function refreshSessionOnce(): Promise<boolean> {
  if (!refreshRequestPromise) {
    refreshRequestPromise = httpClient
      .post('/auth/refresh-token')
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshRequestPromise = null;
      });
  }
  return refreshRequestPromise;
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url ?? '';
    const shouldSkipRefresh = SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path),
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh
    ) {
      originalRequest._retry = true;
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return httpClient(originalRequest);
      }
      onUnauthorizedHandler?.();
    }

    if (error.response) {
      const { data } = error.response;
      const message = data?.message || SHARED_MESSAGES.GENERIC_ERROR;
      const fieldErrors = data?.errors ?? [];
      return Promise.reject(
        new ApiError(message, error.response.status, fieldErrors),
      );
    }

    return Promise.reject(new ApiError(SHARED_MESSAGES.NETWORK_ERROR, 0));
  },
);
