export type UserRole = 'user' | 'admin';

export interface RegisterUserPayload {
  name: string;
  email: string;
  password: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface ResendOtpPayload {
  email: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LogoutPayload {
  allDevices?: boolean;
}

export interface OtpSentData {
  email: string;
  expiresInSeconds: number;
}

export interface OtpSentResponse {
  success: boolean;
  message: string;
  data: OtpSentData;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VerifyOtpResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
  };
}

export interface AuthUserResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
  };
}

export type AuthTokensResponse = AuthUserResponse;

export interface LogoutResponse {
  success: boolean;
  message: string;
}
