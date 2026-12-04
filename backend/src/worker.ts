import { createEmailModule } from './modules/email/email.container';

async function bootstrapWorker(): Promise<void> {
  const emailModule = createEmailModule();
  const workerHandle = emailModule.startWorker();

  console.log('Standalone email BullMQ worker started');

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`${signal} received. Closing email worker...`);
    await workerHandle.close();
    await emailModule.emailQueue.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrapWorker().catch((error) => {
  console.error('Failed to start email worker:', error);
  process.exit(1);
});
