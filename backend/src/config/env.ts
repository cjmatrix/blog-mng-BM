import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://localhost:27017/blog_management'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  REDIS_URL: z.string().optional(),
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  BREVO_API_KEY: z.string().default(''),
  BREVO_SENDER_EMAIL: z.string().email().default('noreply@blogmng.local'),
  BREVO_SENDER_NAME: z.string().default('Blog Management'),
  ENABLE_EMAIL_WORKER: z
    .enum(['true', 'false'])
    .default('true')
    .transform((val) => val === 'true'),
  OTP_EXPIRY_SECONDS: z.coerce.number().int().min(60).max(3600).default(600),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce
    .number()
    .int()
    .min(10)
    .max(600)
    .default(60),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev_access_secret_change_in_production'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev_refresh_secret_change_in_production'),
  JWT_ACCESS_EXPIRES_IN_SECONDS: z.coerce
    .number()
    .int()
    .min(60)
    .max(86400)
    .default(900),
  JWT_REFRESH_EXPIRES_IN_SECONDS: z.coerce
    .number()
    .int()
    .min(300)
    .max(2592000)
    .default(604800),
  MAX_ACTIVE_SESSIONS: z.coerce.number().int().min(1).max(20).default(5),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_FOLDER: z.string().default('blog-mng/posts'),
  CLOUDINARY_UPLOAD_PRESET: z.string().default(''),
  CLOUDINARY_ALLOWED_FORMATS: z.string().default('jpg,jpeg,png,webp,gif'),
  CLOUDINARY_MAX_FILE_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(5 * 1024 * 1024),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment variables:',
    parsed.error.flatten().fieldErrors,
  );
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
