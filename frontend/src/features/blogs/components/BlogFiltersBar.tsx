import { Search } from 'lucide-react';
import type { BlogScopeFilter } from '../types/blog.types';

interface BlogFiltersBarProps {
  searchQuery: string;
  scopeFilter: BlogScopeFilter;
  totalCount: number;
  isAuthenticated: boolean;
  onSearchChange: (value: string) => void;
  onScopeChange: (scope: BlogScopeFilter) => void;
}

const SCOPE_TABS: Array<{ value: BlogScopeFilter; label: string }> = [
  { value: 'all', label: 'All Blogs' },
  { value: 'mine', label: 'My Blogs' },
];

export function BlogFiltersBar({
  searchQuery,
  scopeFilter,
  totalCount,
  isAuthenticated,
  onSearchChange,
  onScopeChange,
}: BlogFiltersBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search blogs by title or content..."
          aria-label="Search blog posts"
          className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-slate-500">
          {totalCount} {totalCount === 1 ? 'post' : 'posts'}
        </span>

        {isAuthenticated && (
          <div
            role="tablist"
            aria-label="Filter blogs by author scope"
            className="inline-flex rounded-xl bg-slate-100 p-1"
          >
            {SCOPE_TABS.map((tab) => {
              const active = scopeFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onScopeChange(tab.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
