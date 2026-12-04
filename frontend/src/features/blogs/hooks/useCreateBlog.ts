import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { blogsApi } from '../api/blogsApi';
import type { SingleBlogResponse } from '../types/blog.types';
import { uploadBlogImage } from './uploadBlogImage';

export interface CreateBlogInput {
  title: string;
  content: string;
  imageFile: File;
  onUploadProgress?: (percent: number) => void;
}

export function useCreateBlog() {
  const queryClient = useQueryClient();

  return useMutation<SingleBlogResponse, ApiError, CreateBlogInput>({
    mutationFn: async ({ title, content, imageFile, onUploadProgress }) => {
      const image = await uploadBlogImage(imageFile, onUploadProgress);
      return blogsApi.createBlog({ title, content, image });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['blogs'] });
    },
  });
}
