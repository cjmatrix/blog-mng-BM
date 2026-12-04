import { BrevoClient } from '@getbrevo/brevo';
import { AppError } from '../../../common/errors/AppError';
import { env } from '../../../config/env';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { EMAIL_MESSAGES } from '../../../constants/messages';
import type {
  IEmailProvider,
  SendEmailPayload,
} from '../interfaces/IEmailProvider';

export interface BrevoEmailProviderConfig {
  apiKey?: string;
  senderEmail?: string;
  senderName?: string;
  client?: BrevoClient;
}

export class BrevoEmailProvider implements IEmailProvider {
  private readonly apiKey: string;
  private readonly senderEmail: string;
  private readonly senderName: string;
  private readonly client: BrevoClient | null;

  constructor(config: BrevoEmailProviderConfig = {}) {
    this.apiKey = config.apiKey ?? env.BREVO_API_KEY;
    this.senderEmail = config.senderEmail ?? env.BREVO_SENDER_EMAIL;
    this.senderName = config.senderName ?? env.BREVO_SENDER_NAME;
    this.client =
      config.client ??
      (this.apiKey ? new BrevoClient({ apiKey: this.apiKey }) : null);
  }

  async sendEmail(payload: SendEmailPayload): Promise<void> {
    if (!this.client) {
      throw new AppError(
        EMAIL_MESSAGES.BREVO_API_KEY_MISSING,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
      );
    }

    await this.client.transactionalEmails.sendTransacEmail({
      sender: {
        email: this.senderEmail,
        name: this.senderName,
      },
      to: payload.to,
      subject: payload.subject,
      htmlContent: payload.htmlContent,
      ...(payload.textContent ? { textContent: payload.textContent } : {}),
    });
  }
}
