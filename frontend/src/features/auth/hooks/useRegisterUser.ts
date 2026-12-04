import { useMutation } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { authApi } from '../api/authApi';
import type {
  OtpSentResponse,
  RegisterUserPayload,
} from '../types/auth.types';

/**
 * TanStack Query mutation hook to initiate user registration and send OTP.
 */
export function useRegisterUser() {
  return useMutation<OtpSentResponse, ApiError, RegisterUserPayload>({
    mutationFn: (payload) => authApi.registerUser(payload),
  });
}
