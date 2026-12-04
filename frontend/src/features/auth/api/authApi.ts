import { httpClient } from '../../../shared/api/httpClient';
import type {
  AuthTokensResponse,
  AuthUserResponse,
  LoginPayload,
  LogoutPayload,
  LogoutResponse,
  OtpSentResponse,
  RegisterUserPayload,
  ResendOtpPayload,
  VerifyOtpPayload,
  VerifyOtpResponse,
} from '../types/auth.types';

export const authApi = {
  async registerUser(payload: RegisterUserPayload): Promise<OtpSentResponse> {
    const response = await httpClient.post<OtpSentResponse>(
      '/auth/register',
      payload,
    );
    return response.data;
  },

  async verifyOtp(payload: VerifyOtpPayload): Promise<VerifyOtpResponse> {
    const response = await httpClient.post<VerifyOtpResponse>(
      '/auth/verify-otp',
      payload,
    );
    return response.data;
  },

  async resendOtp(payload: ResendOtpPayload): Promise<OtpSentResponse> {
    const response = await httpClient.post<OtpSentResponse>(
      '/auth/resend-otp',
      payload,
    );
    return response.data;
  },

  async login(payload: LoginPayload): Promise<AuthTokensResponse> {
    const response = await httpClient.post<AuthTokensResponse>(
      '/auth/login',
      payload,
    );
    return response.data;
  },

  async refreshAccessToken(): Promise<AuthTokensResponse> {
    const response = await httpClient.post<AuthTokensResponse>(
      '/auth/refresh-token',
    );
    return response.data;
  },

  async getCurrentUser(): Promise<AuthUserResponse> {
    const response = await httpClient.get<AuthUserResponse>('/auth/me');
    return response.data;
  },

  async logout(payload: LogoutPayload = {}): Promise<LogoutResponse> {
    const response = await httpClient.post<LogoutResponse>(
      '/auth/logout',
      payload,
    );
    return response.data;
  },
};
