import { Clock, Heart, MessageSquare } from 'lucide-react';
import type { BlogPost } from '../types/blog.types';

interface BlogCardProps {
  post: BlogPost;
  onSelect: (post: BlogPost) => void;
}

export function BlogCard({ post, onSelect }: BlogCardProps) {
  const formattedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`h-2.5 w-full bg-gradient-to-r ${post.coverAccent}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            {post.category}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
              post.status === 'published'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {post.status}
          </span>
        </div>

        <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-indigo-600">
          {post.title}
        </h3>

        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {post.excerpt}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div>
            <p className="font-semibold text-slate-800">{post.author.name}</p>
            <p className="text-[11px] text-slate-400">{formattedDate}</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readTimeMinutes}m
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              {post.likesCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {post.commentsCount}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(post)}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
        >
          Read preview
        </button>
      </div>
    </article>
  );
}
