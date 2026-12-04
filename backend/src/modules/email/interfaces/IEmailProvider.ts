export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface SendEmailPayload {
  to: EmailRecipient[];
  subject: string;
  htmlContent: string;
  textContent?: string;
}


export interface IEmailProvider {
  sendEmail(payload: SendEmailPayload): Promise<void>;
}
