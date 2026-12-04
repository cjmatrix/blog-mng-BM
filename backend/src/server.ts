import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { createAuthModule } from './modules/auth/auth.container';
import { createBlogModule } from './modules/blogs/blog.container';
import { createEmailModule } from './modules/email/email.container';

async function bootstrap(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const emailModule = createEmailModule();
  const workerHandle = env.ENABLE_EMAIL_WORKER
    ? emailModule.startWorker()
    : null;

  if (workerHandle) {
    console.log('Email BullMQ worker started');
  }

  const authModule = createAuthModule({
    emailQueue: emailModule.emailQueue,
  });
  const blogModule = createBlogModule();

  const app = createApp({
    authController: authModule.authController,
    authenticate: authModule.authenticate,
    blogController: blogModule.blogController,
  });
  const server = app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      if (workerHandle) {
        await workerHandle.close();
      }
      await authModule.otpRepository.close();
      await authModule.refreshTokenRepository.close();
      await emailModule.emailQueue.close();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
