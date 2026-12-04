import type {
  BlogResponseDto,
  CreateBlogDto,
  ListBlogsQueryDto,
  PaginatedBlogsResponseDto,
  UpdateBlogDto,
  UploadSignatureDto,
} from '../dtos/blog.dto';

export interface IBlogService {
  getUploadSignature(userId: string): UploadSignatureDto;
  createBlog(authorId: string, dto: CreateBlogDto): Promise<BlogResponseDto>;
  listBlogs(query: ListBlogsQueryDto): Promise<PaginatedBlogsResponseDto>;
  getBlogById(blogId: string): Promise<BlogResponseDto>;
  updateBlog(
    blogId: string,
    userId: string,
    dto: UpdateBlogDto,
  ): Promise<BlogResponseDto>;
  deleteBlog(blogId: string, userId: string): Promise<void>;
}
