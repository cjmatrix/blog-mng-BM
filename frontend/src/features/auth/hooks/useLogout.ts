import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type { ApiError } from '../../../shared/api/httpClient';
import { ROUTES } from '../../../shared/constants/routes';
import { authApi } from '../api/authApi';
import type { LogoutPayload, LogoutResponse } from '../types/auth.types';
import { useAuth } from './useAuth';

export function useLogout() {
  const { clearAuthSession } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation<LogoutResponse, ApiError, LogoutPayload | undefined>({
    mutationFn: (payload) => authApi.logout(payload ?? {}),
    onSettled: () => {
      clearAuthSession();
      queryClient.clear();
      navigate(ROUTES.LOGIN, { replace: true });
    },
  });
}
