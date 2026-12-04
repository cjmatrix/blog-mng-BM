import { Loader2 } from 'lucide-react';
import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { useAuth } from '../hooks/useAuth';

export function GuestOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
