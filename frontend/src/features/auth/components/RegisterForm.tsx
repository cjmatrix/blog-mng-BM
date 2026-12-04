import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AUTH_UI_MESSAGES } from '../constants/authMessages';
import { useRegisterForm } from '../hooks/useRegisterForm';
import type { OtpSentData } from '../types/auth.types';

interface RegisterFormProps {
  onOtpSent: (data: OtpSentData) => void;
}

export function RegisterForm({ onOtpSent }: RegisterFormProps) {
  const {
    values,
    fieldErrors,
    passwordRules,
    showPassword,
    isPending,
    serverErrorMessage,
    handleChange,
    togglePasswordVisibility,
    handleSubmit,
  } = useRegisterForm(onOtpSent);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {serverErrorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{serverErrorMessage}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-700"
        >
          Full name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(e) => handleChange('name', e.target.value)}
          disabled={isPending}
          placeholder="Jane Doe"
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? 'name-error' : undefined}
          className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
            fieldErrors.name
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
          }`}
        />
        {fieldErrors.name && (
          <p id="name-error" className="mt-1.5 text-xs text-red-600">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-700"
        >
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => handleChange('email', e.target.value)}
          disabled={isPending}
          placeholder="jane@example.com"
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
            fieldErrors.email
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
          }`}
        />
        {fieldErrors.email && (
          <p id="email-error" className="mt-1.5 text-xs text-red-600">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-700"
        >
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => handleChange('password', e.target.value)}
            disabled={isPending}
            placeholder="••••••••"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? 'password-error' : undefined
            }
            className={`block w-full rounded-xl border bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
              fieldErrors.password
                ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
            }`}
          />
          <button
            type="button"
            onClick={togglePasswordVisibility}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 focus:outline-none"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        {fieldErrors.password && (
          <p id="password-error" className="mt-1.5 text-xs text-red-600">
            {fieldErrors.password}
          </p>
        )}

        <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
          {passwordRules.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-center gap-1.5 ${
                rule.met ? 'text-emerald-600' : 'text-slate-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  rule.met ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              />
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending
          ? AUTH_UI_MESSAGES.REGISTERING_BUTTON
          : AUTH_UI_MESSAGES.REGISTER_BUTTON}
      </button>
    </form>
  );
}
