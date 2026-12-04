import { FileText } from 'lucide-react';
import { useAuth } from '../../auth/hooks/useAuth';
import { BlogCard } from '../components/BlogCard';
import { BlogDetailModal } from '../components/BlogDetailModal';
import { BlogFiltersBar } from '../components/BlogFiltersBar';
import { BlogStatsGrid } from '../components/BlogStatsGrid';
import { DashboardNavbar } from '../components/DashboardNavbar';
import { useBlogsList } from '../hooks/useBlogsList';

export function DashboardPage() {
  const { user } = useAuth();
  const {
    blogs,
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
  } = useBlogsList();

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardNavbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome back{user?.name ? `, ${user.name}` : ''}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Browse and manage your blog posts (currently displaying sample data).
            </p>
          </div>
        </div>

        <BlogStatsGrid stats={stats} />

        <BlogFiltersBar
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          categoryFilter={categoryFilter}
          categories={categories}
          onSearchChange={setSearchQuery}
          onStatusChange={setStatusFilter}
          onCategoryChange={setCategoryFilter}
        />

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              No matching blog posts
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search query or status/category filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {blogs.map((post) => (
              <BlogCard
                key={post.id}
                post={post}
                onSelect={setSelectedPost}
              />
            ))}
          </div>
        )}
      </main>

      <BlogDetailModal
        post={selectedPost}
        onClose={() => setSelectedPost(null)}
      />
    </div>
  );
}
