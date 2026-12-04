import { Calendar, Clock, X } from 'lucide-react';
import type { BlogPost } from '../types/blog.types';

interface BlogDetailModalProps {
  post: BlogPost | null;
  onClose: () => void;
}

export function BlogDetailModal({ post, onClose }: BlogDetailModalProps) {
  if (!post) {
    return null;
  }

  const formattedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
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
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className={`h-3 w-full bg-gradient-to-r ${post.coverAccent}`} />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {post.category}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  post.status === 'published'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {post.status}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close post preview"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2
            id="blog-modal-title"
            className="mt-4 text-xl font-bold text-slate-900"
          >
            {post.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              By {post.author.name}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readTimeMinutes} min read
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-700">
            {post.excerpt}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {post.content}
          </p>

          <div className="mt-6 flex justify-end">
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
