import { useMutation } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { authApi } from '../api/authApi';
import type { OtpSentResponse, ResendOtpPayload } from '../types/auth.types';

/**
 * TanStack Query mutation hook to resend registration verification OTP.
 */
export function useResendOtp() {
  return useMutation<OtpSentResponse, ApiError, ResendOtpPayload>({
    mutationFn: (payload) => authApi.resendOtp(payload),
  });
}
