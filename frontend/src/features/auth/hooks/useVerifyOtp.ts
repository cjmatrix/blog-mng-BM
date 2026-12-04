import { useMutation } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { authApi } from '../api/authApi';
import type { VerifyOtpPayload, VerifyOtpResponse } from '../types/auth.types';


export function useVerifyOtp() {
  return useMutation<VerifyOtpResponse, ApiError, VerifyOtpPayload>({
    mutationFn: (payload) => authApi.verifyOtp(payload),
  });
}
