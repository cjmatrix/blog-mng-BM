import { ApiError } from '../../../shared/api/httpClient';
import { blogsApi } from '../api/blogsApi';
import { BLOG_VALIDATION_MESSAGES } from '../constants/blogMessages';
import type { BlogImage } from '../types/blog.types';

export async function uploadBlogImage(
  imageFile: File,
  onUploadProgress?: (percent: number) => void,
): Promise<BlogImage> {
  const sigResponse = await blogsApi.getUploadSignature();
  if (imageFile.size > sigResponse.data.maxFileBytes) {
    throw new ApiError(BLOG_VALIDATION_MESSAGES.IMAGE_SIZE_MAX, 400, [
      { field: 'image', message: BLOG_VALIDATION_MESSAGES.IMAGE_SIZE_MAX },
    ]);
  }

  const uploaded = await blogsApi.uploadImageToCloudinary(
    imageFile,
    sigResponse.data,
    onUploadProgress,
  );

  return {
    url: uploaded.secure_url,
    publicId: uploaded.public_id,
  };
}
