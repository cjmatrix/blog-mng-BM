import { z } from 'zod';
import { AUTH_VALIDATION_MESSAGES } from '../../../constants/messages';
import { emailSchema, type UserResponseDto } from './registerUser.dto';

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: AUTH_VALIDATION_MESSAGES.PASSWORD_REQUIRED })
    .min(1, AUTH_VALIDATION_MESSAGES.PASSWORD_REQUIRED)
    .max(128, AUTH_VALIDATION_MESSAGES.PASSWORD_MAX),
});

export const logoutSchema = z
  .object({
    allDevices: z.boolean().optional(),
  })
  .optional()
  .default({});

export type LoginDto = z.infer<typeof loginSchema>;
export type LogoutDto = z.infer<typeof logoutSchema>;

export interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

export interface AuthTokensResult {
  user: UserResponseDto;
  accessToken: string;
  refreshToken: string;
}
