import { Calendar, Loader2, Pencil, Trash2, X } from 'lucide-react';
import type { BlogPost } from '../types/blog.types';

interface BlogDetailModalProps {
  post: BlogPost | null;
  isOwner: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onEdit: (post: BlogPost) => void;
  onDelete: (postId: string) => void;
}

export function BlogDetailModal({
  post,
  isOwner,
  isDeleting,
  onClose,
  onEdit,
  onDelete,
}: BlogDetailModalProps) {
  if (!post) {
    return null;
  }

  const formattedDate = new Date(post.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blog-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="relative h-64 w-full bg-slate-100">
          <img
            src={post.image.url}
            alt={post.title}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post preview"
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7">
          <h2
            id="blog-modal-title"
            className="text-2xl font-bold text-slate-900"
          >
            {post.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              By {post.author.name || 'Author'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {post.content}
          </p>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            {isOwner ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(post.id)}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>Delete</span>
                </button>
              </div>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
