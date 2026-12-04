export const COMMON_MESSAGES = {
  VALIDATION_FAILED: 'Validation failed',
  INTERNAL_SERVER_ERROR: 'Internal server error',
  ROUTE_NOT_FOUND: (method: string, url: string) =>
    `Route ${method} ${url} not found`,
  DUPLICATE_VALUE: (fieldLabel: string) => `Duplicate value for ${fieldLabel}`,
  FIELD_ALREADY_IN_USE: (field: string) => `${field} is already in use`,
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please try again later.',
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

export const BLOG_MESSAGES = {
  BLOG_CREATED: 'Blog post created successfully',
  BLOGS_FETCHED: 'Blog posts fetched successfully',
  BLOG_FETCHED: 'Blog post fetched successfully',
  BLOG_UPDATED: 'Blog post updated successfully',
  BLOG_DELETED: 'Blog post deleted successfully',
  BLOG_NOT_FOUND: 'Blog post not found',
  BLOG_FORBIDDEN: 'You are not allowed to modify this blog post',
  UPLOAD_SIGNATURE_CREATED:
    'Cloudinary upload signature generated successfully',
  CLOUDINARY_NOT_CONFIGURED:
    'Cloudinary credentials are not configured on the server',
  INVALID_IMAGE_SOURCE:
    'Image must be uploaded via the authorized Cloudinary upload',
  IMAGE_VERIFICATION_FAILED:
    'Uploaded image could not be verified with Cloudinary',
  IMAGE_FORMAT_NOT_ALLOWED: 'Uploaded image format is not allowed',
  IMAGE_SIZE_EXCEEDED: 'Uploaded image exceeds maximum allowed size',
} as const;

export const BLOG_VALIDATION_MESSAGES = {
  BLOG_ID_INVALID: 'Invalid blog post ID',
  TITLE_REQUIRED: 'Title is required',
  TITLE_MIN: 'Title must be at least 3 characters long',
  TITLE_MAX: 'Title must not exceed 150 characters',
  CONTENT_REQUIRED: 'Content is required',
  CONTENT_MIN: 'Content must be at least 10 characters long',
  CONTENT_MAX: 'Content must not exceed 50000 characters',
  IMAGE_REQUIRED: 'Blog image is required',
  IMAGE_URL_REQUIRED: 'Image URL is required',
  IMAGE_URL_INVALID: 'Image URL must be a valid URL',
  IMAGE_PUBLIC_ID_REQUIRED: 'Image publicId is required',
  UPDATE_BODY_EMPTY: 'At least one field must be provided to update',
} as const;
