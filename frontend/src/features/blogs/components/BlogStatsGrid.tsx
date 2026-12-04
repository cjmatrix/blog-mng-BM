import { BookOpen, CheckCircle2, FileEdit, Heart } from 'lucide-react';
import type { BlogStats } from '../types/blog.types';

interface BlogStatsGridProps {
  stats: BlogStats;
}

export function BlogStatsGrid({ stats }: BlogStatsGridProps) {
  const items = [
    {
      label: 'Total Posts',
      value: stats.totalPosts,
      icon: BookOpen,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Published',
      value: stats.publishedCount,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Drafts',
      value: stats.draftCount,
      icon: FileEdit,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Total Likes',
      value: stats.totalLikes,
      icon: Heart,
      iconBg: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                {item.label}
              </span>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${item.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {item.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
