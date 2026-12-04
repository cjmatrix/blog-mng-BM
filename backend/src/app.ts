import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppError } from './common/errors/AppError';
import { errorHandler } from './common/middleware/errorHandler';
import { env } from './config/env';
import { HTTP_STATUS } from './constants/httpStatus';
import { COMMON_MESSAGES } from './constants/messages';
import { createAuthModule } from './modules/auth/auth.container';
import { AuthController } from './modules/auth/controllers/auth.controller';
import { createAuthRouter } from './modules/auth/routes/auth.routes';

export interface AppDependencies {
  authController?: AuthController;
}


export function createApp(deps: AppDependencies = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.status(HTTP_STATUS.OK).json({ status: 'ok' });
  });

  const authController =
    deps.authController ?? createAuthModule().authController;

  app.use('/api/v1/auth', createAuthRouter(authController));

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
