import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { createRedisConnection } from '../../config/redis';
import { IEmailProvider } from './interfaces/IEmailProvider';
import { EmailJobData, IEmailQueue } from './interfaces/IEmailQueue';
import { BrevoEmailProvider } from './providers/brevoEmail.provider';
import { BullmqEmailQueue } from './queues/bullmqEmail.queue';
import { createEmailWorker } from './workers/email.worker';

export interface EmailModule {
  emailProvider: IEmailProvider;
  emailQueue: IEmailQueue;
  startWorker: () => {
    worker: Worker<EmailJobData>;
    close: () => Promise<void>;
  };
}

/**
 * Composition root for email delivery and BullMQ worker setup.
 */
export function createEmailModule(
  queueConnection: IORedis = createRedisConnection(),
): EmailModule {
  const emailProvider = new BrevoEmailProvider();
  const emailQueue = new BullmqEmailQueue(queueConnection);

  const startWorker = () => {
    const workerConnection = createRedisConnection();
    const worker = createEmailWorker(workerConnection, emailProvider);

    return {
      worker,
      close: async () => {
        await worker.close();
        await workerConnection.quit();
      },
    };
  };

  return {
    emailProvider,
    emailQueue,
    startWorker,
  };
}
