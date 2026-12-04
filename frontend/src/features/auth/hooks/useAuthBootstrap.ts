import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';

export function useAuthBootstrap() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);
}
