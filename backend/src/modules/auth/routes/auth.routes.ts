import { type RequestHandler, Router } from 'express';
import {
  createAuthRefreshLimiter,
  createAuthStrictLimiter,
} from '../../../common/middleware/rateLimiter';
import { validateRequest } from '../../../common/middleware/validateRequest';
import type { AuthController } from '../controllers/auth.controller';
import { loginSchema, logoutSchema } from '../dtos/login.dto';
import {
  registerUserSchema,
  resendOtpSchema,
  verifyOtpSchema,
} from '../dtos/registerUser.dto';

export function createAuthRouter(
  authController: AuthController,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const strictAuthLimiter = createAuthStrictLimiter();
  const refreshLimiter = createAuthRefreshLimiter();

  router.post(
    '/register',
    strictAuthLimiter,
    validateRequest({ body: registerUserSchema }),
    authController.register,
  );

  router.post(
    '/verify-otp',
    strictAuthLimiter,
    validateRequest({ body: verifyOtpSchema }),
    authController.verifyOtp,
  );

  router.post(
    '/resend-otp',
    strictAuthLimiter,
    validateRequest({ body: resendOtpSchema }),
    authController.resendOtp,
  );

  router.post(
    '/login',
    strictAuthLimiter,
    validateRequest({ body: loginSchema }),
    authController.login,
  );

  router.post(
    '/refresh-token',
    refreshLimiter,
    authController.refreshAccessToken,
  );

  router.post(
    '/logout',
    validateRequest({ body: logoutSchema }),
    authController.logout,
  );

  router.get('/me', authenticate, authController.me);

  return router;
}
