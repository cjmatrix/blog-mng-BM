import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { ApiError } from '../../../shared/api/httpClient';
import { useAuth } from '../../auth/hooks/useAuth';
import { blogsApi } from '../api/blogsApi';
import type {
  BlogPost,
  BlogScopeFilter,
  ListBlogsResponse,
} from '../types/blog.types';
import { useDeleteBlog } from './useDeleteBlog';

const PAGE_LIMIT = 9;

export function useBlogsList() {
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<BlogScopeFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const effectiveScope: BlogScopeFilter = isAuthenticated ? scopeFilter : 'all';
  const authorId = effectiveScope === 'mine' ? user?.id : undefined;

  const query = useQuery<ListBlogsResponse, ApiError>({
    queryKey: ['blogs', 'list', { page, search: debouncedSearch, authorId }],
    queryFn: () =>
      blogsApi.getBlogs({
        page,
        limit: PAGE_LIMIT,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(authorId ? { authorId } : {}),
      }),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useDeleteBlog();

  const blogs = query.data?.data.blogs ?? [];
  const pagination = query.data?.data.pagination ?? {
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  };

  const handleScopeChange = (nextScope: BlogScopeFilter) => {
    setScopeFilter(nextScope);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingPost(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (post: BlogPost) => {
    setSelectedPost(null);
    setEditingPost(post);
    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    setEditingPost(null);
  };

  const handleDeletePost = (postId: string) => {
    deleteMutation.mutate(postId, {
      onSuccess: () => {
        if (selectedPost?.id === postId) {
          setSelectedPost(null);
        }
      },
    });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setScopeFilter('all');
    setPage(1);
  };

  return {
    blogs,
    pagination,
    searchQuery,
    scopeFilter: effectiveScope,
    page,
    selectedPost,
    isFormModalOpen,
    editingPost,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    errorMessage: query.error?.message ?? null,
    isDeleting: deleteMutation.isPending,
    deletingId: deleteMutation.variables ?? null,
    setSearchQuery,
    handleScopeChange,
    setPage,
    setSelectedPost,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleDeletePost,
    resetFilters,
    refetch: query.refetch,
  };
}
