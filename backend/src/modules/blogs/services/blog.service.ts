import { AppError } from '../../../common/errors/AppError';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { BLOG_MESSAGES } from '../../../constants/messages';
import type {
  BlogResponseDto,
  CreateBlogDto,
  ListBlogsQueryDto,
  PaginatedBlogsResponseDto,
  UpdateBlogDto,
  UploadSignatureDto,
} from '../dtos/blog.dto';
import type {
  BlogEntity,
  IBlogRepository,
} from '../interfaces/IBlogRepository';
import type { IBlogService } from '../interfaces/IBlogService';
import type { IMediaStorageService } from '../interfaces/IMediaStorageService';

export class BlogService implements IBlogService {
  constructor(
    private readonly blogRepository: IBlogRepository,
    private readonly mediaStorageService: IMediaStorageService,
  ) {}

  getUploadSignature(userId: string): UploadSignatureDto {
    return this.mediaStorageService.generateUploadSignature(userId);
  }

  async createBlog(
    authorId: string,
    dto: CreateBlogDto,
  ): Promise<BlogResponseDto> {
    const verifiedImage = await this.mediaStorageService.verifyUploadedImage(
      {
        url: dto.image.url.trim(),
        publicId: dto.image.publicId.trim(),
      },
      authorId,
    );

    const created = await this.blogRepository.create({
      title: dto.title.trim(),
      content: dto.content.trim(),
      image: verifiedImage,
      authorId,
    });

    return this.toResponseDto(created);
  }

  async listBlogs(
    query: ListBlogsQueryDto,
  ): Promise<PaginatedBlogsResponseDto> {
    const { blogs, total } = await this.blogRepository.findAll(query);
    const totalPages = Math.max(1, Math.ceil(total / query.limit));

    return {
      blogs: blogs.map((blog) => this.toResponseDto(blog)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  async getBlogById(blogId: string): Promise<BlogResponseDto> {
    const blog = await this.findBlogOrThrow(blogId);
    return this.toResponseDto(blog);
  }

  async updateBlog(
    blogId: string,
    userId: string,
    dto: UpdateBlogDto,
  ): Promise<BlogResponseDto> {
    const existing = await this.findOwnedBlogOrThrow(blogId, userId);

    const verifiedImage = dto.image
      ? await this.mediaStorageService.verifyUploadedImage(
          {
            url: dto.image.url.trim(),
            publicId: dto.image.publicId.trim(),
          },
          userId,
        )
      : undefined;

    const updated = await this.blogRepository.updateById(blogId, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.content !== undefined ? { content: dto.content.trim() } : {}),
      ...(verifiedImage !== undefined ? { image: verifiedImage } : {}),
    });

    if (!updated) {
      throw new AppError(BLOG_MESSAGES.BLOG_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (verifiedImage && verifiedImage.publicId !== existing.image.publicId) {
      await this.deleteImageSafely(existing.image.publicId);
    }

    return this.toResponseDto(updated);
  }

  async deleteBlog(blogId: string, userId: string): Promise<void> {
    await this.findOwnedBlogOrThrow(blogId, userId);
    const deleted = await this.blogRepository.softDeleteById(blogId);

    if (!deleted) {
      throw new AppError(BLOG_MESSAGES.BLOG_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
  }

  private async findBlogOrThrow(blogId: string): Promise<BlogEntity> {
    const blog = await this.blogRepository.findById(blogId);
    if (!blog) {
      throw new AppError(BLOG_MESSAGES.BLOG_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    return blog;
  }

  private async findOwnedBlogOrThrow(
    blogId: string,
    userId: string,
  ): Promise<BlogEntity> {
    const blog = await this.findBlogOrThrow(blogId);
    if (blog.author.id !== userId) {
      throw new AppError(BLOG_MESSAGES.BLOG_FORBIDDEN, HTTP_STATUS.FORBIDDEN);
    }
    return blog;
  }

  private async deleteImageSafely(publicId: string): Promise<void> {
    try {
      await this.mediaStorageService.deleteImage(publicId);
    } catch (error) {
      console.error('Failed to delete Cloudinary image:', error);
    }
  }

  private toResponseDto(blog: BlogEntity): BlogResponseDto {
    return {
      id: blog.id,
      title: blog.title,
      content: blog.content,
      image: {
        url: blog.image.url,
      },
      author: blog.author,
      createdAt: blog.createdAt,
      updatedAt: blog.updatedAt,
    };
  }
}
