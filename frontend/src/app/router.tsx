import { createBrowserRouter } from 'react-router-dom';
import { GuestOnlyRoute } from '../features/auth/components/GuestOnlyRoute';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { DashboardPage } from '../features/blogs/pages/DashboardPage';
import { ROUTES } from '../shared/constants/routes';
import { HomePage } from '../shared/pages/HomePage';
import { NotFoundPage } from '../shared/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <HomePage />,
  },
  {
    path: ROUTES.DASHBOARD,
    element: <DashboardPage />,
  },
  {
    element: <GuestOnlyRoute />,
    children: [
      {
        path: ROUTES.REGISTER,
        element: <RegisterPage />,
      },
      {
        path: ROUTES.LOGIN,
        element: <LoginPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
