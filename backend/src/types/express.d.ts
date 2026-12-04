import { AccessTokenPayload } from '../modules/auth/interfaces/ITokenService';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      validatedQuery?: unknown;
    }
  }
}
