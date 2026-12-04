export type BlogScopeFilter = 'all' | 'mine';

export interface BlogImage {
  url: string;
  publicId: string;
}

export interface PublicBlogImage {
  url: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
}

export interface BlogPost {
  id: string;
  title: string;
  content: string;
  image: PublicBlogImage;
  author: BlogAuthor;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListBlogsParams {
  page?: number;
  limit?: number;
  search?: string;
  authorId?: string;
}

export interface ListBlogsResponse {
  success: boolean;
  message: string;
  data: {
    blogs: BlogPost[];
    pagination: BlogPagination;
  };
}

export interface SingleBlogResponse {
  success: boolean;
  message: string;
  data: {
    blog: BlogPost;
  };
}

export interface DeleteBlogResponse {
  success: boolean;
  message: string;
}

export interface CreateBlogPayload {
  title: string;
  content: string;
  image: BlogImage;
}

export interface UpdateBlogPayload {
  title?: string;
  content?: string;
  image?: BlogImage;
}

export interface UploadSignatureData {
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

export interface UploadSignatureResponse {
  success: boolean;
  message: string;
  data: UploadSignatureData;
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
}
