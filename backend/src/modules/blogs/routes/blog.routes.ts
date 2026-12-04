import { type RequestHandler, Router } from 'express';
import { createUploadSignatureLimiter } from '../../../common/middleware/rateLimiter';
import { validateRequest } from '../../../common/middleware/validateRequest';
import type { BlogController } from '../controllers/blog.controller';
import {
  blogIdParamSchema,
  createBlogSchema,
  listBlogsQuerySchema,
  updateBlogSchema,
} from '../dtos/blog.dto';

export function createBlogRouter(
  blogController: BlogController,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const uploadSignatureLimiter = createUploadSignatureLimiter();

  router.post(
    '/upload-signature',
    authenticate,
    uploadSignatureLimiter,
    blogController.getUploadSignature,
  );

  router.get(
    '/',
    validateRequest({ query: listBlogsQuerySchema }),
    blogController.list,
  );

  router.get(
    '/:id',
    validateRequest({ params: blogIdParamSchema }),
    blogController.getById,
  );

  router.post(
    '/',
    authenticate,
    validateRequest({ body: createBlogSchema }),
    blogController.create,
  );

  router.patch(
    '/:id',
    authenticate,
    validateRequest({ params: blogIdParamSchema, body: updateBlogSchema }),
    blogController.update,
  );

  router.delete(
    '/:id',
    authenticate,
    validateRequest({ params: blogIdParamSchema }),
    blogController.remove,
  );

  return router;
}
