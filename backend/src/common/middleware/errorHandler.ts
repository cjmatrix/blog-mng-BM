import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../../config/env';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { COMMON_MESSAGES } from '../../constants/messages';
import { AppError } from '../errors/AppError';

interface MongoDuplicateKeyError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

function isMongoDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as MongoDuplicateKeyError).code === 11000
  );
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: COMMON_MESSAGES.VALIDATION_FAILED,
      errors: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (isMongoDuplicateKeyError(err)) {
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue) : [];
    const fieldLabel =
      duplicateFields.length > 0 ? duplicateFields.join(', ') : 'resource';
    res.status(HTTP_STATUS.CONFLICT).json({
      success: false,
      message: COMMON_MESSAGES.DUPLICATE_VALUE(fieldLabel),
      ...(duplicateFields.length > 0
        ? {
            errors: duplicateFields.map((field) => ({
              field,
              message: COMMON_MESSAGES.FIELD_ALREADY_IN_USE(field),
            })),
          }
        : {}),
    });
    return;
  }

  const isDev = env.NODE_ENV === 'development';
  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: COMMON_MESSAGES.INTERNAL_SERVER_ERROR,
    ...(isDev ? { stack: err.stack } : {}),
  });
}
