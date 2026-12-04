import type {
  BlogAuthorDto,
  BlogImageDto,
  ListBlogsQueryDto,
} from '../dtos/blog.dto';

export interface BlogEntity {
  id: string;
  title: string;
  content: string;
  image: BlogImageDto;
  author: BlogAuthorDto;
  isDeleted: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBlogInput {
  title: string;
  content: string;
  image: BlogImageDto;
  authorId: string;
}

export interface UpdateBlogInput {
  title?: string;
  content?: string;
  image?: BlogImageDto;
}

export interface IBlogRepository {
  create(data: CreateBlogInput): Promise<BlogEntity>;
  findById(id: string): Promise<BlogEntity | null>;
  findAll(
    query: ListBlogsQueryDto,
  ): Promise<{ blogs: BlogEntity[]; total: number }>;
  updateById(id: string, data: UpdateBlogInput): Promise<BlogEntity | null>;
  softDeleteById(id: string): Promise<BlogEntity | null>;
}
