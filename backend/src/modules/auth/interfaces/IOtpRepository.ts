export interface PendingRegistration {
  name: string;
  email: string;
  passwordHash: string;
  otpHash: string;
  attempts: number;
  lastSentAt: number;
}


export interface IOtpRepository {
  savePendingRegistration(
    data: PendingRegistration,
    ttlSeconds: number,
  ): Promise<void>;
  getPendingRegistration(email: string): Promise<PendingRegistration | null>;
  updatePendingRegistration(data: PendingRegistration): Promise<void>;
  deletePendingRegistration(email: string): Promise<void>;
  close(): Promise<void>;
}
