import { AuthController } from './controllers/auth.controller';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { BcryptPasswordHasher } from './services/bcryptPasswordHasher';

export interface AuthModule {
  userRepository: UserRepository;
  passwordHasher: BcryptPasswordHasher;
  authService: AuthService;
  authController: AuthController;
}

export function createAuthModule(): AuthModule {
  const userRepository = new UserRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const authService = new AuthService(userRepository, passwordHasher);
  const authController = new AuthController(authService);

  return {
    userRepository,
    passwordHasher,
    authService,
    authController,
  };
}
