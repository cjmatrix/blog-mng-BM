import { z } from 'zod';
import { AUTH_VALIDATION_MESSAGES } from '../../../constants/messages';

export type UserRole = 'user' | 'admin';

export const emailSchema = z
  .string({ required_error: AUTH_VALIDATION_MESSAGES.EMAIL_REQUIRED })
  .trim()
  .toLowerCase()
  .email(AUTH_VALIDATION_MESSAGES.EMAIL_INVALID)
  .max(255, AUTH_VALIDATION_MESSAGES.EMAIL_MAX);

export const registerUserSchema = z.object({
  name: z
    .string({ required_error: AUTH_VALIDATION_MESSAGES.NAME_REQUIRED })
    .trim()
    .min(2, AUTH_VALIDATION_MESSAGES.NAME_MIN)
    .max(100, AUTH_VALIDATION_MESSAGES.NAME_MAX),
  email: emailSchema,
  password: z
    .string({ required_error: AUTH_VALIDATION_MESSAGES.PASSWORD_REQUIRED })
    .min(8, AUTH_VALIDATION_MESSAGES.PASSWORD_MIN)
    .max(128, AUTH_VALIDATION_MESSAGES.PASSWORD_MAX)
    .regex(/[A-Z]/, AUTH_VALIDATION_MESSAGES.PASSWORD_UPPERCASE)
    .regex(/[a-z]/, AUTH_VALIDATION_MESSAGES.PASSWORD_LOWERCASE)
    .regex(/[0-9]/, AUTH_VALIDATION_MESSAGES.PASSWORD_NUMBER),
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: z
    .string({ required_error: AUTH_VALIDATION_MESSAGES.OTP_REQUIRED })
    .trim()
    .regex(/^\d{6}$/, AUTH_VALIDATION_MESSAGES.OTP_FORMAT),
});

export const resendOtpSchema = z.object({
  email: emailSchema,
});

export type RegisterUserDto = z.infer<typeof registerUserSchema>;
export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;
export type ResendOtpDto = z.infer<typeof resendOtpSchema>;

export interface OtpSentResponseDto {
  email: string;
  expiresInSeconds: number;
}

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
