import { CheckCircle2, Mail, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { OtpVerificationForm } from '../components/OtpVerificationForm';
import { RegisterForm } from '../components/RegisterForm';
import { AUTH_UI_MESSAGES } from '../constants/authMessages';
import { useRegisterFlow } from '../hooks/useRegisterFlow';

export function RegisterPage() {
  const {
    step,
    pendingOtp,
    verifiedUser,
    handleOtpSent,
    handleVerified,
    resetFlow,
  } = useRegisterFlow();

  const title =
    step === 'otp'
      ? AUTH_UI_MESSAGES.OTP_PAGE_TITLE
      : AUTH_UI_MESSAGES.PAGE_TITLE;

  const subtitle =
    step === 'otp'
      ? AUTH_UI_MESSAGES.OTP_PAGE_SUBTITLE
      : AUTH_UI_MESSAGES.PAGE_SUBTITLE;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        {step !== 'success' && (
          <div className="mb-8 text-center">
            <Link
              to={ROUTES.HOME}
              className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm"
              aria-label="Blog Management home"
            >
              <PenLine className="h-5 w-5" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          {step === 'form' && <RegisterForm onOtpSent={handleOtpSent} />}

          {step === 'otp' && pendingOtp && (
            <OtpVerificationForm
              email={pendingOtp.email}
              expiresInSeconds={pendingOtp.expiresInSeconds}
              onVerified={handleVerified}
              onBack={resetFlow}
            />
          )}

          {step === 'success' && verifiedUser && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900">
                {AUTH_UI_MESSAGES.REGISTER_SUCCESS_TITLE}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Welcome,{' '}
                <span className="font-medium text-slate-900">
                  {verifiedUser.name}
                </span>
                . {AUTH_UI_MESSAGES.REGISTER_SUCCESS_SUBTITLE}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700">
                <Mail className="h-4 w-4 text-emerald-600" />
                <span>{verifiedUser.email}</span>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  to={ROUTES.LOGIN}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
                >
                  {AUTH_UI_MESSAGES.SIGN_IN_LINK}
                </Link>
                <button
                  type="button"
                  onClick={resetFlow}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                >
                  {AUTH_UI_MESSAGES.REGISTER_ANOTHER}
                </button>
              </div>
            </div>
          )}
        </div>

        {step === 'form' && (
          <p className="mt-5 text-center text-xs text-slate-600">
            {AUTH_UI_MESSAGES.HAVE_ACCOUNT_TEXT}{' '}
            <Link
              to={ROUTES.LOGIN}
              className="font-semibold text-indigo-600 hover:text-indigo-500"
            >
              {AUTH_UI_MESSAGES.SIGN_IN_LINK}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
