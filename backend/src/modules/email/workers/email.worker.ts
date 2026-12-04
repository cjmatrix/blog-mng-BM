import { type ConnectionOptions, type Job, Worker } from 'bullmq';
import type IORedis from 'ioredis';
import { EMAIL_JOB_NAMES, EMAIL_QUEUE_NAME } from '../../../constants/queues';
import type { IEmailProvider } from '../interfaces/IEmailProvider';
import type {
  EmailJobData,
  OtpEmailJobData,
  WelcomeEmailJobData,
} from '../interfaces/IEmailQueue';
import { buildOtpEmailTemplate } from '../templates/otpEmail.template';
import { buildWelcomeEmailTemplate } from '../templates/welcomeEmail.template';

/**
 * Processes an email job by dispatching through the injected IEmailProvider.
 */
export async function processEmailJob(
  job: Pick<Job<EmailJobData>, 'name' | 'data'>,
  emailProvider: IEmailProvider,
): Promise<void> {
  if (job.name === EMAIL_JOB_NAMES.OTP_VERIFICATION_EMAIL) {
    const data = job.data as OtpEmailJobData;
    const template = buildOtpEmailTemplate(
      data.name,
      data.otp,
      data.expiresInMinutes,
    );
    await emailProvider.sendEmail({
      to: [{ email: data.email, name: data.name }],
      subject: template.subject,
      htmlContent: template.htmlContent,
      textContent: template.textContent,
    });
    return;
  }

  if (job.name === EMAIL_JOB_NAMES.WELCOME_EMAIL) {
    const data = job.data as WelcomeEmailJobData;
    const template = buildWelcomeEmailTemplate(data.name);
    await emailProvider.sendEmail({
      to: [{ email: data.email, name: data.name }],
      subject: template.subject,
      htmlContent: template.htmlContent,
      textContent: template.textContent,
    });
  }
}

/**
 * Creates a BullMQ Worker backed by ioredis to process email jobs via Brevo.
 */
export function createEmailWorker(
  connection: IORedis,
  emailProvider: IEmailProvider,
): Worker<EmailJobData> {
  const worker = new Worker<EmailJobData>(
    EMAIL_QUEUE_NAME,
    async (job) => {
      await processEmailJob(job, emailProvider);
    },
    {
      connection: connection as unknown as ConnectionOptions,
      concurrency: 5,
    },
  );

  worker.on('completed', (job) => {
    console.log(`Email job ${job.id} (${job.name}) completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Email job ${job?.id} (${job?.name}) failed:`, err.message);
  });

  return worker;
}
