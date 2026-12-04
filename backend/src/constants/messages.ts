export const COMMON_MESSAGES = {
  VALIDATION_FAILED: 'Validation failed',
  INTERNAL_SERVER_ERROR: 'Internal server error',
  ROUTE_NOT_FOUND: (method: string, url: string) =>
    `Route ${method} ${url} not found`,
  DUPLICATE_VALUE: (fieldLabel: string) => `Duplicate value for ${fieldLabel}`,
  FIELD_ALREADY_IN_USE: (field: string) => `${field} is already in use`,
} as const;

export const AUTH_MESSAGES = {
  USER_REGISTERED: 'User registered successfully',
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logged out successfully',
  TOKEN_REFRESHED: 'Access token refreshed successfully',
  USER_FETCHED: 'Authenticated user fetched successfully',
  ACCESS_TOKEN_MISSING: 'Authentication required',
  ACCESS_TOKEN_INVALID: 'Invalid or expired access token',
  USER_NOT_FOUND: 'User not found',
  INVALID_CREDENTIALS: 'Invalid email or password',
  ACCOUNT_NOT_VERIFIED: 'Please verify your email before logging in',
  REFRESH_TOKEN_MISSING: 'Refresh token is required',
  REFRESH_TOKEN_INVALID: 'Invalid or expired refresh token',
  REFRESH_TOKEN_REUSE_DETECTED:
    'Refresh token reuse detected. Session has been revoked.',
  OTP_SENT: 'Verification OTP sent to your email',
  OTP_RESENT: 'A new verification OTP has been sent to your email',
  OTP_VERIFIED_AND_REGISTERED:
    'Email verified and user registered successfully',
  OTP_EXPIRED_OR_NOT_FOUND:
    'Verification OTP has expired or no pending registration was found',
  OTP_INVALID: 'Invalid verification OTP',
  OTP_MAX_ATTEMPTS_EXCEEDED:
    'Maximum OTP verification attempts exceeded. Please register again.',
  OTP_RESEND_COOLDOWN: (seconds: number) =>
    `Please wait ${seconds} seconds before requesting a new OTP`,
  EMAIL_ALREADY_REGISTERED: 'Email is already registered',
  EMAIL_ALREADY_IN_USE: 'Email is already in use',
} as const;

export const EMAIL_MESSAGES = {
  WELCOME_SUBJECT: 'Welcome to Blog Management!',
  OTP_SUBJECT: 'Your Blog Management verification code',
  BREVO_API_KEY_MISSING:
    'BREVO_API_KEY is not configured; cannot send transactional email',
} as const;

export const AUTH_VALIDATION_MESSAGES = {
  NAME_REQUIRED: 'Name is required',
  NAME_MIN: 'Name must be at least 2 characters long',
  NAME_MAX: 'Name must not exceed 100 characters',
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Invalid email address',
  EMAIL_MAX: 'Email must not exceed 255 characters',
  PASSWORD_REQUIRED: 'Password is required',
  PASSWORD_MIN: 'Password must be at least 8 characters long',
  PASSWORD_MAX: 'Password must not exceed 128 characters',
  PASSWORD_UPPERCASE: 'Password must contain at least one uppercase letter',
  PASSWORD_LOWERCASE: 'Password must contain at least one lowercase letter',
  PASSWORD_NUMBER: 'Password must contain at least one number',
  OTP_REQUIRED: 'OTP is required',
  OTP_FORMAT: 'OTP must be a 6-digit code',
} as const;
