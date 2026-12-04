import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../common/errors/AppError';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { AUTH_MESSAGES, BLOG_MESSAGES } from '../../../constants/messages';
import type {
  CreateBlogDto,
  ListBlogsQueryDto,
  UpdateBlogDto,
} from '../dtos/blog.dto';
import type { IBlogService } from '../interfaces/IBlogService';

export class BlogController {
  constructor(private readonly blogService: IBlogService) {}

  getUploadSignature = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    try {
      const userId = this.requireAuthenticatedUserId(req);
      const signature = this.blogService.getUploadSignature(userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: BLOG_MESSAGES.UPLOAD_SIGNATURE_CREATED,
        data: signature,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authorId = this.requireAuthenticatedUserId(req);
      const dto = req.body as CreateBlogDto;
      const blog = await this.blogService.createBlog(authorId, dto);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: BLOG_MESSAGES.BLOG_CREATED,
        data: { blog },
      });
    } catch (error) {
      next(error);
    }
  };

  list = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery ?? req.query) as ListBlogsQueryDto;
      const result = await this.blogService.listBlogs(query);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: BLOG_MESSAGES.BLOGS_FETCHED,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const blog = await this.blogService.getBlogById(String(req.params.id));

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: BLOG_MESSAGES.BLOG_FETCHED,
        data: { blog },
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireAuthenticatedUserId(req);
      const dto = req.body as UpdateBlogDto;
      const blog = await this.blogService.updateBlog(
        String(req.params.id),
        userId,
        dto,
      );

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: BLOG_MESSAGES.BLOG_UPDATED,
        data: { blog },
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireAuthenticatedUserId(req);
      await this.blogService.deleteBlog(String(req.params.id), userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: BLOG_MESSAGES.BLOG_DELETED,
      });
    } catch (error) {
      next(error);
    }
  };

  private requireAuthenticatedUserId(req: Request): string {
    const userId = req.user?.sub;
    if (!userId) {
      throw new AppError(
        AUTH_MESSAGES.ACCESS_TOKEN_MISSING,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }
    return userId;
  }
}
