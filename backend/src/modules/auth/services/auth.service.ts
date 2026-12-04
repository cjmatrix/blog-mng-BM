import crypto from "node:crypto";
import { AppError } from "../../../common/errors/AppError";
import { env } from "../../../config/env";
import { HTTP_STATUS } from "../../../constants/httpStatus";
import { AUTH_MESSAGES } from "../../../constants/messages";
import { IEmailQueue } from "../../email/interfaces/IEmailQueue";
import { AuthTokensResult, LoginDto, SessionMetadata } from "../dtos/login.dto";
import {
  OtpSentResponseDto,
  RegisterUserDto,
  ResendOtpDto,
  UserResponseDto,
  VerifyOtpDto,
} from '../dtos/registerUser.dto';
import type { IAuthService } from '../interfaces/IAuthService';
import type { IOtpRepository } from '../interfaces/IOtpRepository';
import type { IPasswordHasher } from '../interfaces/IPasswordHasher';
import type { IRefreshTokenRepository } from '../interfaces/IRefreshTokenRepository';
import type {
  ITokenService,
  RefreshTokenPayload,
} from '../interfaces/ITokenService';
import type {
  IUserRepository,
  UserEntity,
} from '../interfaces/IUserRepository';

export interface AuthOtpConfig {
  otpExpirySeconds?: number;
  resendCooldownSeconds?: number;
  maxAttempts?: number;
  refreshTokenTtlSeconds?: number;
  maxActiveSessions?: number;
}

