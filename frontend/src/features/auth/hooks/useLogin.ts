import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type { ApiError } from '../../../shared/api/httpClient';
import { ROUTES } from '../../../shared/constants/routes';
import { authApi } from '../api/authApi';
import type { AuthTokensResponse, LoginPayload } from '../types/auth.types';
import { useAuth } from './useAuth';

export function useLogin() {
  const { setAuthSession } = useAuth();
  const navigate = useNavigate();

  return useMutation<AuthTokensResponse, ApiError, LoginPayload>({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (response) => {
      setAuthSession(response.data.user);
      navigate(ROUTES.DASHBOARD, { replace: true });
    },
  });
}
