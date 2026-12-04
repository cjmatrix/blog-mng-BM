import { Router } from 'express';
import { validateRequest } from '../../../common/middleware/validateRequest';
import { AuthController } from '../controllers/auth.controller';
import { registerUserSchema } from '../dtos/registerUser.dto';


export function createAuthRouter(authController: AuthController): Router {
  const router = Router();

  router.post(
    '/register',
    validateRequest({ body: registerUserSchema }),
    authController.register,
  );

  return router;
}