export class AuthService implements IAuthService {
  private readonly otpExpirySeconds: number;
  private readonly resendCooldownSeconds: number;
  private readonly maxAttempts: number;
  private readonly refreshTokenTtlSeconds: number;
  private readonly maxActiveSessions: number;

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly otpRepository: IOtpRepository,
    private readonly emailQueue: IEmailQueue,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
    otpConfig: AuthOtpConfig = {},
  ) {
    this.otpExpirySeconds =
      otpConfig.otpExpirySeconds ?? env.OTP_EXPIRY_SECONDS;
    this.resendCooldownSeconds =
      otpConfig.resendCooldownSeconds ?? env.OTP_RESEND_COOLDOWN_SECONDS;
    this.maxAttempts = otpConfig.maxAttempts ?? env.OTP_MAX_ATTEMPTS;
    this.refreshTokenTtlSeconds =
      otpConfig.refreshTokenTtlSeconds ?? env.JWT_REFRESH_EXPIRES_IN_SECONDS;
    this.maxActiveSessions =
      otpConfig.maxActiveSessions ?? env.MAX_ACTIVE_SESSIONS;
  }

  async registerUser(dto: RegisterUserDto): Promise<OtpSentResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new AppError(
        AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
        HTTP_STATUS.CONFLICT,
        [{ field: "email", message: AUTH_MESSAGES.EMAIL_ALREADY_IN_USE }],
      );
    }

    const trimmedName = dto.name.trim();
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const otp = this.generateOtp();

    await this.otpRepository.savePendingRegistration(
      {
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
        otpHash: this.hashDigest(otp),
        attempts: 0,
        lastSentAt: Date.now(),
      },
      this.otpExpirySeconds,
    );

    await this.enqueueOtpEmailOrRollback(normalizedEmail, trimmedName, otp);

    return {
      email: normalizedEmail,
      expiresInSeconds: this.otpExpirySeconds,
    };
  }

  async verifyRegistrationOtp(dto: VerifyOtpDto): Promise<UserResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      await this.otpRepository.deletePendingRegistration(normalizedEmail);
      throw new AppError(
        AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
        HTTP_STATUS.CONFLICT,
        [{ field: "email", message: AUTH_MESSAGES.EMAIL_ALREADY_IN_USE }],
      );
    }

    const pending =
      await this.otpRepository.getPendingRegistration(normalizedEmail);
    if (!pending) {
      throw new AppError(
        AUTH_MESSAGES.OTP_EXPIRED_OR_NOT_FOUND,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: "otp", message: AUTH_MESSAGES.OTP_EXPIRED_OR_NOT_FOUND }],
      );
    }

    if (pending.attempts >= this.maxAttempts) {
      await this.otpRepository.deletePendingRegistration(normalizedEmail);
      throw new AppError(
        AUTH_MESSAGES.OTP_MAX_ATTEMPTS_EXCEEDED,
        HTTP_STATUS.TOO_MANY_REQUESTS,
        [{ field: "otp", message: AUTH_MESSAGES.OTP_MAX_ATTEMPTS_EXCEEDED }],
      );
    }

    if (!this.timingSafeHashMatch(dto.otp.trim(), pending.otpHash)) {
      const nextAttempts = pending.attempts + 1;
      if (nextAttempts >= this.maxAttempts) {
        await this.otpRepository.deletePendingRegistration(normalizedEmail);
        throw new AppError(
          AUTH_MESSAGES.OTP_MAX_ATTEMPTS_EXCEEDED,
          HTTP_STATUS.TOO_MANY_REQUESTS,
          [{ field: "otp", message: AUTH_MESSAGES.OTP_MAX_ATTEMPTS_EXCEEDED }],
        );
      }

      await this.otpRepository.updatePendingRegistration({
        ...pending,
        attempts: nextAttempts,
      });

      throw new AppError(AUTH_MESSAGES.OTP_INVALID, HTTP_STATUS.BAD_REQUEST, [
        { field: "otp", message: AUTH_MESSAGES.OTP_INVALID },
      ]);
    }

    const createdUser = await this.userRepository.create({
      name: pending.name,
      email: pending.email,
      passwordHash: pending.passwordHash,
      isVerified: true,
    });

    await this.otpRepository.deletePendingRegistration(normalizedEmail);

    try {
      await this.emailQueue.enqueueWelcomeEmail({
        email: createdUser.email,
        name: createdUser.name,
      });
    } catch (error) {
      console.error("Failed to enqueue welcome email:", error);
    }

    return this.toResponseDto(createdUser);
  }

  async resendRegistrationOtp(dto: ResendOtpDto): Promise<OtpSentResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new AppError(
        AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
        HTTP_STATUS.CONFLICT,
        [{ field: "email", message: AUTH_MESSAGES.EMAIL_ALREADY_IN_USE }],
      );
    }

    const pending =
      await this.otpRepository.getPendingRegistration(normalizedEmail);
    if (!pending) {
      throw new AppError(
        AUTH_MESSAGES.OTP_EXPIRED_OR_NOT_FOUND,
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    const elapsedSeconds = Math.floor((Date.now() - pending.lastSentAt) / 1000);
    if (elapsedSeconds < this.resendCooldownSeconds) {
      const waitSeconds = this.resendCooldownSeconds - elapsedSeconds;
      throw new AppError(
        AUTH_MESSAGES.OTP_RESEND_COOLDOWN(waitSeconds),
        HTTP_STATUS.TOO_MANY_REQUESTS,
      );
    }

    const otp = this.generateOtp();
    await this.otpRepository.savePendingRegistration(
      {
        ...pending,
        otpHash: this.hashDigest(otp),
        attempts: 0,
        lastSentAt: Date.now(),
      },
      this.otpExpirySeconds,
    );

    await this.emailQueue.enqueueOtpEmail({
      email: normalizedEmail,
      name: pending.name,
      otp,
      expiresInMinutes: Math.ceil(this.otpExpirySeconds / 60),
    });

    return {
      email: normalizedEmail,
      expiresInSeconds: this.otpExpirySeconds,
    };
  }

  async login(
    dto: LoginDto,
    meta: SessionMetadata = {},
  ): Promise<AuthTokensResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmailForAuth(normalizedEmail);

    if (!user) {
      throw new AppError(
        AUTH_MESSAGES.INVALID_CREDENTIALS,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    const isPasswordValid = await this.passwordHasher.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new AppError(
        AUTH_MESSAGES.INVALID_CREDENTIALS,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    if (!user.isVerified) {
      throw new AppError(
        AUTH_MESSAGES.ACCOUNT_NOT_VERIFIED,
        HTTP_STATUS.FORBIDDEN,
      );
    }

    const sessionId = crypto.randomUUID();
    return this.issueSessionTokens(user, sessionId, Date.now(), meta);
  }

  async refreshAccessToken(
    refreshToken: string,
    meta: SessionMetadata = {},
  ): Promise<AuthTokensResult> {
    if (!refreshToken) {
      throw new AppError(
        AUTH_MESSAGES.REFRESH_TOKEN_MISSING,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    const payload = this.tokenService.verifyRefreshToken(refreshToken);
    const session = await this.refreshTokenRepository.findSession(
      payload.sub,
      payload.sessionId,
    );

    if (!session) {
      throw new AppError(
        AUTH_MESSAGES.REFRESH_TOKEN_INVALID,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    const isJtiValid = session.jti === payload.jti;
    const isTokenValid = this.timingSafeHashMatch(
      refreshToken,
      session.tokenHash,
    );

    if (!isJtiValid || !isTokenValid) {
      await this.refreshTokenRepository.deleteSession(
        payload.sub,
        payload.sessionId,
      );
      throw new AppError(
        AUTH_MESSAGES.REFRESH_TOKEN_REUSE_DETECTED,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      await this.refreshTokenRepository.deleteSession(
        payload.sub,
        payload.sessionId,
      );
      throw new AppError(
        AUTH_MESSAGES.REFRESH_TOKEN_INVALID,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    return this.issueSessionTokens(user, payload.sessionId, session.createdAt, {
      userAgent: meta.userAgent ?? session.userAgent,
      ipAddress: meta.ipAddress ?? session.ipAddress,
    });
  }

  async logout(refreshToken?: string, allDevices = false): Promise<void> {
    if (!refreshToken) {
      return;
    }

    let payload: RefreshTokenPayload;
    try {
      payload = this.tokenService.verifyRefreshToken(refreshToken);
    } catch {
      return;
    }

    if (allDevices) {
      await this.refreshTokenRepository.deleteAllUserSessions(payload.sub);
      return;
    }

    await this.refreshTokenRepository.deleteSession(
      payload.sub,
      payload.sessionId,
    );
  }

  async getCurrentUser(userId: string): Promise<UserResponseDto> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError(
        AUTH_MESSAGES.USER_NOT_FOUND,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    return this.toResponseDto(user);
  }

  private async issueSessionTokens(
    user: UserEntity,
    sessionId: string,
    createdAt: number,
    meta: SessionMetadata,
  ): Promise<AuthTokensResult> {
    const jti = crypto.randomUUID();
    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    });
    const refreshToken = this.tokenService.signRefreshToken({
      sub: user.id,
      sessionId,
      jti,
    });

    await this.refreshTokenRepository.saveSession(
      {
        userId: user.id,
        sessionId,
        jti,
        tokenHash: this.hashDigest(refreshToken),
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
        createdAt,
        updatedAt: Date.now(),
      },
      this.refreshTokenTtlSeconds,
      this.maxActiveSessions,
    );

    return {
      user: this.toResponseDto(user),
      accessToken,
      refreshToken,
    };
  }

  private async enqueueOtpEmailOrRollback(
    email: string,
    name: string,
    otp: string,
  ): Promise<void> {
    try {
      await this.emailQueue.enqueueOtpEmail({
        email,
        name,
        otp,
        expiresInMinutes: Math.ceil(this.otpExpirySeconds / 60),
      });
    } catch (error) {
      await this.otpRepository.deletePendingRegistration(email);
      throw error;
    }
  }

  private generateOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private hashDigest(value: string): string {
    return crypto.createHash("sha256").update(value).digest("hex");
  }

  private timingSafeHashMatch(candidate: string, storedHash: string): boolean {
    const candidateBuffer = Buffer.from(this.hashDigest(candidate), "hex");
    const storedBuffer = Buffer.from(storedHash, "hex");
    if (candidateBuffer.length !== storedBuffer.length) {
      return false;
    }
    return crypto.timingSafeEqual(candidateBuffer, storedBuffer);
  }

  private toResponseDto(user: UserEntity): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
