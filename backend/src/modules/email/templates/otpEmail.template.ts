import { EMAIL_MESSAGES } from '../../../constants/messages';
import { escapeHtml } from './htmlEscape';
import type { EmailTemplateContent } from './welcomeEmail.template';

/**
 * Builds the transactional OTP verification email content for registration.
 */
export function buildOtpEmailTemplate(
  name: string,
  otp: string,
  expiresInMinutes: number,
): EmailTemplateContent {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);

  return {
    subject: EMAIL_MESSAGES.OTP_SUBJECT,
    htmlContent: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <h2>Verify your email address</h2>
        <p>Hi ${safeName},</p>
        <p>Use the verification code below to complete your Blog Management registration:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #4f46e5; margin: 20px 0;">
          ${safeOtp}
        </p>
        <p>This code expires in ${expiresInMinutes} minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `.trim(),
    textContent: `Hi ${name}, your Blog Management verification code is ${otp}. It expires in ${expiresInMinutes} minutes.`,
  };
}
