export interface WelcomeEmailJobData {
  email: string;
  name: string;
}

export interface OtpEmailJobData {
  email: string;
  name: string;
  otp: string;
  expiresInMinutes: number;
}

export type EmailJobData = WelcomeEmailJobData | OtpEmailJobData;

/**
 * Queue producer contract for asynchronous email dispatch (DIP).
 */
export interface IEmailQueue {
  enqueueOtpEmail(data: OtpEmailJobData): Promise<void>;
  enqueueWelcomeEmail(data: WelcomeEmailJobData): Promise<void>;
  close(): Promise<void>;
}
