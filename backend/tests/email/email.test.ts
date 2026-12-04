import type { BrevoClient } from '@getbrevo/brevo';
import type { Queue } from 'bullmq';
import type IORedis from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import { EMAIL_JOB_NAMES } from '../../src/constants/queues';
import type { IEmailProvider } from '../../src/modules/email/interfaces/IEmailProvider';
import type { EmailJobData } from '../../src/modules/email/interfaces/IEmailQueue';
import { BrevoEmailProvider } from '../../src/modules/email/providers/brevoEmail.provider';
import { BullmqEmailQueue } from '../../src/modules/email/queues/bullmqEmail.queue';
import { buildOtpEmailTemplate } from '../../src/modules/email/templates/otpEmail.template';
import { buildWelcomeEmailTemplate } from '../../src/modules/email/templates/welcomeEmail.template';
import { processEmailJob } from '../../src/modules/email/workers/email.worker';

describe('Email module (Brevo + BullMQ)', () => {
  it('buildWelcomeEmailTemplate escapes HTML in user name', () => {
    const template = buildWelcomeEmailTemplate('<script>alert(1)</script>');

    expect(template.subject).toBe('Welcome to Blog Management!');
    expect(template.htmlContent).not.toContain('<script>');
    expect(template.htmlContent).toContain(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    );
    expect(template.textContent).toContain('<script>alert(1)</script>');
  });

  it('buildOtpEmailTemplate includes OTP code and expiry minutes', () => {
    const template = buildOtpEmailTemplate('Alice', '482910', 10);

    expect(template.subject).toBe('Your Blog Management verification code');
    expect(template.htmlContent).toContain('482910');
    expect(template.htmlContent).toContain('10 minutes');
    expect(template.textContent).toContain('482910');
  });

  it('BrevoEmailProvider sends transactional email via BrevoClient', async () => {
    const sendTransacEmail = vi.fn().mockResolvedValue({ messageId: 'msg-1' });
    const mockClient = {
      transactionalEmails: { sendTransacEmail },
    } as unknown as BrevoClient;

    const provider = new BrevoEmailProvider({
      apiKey: 'test-key',
      senderEmail: 'sender@example.com',
      senderName: 'Blog App',
      client: mockClient,
    });

    await provider.sendEmail({
      to: [{ email: 'alice@example.com', name: 'Alice' }],
      subject: 'Hello',
      htmlContent: '<p>Hi</p>',
      textContent: 'Hi',
    });

    expect(sendTransacEmail).toHaveBeenCalledWith({
      sender: { email: 'sender@example.com', name: 'Blog App' },
      to: [{ email: 'alice@example.com', name: 'Alice' }],
      subject: 'Hello',
      htmlContent: '<p>Hi</p>',
      textContent: 'Hi',
    });
  });

  it('BrevoEmailProvider throws AppError when API key is missing', async () => {
    const provider = new BrevoEmailProvider({ apiKey: '' });

    await expect(
      provider.sendEmail({
        to: [{ email: 'alice@example.com' }],
        subject: 'Hello',
        htmlContent: '<p>Hi</p>',
      }),
    ).rejects.toMatchObject({
      name: 'AppError',
      statusCode: 500,
    });
  });

  it('BullmqEmailQueue enqueues OTP and welcome email jobs', async () => {
    const add = vi.fn().mockResolvedValue({ id: 'job-1' });
    const close = vi.fn().mockResolvedValue(undefined);
    const quit = vi.fn().mockResolvedValue('OK');

    const mockQueue = { add, close } as unknown as Queue<EmailJobData>;
    const mockRedis = { quit } as unknown as IORedis;

    const emailQueue = new BullmqEmailQueue(mockRedis, mockQueue);
    await emailQueue.enqueueOtpEmail({
      email: 'alice@example.com',
      name: 'Alice',
      otp: '123456',
      expiresInMinutes: 10,
    });
    await emailQueue.enqueueWelcomeEmail({
      email: 'alice@example.com',
      name: 'Alice',
    });

    expect(add).toHaveBeenNthCalledWith(
      1,
      EMAIL_JOB_NAMES.OTP_VERIFICATION_EMAIL,
      {
        email: 'alice@example.com',
        name: 'Alice',
        otp: '123456',
        expiresInMinutes: 10,
      },
    );
    expect(add).toHaveBeenNthCalledWith(2, EMAIL_JOB_NAMES.WELCOME_EMAIL, {
      email: 'alice@example.com',
      name: 'Alice',
    });

    await emailQueue.close();
    expect(close).toHaveBeenCalledTimes(1);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('processEmailJob dispatches OTP and welcome emails through injected IEmailProvider', async () => {
    const sendEmail = vi.fn().mockResolvedValue(undefined);
    const emailProvider: IEmailProvider = { sendEmail };

    await processEmailJob(
      {
        name: EMAIL_JOB_NAMES.OTP_VERIFICATION_EMAIL,
        data: {
          email: 'alice@example.com',
          name: 'Alice',
          otp: '654321',
          expiresInMinutes: 10,
        },
      },
      emailProvider,
    );

    await processEmailJob(
      {
        name: EMAIL_JOB_NAMES.WELCOME_EMAIL,
        data: { email: 'alice@example.com', name: 'Alice' },
      },
      emailProvider,
    );

    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(sendEmail).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        to: [{ email: 'alice@example.com', name: 'Alice' }],
        subject: 'Your Blog Management verification code',
      }),
    );
    expect(sendEmail).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        to: [{ email: 'alice@example.com', name: 'Alice' }],
        subject: 'Welcome to Blog Management!',
      }),
    );
  });
});
