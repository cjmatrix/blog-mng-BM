import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  LogIn,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { useAuth } from '../../auth/hooks/useAuth';
import { BlogCard } from '../components/BlogCard';
import { BlogDetailModal } from '../components/BlogDetailModal';
import { BlogFiltersBar } from '../components/BlogFiltersBar';
import { BlogFormModal } from '../components/BlogFormModal';
import { DashboardNavbar } from '../components/DashboardNavbar';
import { BLOG_UI_MESSAGES } from '../constants/blogMessages';
import { useBlogsList } from '../hooks/useBlogsList';

export function DashboardPage() {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const {
    blogs,
    pagination,
    searchQuery,
    scopeFilter,
    page,
    selectedPost,
    isFormModalOpen,
    editingPost,
    isLoading,
    isFetching,
    errorMessage,
    isDeleting,
    deletingId,
    setSearchQuery,
    handleScopeChange,
    setPage,
    setSelectedPost,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleDeletePost,
    resetFilters,
    refetch,
  } = useBlogsList();

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardNavbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isAuthenticated && user?.name
                ? `Welcome back, ${user.name}`
                : 'Explore Blogs'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isAuthenticated
                ? 'Browse published posts or create and manage your own blogs.'
                : 'Read articles from the community. Sign in to publish or manage your own posts.'}
            </p>
          </div>

          {!isInitializing &&
            (isAuthenticated ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
              >
                <Plus className="h-4 w-4" />
                <span>{BLOG_UI_MESSAGES.CREATE_BLOG_BUTTON}</span>
              </button>
            ) : (
              <Link
                to={ROUTES.LOGIN}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign in to publish</span>
              </Link>
            ))}
        </div>

        <BlogFiltersBar
          searchQuery={searchQuery}
          scopeFilter={scopeFilter}
          totalCount={pagination.total}
          isAuthenticated={isAuthenticated}
          onSearchChange={setSearchQuery}
          onScopeChange={handleScopeChange}
        />

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-xs transition hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              {BLOG_UI_MESSAGES.EMPTY_TITLE}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isAuthenticated
                ? BLOG_UI_MESSAGES.EMPTY_SUBTITLE
                : 'No blog posts have been published yet. Sign in to write the first one.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{BLOG_UI_MESSAGES.CREATE_BLOG_BUTTON}</span>
                </button>
              ) : (
                <Link
                  to={ROUTES.LOGIN}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in to publish</span>
                </Link>
              )}
              {(searchQuery || scopeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div
              className={`grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                isFetching ? 'opacity-70' : 'opacity-100'
              }`}
            >
              {blogs.map((post) => (
                <BlogCard
                  key={post.id}
                  post={post}
                  isOwner={Boolean(
                    isAuthenticated && user && post.author.id === user.id,
                  )}
                  isDeleting={isDeleting && deletingId === post.id}
                  onSelect={setSelectedPost}
                  onEdit={openEditModal}
                  onDelete={handleDeletePost}
                />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    disabled={page >= pagination.totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <BlogDetailModal
        post={selectedPost}
        isOwner={Boolean(
          isAuthenticated &&
            selectedPost &&
            selectedPost.author.id === user?.id,
        )}
        isDeleting={Boolean(
          selectedPost && isDeleting && deletingId === selectedPost.id,
        )}
        onClose={() => setSelectedPost(null)}
        onEdit={openEditModal}
        onDelete={handleDeletePost}
      />

      {isFormModalOpen && isAuthenticated && (
        <BlogFormModal
          key={editingPost?.id ?? 'create'}
          editingPost={editingPost}
          onClose={closeFormModal}
        />
      )}
    </div>
  );
}
