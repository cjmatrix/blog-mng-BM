import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import helmet from 'helmet';
import { AppError } from './common/errors/AppError';
import { errorHandler } from './common/middleware/errorHandler';
import { createGlobalApiLimiter } from './common/middleware/rateLimiter';
import { env } from './config/env';
import { HTTP_STATUS } from './constants/httpStatus';
import { COMMON_MESSAGES } from './constants/messages';
import { createAuthModule } from './modules/auth/auth.container';
import type { AuthController } from './modules/auth/controllers/auth.controller';
import { createAuthRouter } from './modules/auth/routes/auth.routes';
import { createBlogModule } from './modules/blogs/blog.container';
import type { BlogController } from './modules/blogs/controllers/blog.controller';
import { createBlogRouter } from './modules/blogs/routes/blog.routes';

export interface AppDependencies {
  authController?: AuthController;
  authenticate?: RequestHandler;
  blogController?: BlogController;
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(HTTP_STATUS.OK).json({ status: 'ok' });
  });

  const authModule =
    deps.authController && deps.authenticate ? null : createAuthModule();
  const authController = deps.authController ?? authModule?.authController;
  const authenticate = deps.authenticate ?? authModule?.authenticate;
  if (!authController || !authenticate) {
    throw new Error('Auth module dependencies are required');
  }
  const blogController =
    deps.blogController ?? createBlogModule().blogController;

  app.use('/api/v1', createGlobalApiLimiter());
  app.use('/api/v1/auth', createAuthRouter(authController, authenticate));
  app.use('/api/v1/blogs', createBlogRouter(blogController, authenticate));

  app.use((req: Request, _res: Response, next: NextFunction) => {
    next(
      new AppError(
        COMMON_MESSAGES.ROUTE_NOT_FOUND(req.method, req.originalUrl),
        HTTP_STATUS.NOT_FOUND,
      ),
    );
  });

  app.use(errorHandler);

  return app;
}
