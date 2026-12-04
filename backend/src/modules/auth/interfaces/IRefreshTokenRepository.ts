export interface RefreshSessionRecord {
  userId: string;
  sessionId: string;
  jti: string;
  tokenHash: string;
  userAgent?: string;
  ipAddress?: string;
  createdAt: number;
  updatedAt: number;
}

export interface IRefreshTokenRepository {
  saveSession(
    session: RefreshSessionRecord,
    ttlSeconds: number,
    maxSessions?: number,
  ): Promise<void>;
  findSession(
    userId: string,
    sessionId: string,
  ): Promise<RefreshSessionRecord | null>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  deleteAllUserSessions(userId: string): Promise<void>;
  close(): Promise<void>;
}
