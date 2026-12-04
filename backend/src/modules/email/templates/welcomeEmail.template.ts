import { EMAIL_MESSAGES } from '../../../constants/messages';
import { escapeHtml } from './htmlEscape';

export interface EmailTemplateContent {
  subject: string;
  htmlContent: string;
  textContent: string;
}

/**
 * Builds the transactional welcome email content for newly verified users.
 */
export function buildWelcomeEmailTemplate(name: string): EmailTemplateContent {
  const safeName = escapeHtml(name);

  return {
    subject: EMAIL_MESSAGES.WELCOME_SUBJECT,
    htmlContent: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <h2>Welcome to Blog Management, ${safeName}!</h2>
        <p>Your email has been verified and your account is ready.</p>
        <p>You can now start managing your posts and publishing content.</p>
      </div>
    `.trim(),
    textContent: `Welcome to Blog Management, ${name}! Your email has been verified and your account is ready.`,
  };
}
