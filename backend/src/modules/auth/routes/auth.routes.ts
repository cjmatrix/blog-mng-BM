import { RequestHandler, Router } from 'express';
import { validateRequest } from '../../../common/middleware/validateRequest';
import { AuthController } from '../controllers/auth.controller';
import { loginSchema, logoutSchema } from "../dtos/login.dto";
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

  router.post(
    '/register',
    validateRequest({ body: registerUserSchema }),
    authController.register,
  );

  router.post(
    '/verify-otp',
    validateRequest({ body: verifyOtpSchema }),
    authController.verifyOtp,
  );

  router.post(
    '/resend-otp',
    validateRequest({ body: resendOtpSchema }),
    authController.resendOtp,
  );

  router.post(
    '/login',
    validateRequest({ body: loginSchema }),
    authController.login,
  );

  router.post("/refresh-token", authController.refreshAccessToken);

  router.post(
    '/logout',
    validateRequest({ body: logoutSchema }),
    authController.logout,
  );

  router.get('/me', authenticate, authController.me);

  return router;
}
