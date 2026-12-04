import { Loader2, LogIn, LogOut, PenLine, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { AUTH_UI_MESSAGES } from '../../auth/constants/authMessages';
import { useAuth } from '../../auth/hooks/useAuth';
import { useLogout } from '../../auth/hooks/useLogout';

export function DashboardNavbar() {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const logoutMutation = useLogout();

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <PenLine className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-slate-900">
              Blog Management
            </span>
            <span className="block text-xs text-slate-500">
              Editorial Dashboard
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {isInitializing ? (
            <div className="h-8 w-24 animate-pulse rounded-xl bg-slate-100" />
          ) : isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                  {initials}
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{user.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => logoutMutation.mutate({ allDevices: false })}
                disabled={logoutMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1 disabled:opacity-60"
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                <span>
                  {logoutMutation.isPending
                    ? AUTH_UI_MESSAGES.LOGGING_OUT_BUTTON
                    : AUTH_UI_MESSAGES.LOGOUT_BUTTON}
                </span>
              </button>
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{AUTH_UI_MESSAGES.SIGN_IN_LINK}</span>
              </Link>
              <Link
                to={ROUTES.REGISTER}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{AUTH_UI_MESSAGES.SIGN_UP_LINK}</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
