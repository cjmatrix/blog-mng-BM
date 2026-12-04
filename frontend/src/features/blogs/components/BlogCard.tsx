import { Loader2, Pencil, Trash2 } from 'lucide-react';
import type { BlogPost } from '../types/blog.types';

interface BlogCardProps {
  post: BlogPost;
  isOwner: boolean;
  isDeleting: boolean;
  onSelect: (post: BlogPost) => void;
  onEdit: (post: BlogPost) => void;
  onDelete: (postId: string) => void;
}

export function BlogCard({
  post,
  isOwner,
  isDeleting,
  onSelect,
  onEdit,
  onDelete,
}: BlogCardProps) {
  const formattedDate = new Date(post.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={post.image.url}
          alt={post.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-indigo-600">
          {post.title}
        </h3>

        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {post.content}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <div>
            <p className="font-semibold text-slate-800">
              {post.author.name || 'Author'}
            </p>
            <p className="text-[11px] text-slate-400">{formattedDate}</p>
          </div>

          {isOwner && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(post)}
                aria-label={`Edit ${post.title}`}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(post.id)}
                disabled={isDeleting}
                aria-label={`Delete ${post.title}`}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                {isDeleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(post)}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
        >
          Read post
        </button>
      </div>
    </article>
  );
}
