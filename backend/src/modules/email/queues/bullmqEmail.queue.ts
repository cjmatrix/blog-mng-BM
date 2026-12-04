import { type ConnectionOptions, Queue } from 'bullmq';
import type IORedis from 'ioredis';
import { EMAIL_JOB_NAMES, EMAIL_QUEUE_NAME } from '../../../constants/queues';
import type {
  EmailJobData,
  IEmailQueue,
  OtpEmailJobData,
  WelcomeEmailJobData,
} from '../interfaces/IEmailQueue';

/**
 * BullMQ + ioredis queue producer for offloading email delivery to workers.
 */
export class BullmqEmailQueue implements IEmailQueue {
  private readonly queue: Queue<EmailJobData>;

  constructor(
    private readonly connection: IORedis,
    queue?: Queue<EmailJobData>,
  ) {
    this.queue =
      queue ??
      new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
        connection: connection as unknown as ConnectionOptions,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      });
  }

  async enqueueOtpEmail(data: OtpEmailJobData): Promise<void> {
    await this.queue.add(EMAIL_JOB_NAMES.OTP_VERIFICATION_EMAIL, data);
  }

  async enqueueWelcomeEmail(data: WelcomeEmailJobData): Promise<void> {
    await this.queue.add(EMAIL_JOB_NAMES.WELCOME_EMAIL, data);
  }

  async close(): Promise<void> {
    await this.queue.close();
    await this.connection.quit();
  }
}
