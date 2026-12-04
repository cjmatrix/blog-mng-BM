import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { DUMMY_BLOGS } from '../data/dummyBlogs';
import type { BlogPost, BlogStats, BlogStatusFilter } from '../types/blog.types';

async function fetchDummyBlogs(): Promise<BlogPost[]> {
  return Promise.resolve(DUMMY_BLOGS);
}

export function useBlogsList() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BlogStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  const { data: blogs = [], isLoading } = useQuery<BlogPost[]>({
    queryKey: ['blogs', 'list'],
    queryFn: fetchDummyBlogs,
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(blogs.map((blog) => blog.category)));
    return ['all', ...unique.sort()];
  }, [blogs]);

  const stats = useMemo<BlogStats>(() => {
    return blogs.reduce<BlogStats>(
      (acc, blog) => {
        acc.totalPosts += 1;
        if (blog.status === 'published') {
          acc.publishedCount += 1;
        } else {
          acc.draftCount += 1;
        }
        acc.totalLikes += blog.likesCount;
        return acc;
      },
      { totalPosts: 0, publishedCount: 0, draftCount: 0, totalLikes: 0 },
    );
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return blogs.filter((blog) => {
      if (statusFilter !== 'all' && blog.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && blog.category !== categoryFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        blog.title.toLowerCase().includes(query) ||
        blog.excerpt.toLowerCase().includes(query) ||
        blog.author.name.toLowerCase().includes(query) ||
        blog.category.toLowerCase().includes(query)
      );
    });
  }, [blogs, searchQuery, statusFilter, categoryFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  return {
    blogs: filteredBlogs,
    stats,
    categories,
    searchQuery,
    statusFilter,
    categoryFilter,
    selectedPost,
    isLoading,
    setSearchQuery,
    setStatusFilter,
    setCategoryFilter,
    setSelectedPost,
    resetFilters,
  };
}
