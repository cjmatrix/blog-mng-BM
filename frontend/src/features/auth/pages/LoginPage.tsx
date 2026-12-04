import { PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { LoginForm } from '../components/LoginForm';
import { AUTH_UI_MESSAGES } from '../constants/authMessages';

export function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            to={ROUTES.HOME}
            className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm"
            aria-label="Blog Management home"
          >
            <PenLine className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {AUTH_UI_MESSAGES.LOGIN_PAGE_TITLE}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {AUTH_UI_MESSAGES.LOGIN_PAGE_SUBTITLE}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
