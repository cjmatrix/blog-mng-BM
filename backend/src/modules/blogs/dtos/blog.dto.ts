import { z } from 'zod';
import { BLOG_VALIDATION_MESSAGES } from '../../../constants/messages';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const blogImageSchema = z.object(
  {
    url: z
      .string({ required_error: BLOG_VALIDATION_MESSAGES.IMAGE_URL_REQUIRED })
      .trim()
      .url(BLOG_VALIDATION_MESSAGES.IMAGE_URL_INVALID),
    publicId: z
      .string({
        required_error: BLOG_VALIDATION_MESSAGES.IMAGE_PUBLIC_ID_REQUIRED,
      })
      .trim()
      .min(1, BLOG_VALIDATION_MESSAGES.IMAGE_PUBLIC_ID_REQUIRED),
  },
  { required_error: BLOG_VALIDATION_MESSAGES.IMAGE_REQUIRED },
);

export const createBlogSchema = z.object({
  title: z
    .string({ required_error: BLOG_VALIDATION_MESSAGES.TITLE_REQUIRED })
    .trim()
    .min(3, BLOG_VALIDATION_MESSAGES.TITLE_MIN)
    .max(150, BLOG_VALIDATION_MESSAGES.TITLE_MAX),
  content: z
    .string({ required_error: BLOG_VALIDATION_MESSAGES.CONTENT_REQUIRED })
    .trim()
    .min(10, BLOG_VALIDATION_MESSAGES.CONTENT_MIN)
    .max(50000, BLOG_VALIDATION_MESSAGES.CONTENT_MAX),
  image: blogImageSchema,
});

export const updateBlogSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, BLOG_VALIDATION_MESSAGES.TITLE_MIN)
      .max(150, BLOG_VALIDATION_MESSAGES.TITLE_MAX)
      .optional(),
    content: z
      .string()
      .trim()
      .min(10, BLOG_VALIDATION_MESSAGES.CONTENT_MIN)
      .max(50000, BLOG_VALIDATION_MESSAGES.CONTENT_MAX)
      .optional(),
    image: blogImageSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.content !== undefined ||
      data.image !== undefined,
    { message: BLOG_VALIDATION_MESSAGES.UPDATE_BODY_EMPTY },
  );

export const blogIdParamSchema = z.object({
  id: z
    .string()
    .regex(objectIdRegex, BLOG_VALIDATION_MESSAGES.BLOG_ID_INVALID),
});

export const listBlogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  authorId: z
    .string()
    .regex(objectIdRegex, BLOG_VALIDATION_MESSAGES.BLOG_ID_INVALID)
    .optional(),
});

export type BlogImageDto = z.infer<typeof blogImageSchema>;
export type CreateBlogDto = z.infer<typeof createBlogSchema>;
export type UpdateBlogDto = z.infer<typeof updateBlogSchema>;
export type ListBlogsQueryDto = z.infer<typeof listBlogsQuerySchema>;

export interface PublicBlogImageDto {
  url: string;
}

export interface BlogAuthorDto {
  id: string;
  name: string;
}

export interface BlogResponseDto {
  id: string;
  title: string;
  content: string;
  image: PublicBlogImageDto;
  author: BlogAuthorDto;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedBlogsResponseDto {
  blogs: BlogResponseDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UploadSignatureDto {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  maxFileBytes: number;
  uploadPreset?: string;
}
