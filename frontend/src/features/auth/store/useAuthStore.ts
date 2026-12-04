import { create } from 'zustand';
import { setOnUnauthorizedHandler } from '../../../shared/api/httpClient';
import { authApi } from '../api/authApi';
import type { User } from '../types/auth.types';

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setAuthSession: (user: User) => void;
  clearAuthSession: () => void;
  initializeAuth: () => Promise<void>;
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,

  setAuthSession: (user) => {
    set({
      user,
      isAuthenticated: true,
      isInitializing: false,
    });
  },

  clearAuthSession: () => {
    set({
      user: null,
      isAuthenticated: false,
      isInitializing: false,
    });
  },

  initializeAuth: async () => {
    if (!initPromise) {
      initPromise = authApi
        .getCurrentUser()
        .then((res) => {
          useAuthStore.getState().setAuthSession(res.data.user);
        })
        .catch(() => {
          useAuthStore.getState().clearAuthSession();
        })
        .finally(() => {
          initPromise = null;
        });
    }

    await initPromise;
  },
}));

setOnUnauthorizedHandler(() => {
  useAuthStore.getState().clearAuthSession();
});
