import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
} from 'lucide-react';
import { AUTH_UI_MESSAGES } from '../constants/authMessages';
import { useOtpVerification } from '../hooks/useOtpVerification';
import type { User } from '../types/auth.types';

interface OtpVerificationFormProps {
  email: string;
  expiresInSeconds: number;
  onVerified: (user: User) => void;
  onBack: () => void;
}

export function OtpVerificationForm({
  email,
  expiresInSeconds,
  onVerified,
  onBack,
}: OtpVerificationFormProps) {
  const {
    otp,
    otpError,
    cooldownSeconds,
    resendNotice,
    isVerifying,
    isResending,
    serverErrorMessage,
    handleOtpChange,
    handleVerifySubmit,
    handleResend,
  } = useOtpVerification(email, onVerified);

  const expiryMinutes = Math.ceil(expiresInSeconds / 60);

  return (
    <form onSubmit={handleVerifySubmit} noValidate className="space-y-5">
      <div className="flex items-center gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-slate-700">
        <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
        <span>
          Code sent to{' '}
          <strong className="font-semibold text-slate-900">{email}</strong>{' '}
          (expires in {expiryMinutes} min)
        </span>
      </div>

      {serverErrorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{serverErrorMessage}</span>
        </div>
      )}

      {resendNotice && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{resendNotice}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="otp"
          className="block text-sm font-medium text-slate-700"
        >
          6-digit verification code
        </label>
        <input
          id="otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => handleOtpChange(e.target.value)}
          disabled={isVerifying}
          placeholder="000000"
          aria-invalid={Boolean(otpError)}
          aria-describedby={otpError ? 'otp-error' : undefined}
          className={`mt-1.5 block w-full rounded-xl border bg-white px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-slate-900 placeholder:text-slate-300 transition focus:outline-none focus:ring-2 ${
            otpError
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
          }`}
        />
        {otpError && (
          <p id="otp-error" className="mt-1.5 text-xs text-red-600">
            {otpError}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isVerifying || isResending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
        {isVerifying
          ? AUTH_UI_MESSAGES.VERIFYING_OTP_BUTTON
          : AUTH_UI_MESSAGES.VERIFY_OTP_BUTTON}
      </button>

      <div className="flex items-center justify-between pt-1 text-xs">
        <button
          type="button"
          onClick={onBack}
          disabled={isVerifying || isResending}
          className="inline-flex items-center gap-1 font-medium text-slate-600 transition hover:text-slate-900 disabled:opacity-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{AUTH_UI_MESSAGES.CHANGE_EMAIL_BUTTON}</span>
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={cooldownSeconds > 0 || isResending || isVerifying}
          className="font-semibold text-indigo-600 transition hover:text-indigo-500 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {isResending
            ? AUTH_UI_MESSAGES.RESENDING_OTP_BUTTON
            : cooldownSeconds > 0
              ? `${AUTH_UI_MESSAGES.RESEND_OTP_BUTTON} (${cooldownSeconds}s)`
              : AUTH_UI_MESSAGES.RESEND_OTP_BUTTON}
        </button>
      </div>
    </form>
  );
}
