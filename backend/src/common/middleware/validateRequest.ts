import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { COMMON_MESSAGES } from '../../constants/messages';
import { AppError } from '../errors/AppError';

interface RequestSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

const REQUEST_PARTS = ['body', 'params', 'query'] as const;

/**
 * Validates incoming request sections against Zod schemas and replaces them with parsed values.
 */
export function validateRequest(schemas: RequestSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: Array<{ field: string; message: string }> = [];

    for (const part of REQUEST_PARTS) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        (req as unknown as Record<string, unknown>)[part] = result.data;
      }
    }

    if (details.length > 0) {
      next(
        new AppError(
          COMMON_MESSAGES.VALIDATION_FAILED,
          HTTP_STATUS.BAD_REQUEST,
          details,
        ),
      );
      return;
    }

    next();
  };
}
