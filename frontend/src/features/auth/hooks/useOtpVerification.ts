import { type FormEvent, useEffect, useState } from 'react';
import {
  AUTH_UI_MESSAGES,
  REGISTER_VALIDATION_MESSAGES,
} from '../constants/authMessages';
import type { User } from '../types/auth.types';
import { useResendOtp } from './useResendOtp';
import { useVerifyOtp } from './useVerifyOtp';

const RESEND_COOLDOWN_SECONDS = 60;
const OTP_REGEX = /^\d{6}$/;

/**
 * Custom hook managing OTP verification, resend cooldown timer, and error state.
 */
export function useOtpVerification(
  email: string,
  onVerified: (user: User) => void,
) {
  const [otp, setOtp] = useState('');
  const [clientError, setClientError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(
    RESEND_COOLDOWN_SECONDS,
  );
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const verifyMutation = useVerifyOtp();
  const resendMutation = useResendOtp();

  useEffect(() => {
    if (cooldownSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleOtpChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 6);
    setOtp(digitsOnly);
    setClientError(null);
    setResendNotice(null);

    if (verifyMutation.error) {
      verifyMutation.reset();
    }
    if (resendMutation.error) {
      resendMutation.reset();
    }
  };

  const handleVerifySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResendNotice(null);

    if (!otp) {
      setClientError(REGISTER_VALIDATION_MESSAGES.OTP_REQUIRED);
      return;
    }
    if (!OTP_REGEX.test(otp)) {
      setClientError(REGISTER_VALIDATION_MESSAGES.OTP_FORMAT);
      return;
    }

    setClientError(null);
    verifyMutation.mutate(
      { email, otp },
      {
        onSuccess: (response) => {
          onVerified(response.data.user);
        },
      },
    );
  };

  const handleResend = () => {
    if (cooldownSeconds > 0 || resendMutation.isPending) {
      return;
    }

    setClientError(null);
    setResendNotice(null);
    verifyMutation.reset();

    resendMutation.mutate(
      { email },
      {
        onSuccess: () => {
          setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
          setResendNotice(AUTH_UI_MESSAGES.OTP_RESENT_NOTICE);
        },
      },
    );
  };

  const serverFieldError =
    verifyMutation.error?.fieldErrors.find((err) => err.field === 'otp')
      ?.message ?? null;

  const otpError = clientError ?? serverFieldError;
  const serverErrorMessage =
    verifyMutation.error?.message ?? resendMutation.error?.message ?? null;

  return {
    otp,
    otpError,
    cooldownSeconds,
    resendNotice,
    isVerifying: verifyMutation.isPending,
    isResending: resendMutation.isPending,
    serverErrorMessage,
    handleOtpChange,
    handleVerifySubmit,
    handleResend,
  };
}
