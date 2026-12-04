import axios, { type AxiosError } from 'axios';
import { ApiError, httpClient } from '../../../shared/api/httpClient';
import { BLOG_VALIDATION_MESSAGES } from '../constants/blogMessages';
import type {
  CloudinaryUploadResult,
  CreateBlogPayload,
  DeleteBlogResponse,
  ListBlogsParams,
  ListBlogsResponse,
  SingleBlogResponse,
  UpdateBlogPayload,
  UploadSignatureData,
  UploadSignatureResponse,
} from '../types/blog.types';

interface CloudinaryErrorPayload {
  error?: {
    message?: string;
  };
}

export const blogsApi = {
  async getBlogs(params: ListBlogsParams = {}): Promise<ListBlogsResponse> {
    const response = await httpClient.get<ListBlogsResponse>('/blogs', {
      params,
    });
    return response.data;
  },

  async getUploadSignature(): Promise<UploadSignatureResponse> {
    const response = await httpClient.post<UploadSignatureResponse>(
      '/blogs/upload-signature',
    );
    return response.data;
  },

  async uploadImageToCloudinary(
    file: File,
    signatureData: UploadSignatureData,
    onProgress?: (percent: number) => void,
  ): Promise<CloudinaryUploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signatureData.apiKey);
    formData.append('timestamp', String(signatureData.timestamp));
    formData.append('signature', signatureData.signature);
    formData.append('folder', signatureData.folder);
    formData.append('allowed_formats', signatureData.allowedFormats);
    if (signatureData.uploadPreset) {
      formData.append('upload_preset', signatureData.uploadPreset);
    }

    try {
      const response = await axios.post<CloudinaryUploadResult>(
        signatureData.uploadUrl,
        formData,
        {
          onUploadProgress: (event) => {
            if (onProgress && event.total) {
              const percent = Math.round((event.loaded * 100) / event.total);
              onProgress(percent);
            }
          },
        },
      );
      return response.data;
    } catch (error) {
      const cloudinaryMessage = (error as AxiosError<CloudinaryErrorPayload>)
        .response?.data?.error?.message;
      throw new ApiError(
        cloudinaryMessage || BLOG_VALIDATION_MESSAGES.UPLOAD_FAILED,
        400,
      );
    }
  },

  async createBlog(payload: CreateBlogPayload): Promise<SingleBlogResponse> {
    const response = await httpClient.post<SingleBlogResponse>(
      '/blogs',
      payload,
    );
    return response.data;
  },

  async updateBlog(
    blogId: string,
    payload: UpdateBlogPayload,
  ): Promise<SingleBlogResponse> {
    const response = await httpClient.patch<SingleBlogResponse>(
      `/blogs/${blogId}`,
      payload,
    );
    return response.data;
  },

  async deleteBlog(blogId: string): Promise<DeleteBlogResponse> {
    const response = await httpClient.delete<DeleteBlogResponse>(
      `/blogs/${blogId}`,
    );
    return response.data;
  },
};
