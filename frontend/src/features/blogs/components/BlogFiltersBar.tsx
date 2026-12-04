import { Search } from 'lucide-react';
import type { BlogStatusFilter } from '../types/blog.types';

interface BlogFiltersBarProps {
  searchQuery: string;
  statusFilter: BlogStatusFilter;
  categoryFilter: string;
  categories: string[];
  onSearchChange: (value: string) => void;
  onStatusChange: (status: BlogStatusFilter) => void;
  onCategoryChange: (category: string) => void;
}

const STATUS_TABS: Array<{ value: BlogStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
];

export function BlogFiltersBar({
  searchQuery,
  statusFilter,
  categoryFilter,
  categories,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
}: BlogFiltersBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search posts by title, author, or category..."
          aria-label="Search blog posts"
          className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Filter posts by status"
          className="inline-flex rounded-xl bg-slate-100 p-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onStatusChange(tab.value)}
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

        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          aria-label="Filter posts by category"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === 'all' ? 'All categories' : category}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
