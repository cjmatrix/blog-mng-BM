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
  EMAIL_ALREADY_REGISTERED: 'Email is already registered',
  EMAIL_ALREADY_IN_USE: 'Email is already in use',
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
} as const;
