import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { blogsApi } from '../api/blogsApi';
import type {
  SingleBlogResponse,
  UpdateBlogPayload,
} from '../types/blog.types';
import { uploadBlogImage } from './uploadBlogImage';

export interface UpdateBlogInput {
  blogId: string;
  title: string;
  content: string;
  imageFile?: File | null;
  onUploadProgress?: (percent: number) => void;
}

export function useUpdateBlog() {
  const queryClient = useQueryClient();

  return useMutation<SingleBlogResponse, ApiError, UpdateBlogInput>({
    mutationFn: async ({
      blogId,
      title,
      content,
      imageFile,
      onUploadProgress,
    }) => {
      const payload: UpdateBlogPayload = { title, content };

      if (imageFile) {
        payload.image = await uploadBlogImage(imageFile, onUploadProgress);
      }

      return blogsApi.updateBlog(blogId, payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['blogs'] });
    },
  });
}
