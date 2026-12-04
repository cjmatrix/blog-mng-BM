import type {
  AuthTokensResult,
  LoginDto,
  SessionMetadata,
} from '../dtos/login.dto';
import type {
  OtpSentResponseDto,
  RegisterUserDto,
  ResendOtpDto,
  UserResponseDto,
  VerifyOtpDto,
} from '../dtos/registerUser.dto';

export interface IAuthService {
  registerUser(dto: RegisterUserDto): Promise<OtpSentResponseDto>;
  verifyRegistrationOtp(dto: VerifyOtpDto): Promise<UserResponseDto>;
  resendRegistrationOtp(dto: ResendOtpDto): Promise<OtpSentResponseDto>;
  login(dto: LoginDto, meta?: SessionMetadata): Promise<AuthTokensResult>;
  refreshAccessToken(
    refreshToken: string,
    meta?: SessionMetadata,
  ): Promise<AuthTokensResult>;
  logout(refreshToken?: string, allDevices?: boolean): Promise<void>;
  getCurrentUser(userId: string): Promise<UserResponseDto>;
}
