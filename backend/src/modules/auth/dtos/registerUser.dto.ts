import { z } from 'zod';
import { AUTH_VALIDATION_MESSAGES } from '../../../constants/messages';

export type UserRole = 'user' | 'admin';

export const registerUserSchema = z.object({
  name: z
    .string(AUTH_VALIDATION_MESSAGES.NAME_REQUIRED)
    .trim()
    .min(2, AUTH_VALIDATION_MESSAGES.NAME_MIN)
    .max(100, AUTH_VALIDATION_MESSAGES.NAME_MAX),
  email: z
    .string(AUTH_VALIDATION_MESSAGES.EMAIL_REQUIRED)
    .trim()
    .toLowerCase()
    .email(AUTH_VALIDATION_MESSAGES.EMAIL_INVALID)
    .max(255, AUTH_VALIDATION_MESSAGES.EMAIL_MAX),
  password: z
    .string(AUTH_VALIDATION_MESSAGES.PASSWORD_REQUIRED)
    .min(8, AUTH_VALIDATION_MESSAGES.PASSWORD_MIN)
    .max(128, AUTH_VALIDATION_MESSAGES.PASSWORD_MAX)
    .regex(/[A-Z]/, AUTH_VALIDATION_MESSAGES.PASSWORD_UPPERCASE)
    .regex(/[a-z]/, AUTH_VALIDATION_MESSAGES.PASSWORD_LOWERCASE)
    .regex(/[0-9]/, AUTH_VALIDATION_MESSAGES.PASSWORD_NUMBER),
});

export type RegisterUserDto = z.infer<typeof registerUserSchema>;

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}
