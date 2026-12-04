import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiError } from '../../../shared/api/httpClient';
import { blogsApi } from '../api/blogsApi';
import type { DeleteBlogResponse } from '../types/blog.types';

export function useDeleteBlog() {
  const queryClient = useQueryClient();

  return useMutation<DeleteBlogResponse, ApiError, string>({
    mutationFn: (blogId) => blogsApi.deleteBlog(blogId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['blogs'] });
    },
  });
}
