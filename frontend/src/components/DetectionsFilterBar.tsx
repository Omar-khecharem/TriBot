import { Search, X } from 'lucide-react';
import type { ReviewStatus, WasteClass } from '../types/detection';
import { MATERIALS, REVIEW_STATUSES, SORT_OPTIONS, type SortOption } from '../utils/constants';
import { cn } from '../utils/cn';

interface DetectionsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  classFilter: WasteClass | '';
  onClassChange: (value: WasteClass | '') => void;
  statusFilter: ReviewStatus | '';
  onStatusChange: (value: ReviewStatus | '') => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
}

export function DetectionsFilterBar({
  search,
  onSearchChange,
  classFilter,
  onClassChange,
  statusFilter,
  onStatusChange,
  sort,
  onSortChange,
  onClear,
  hasActiveFilters,
}: DetectionsFilterBarProps) {
  return (
    <div className="panel rounded-2xl p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_170px_170px_180px]">
        <div className="sm:col-span-2 xl:col-span-1">
          <label htmlFor="detection-search" className="label-mono mb-2 block">
            Search tracking ID
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="detection-search"
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="e.g. TRK-2026-0042"
              className="field pl-10 pr-10"
              autoComplete="off"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition hover:bg-forest/5 hover:text-forest"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="class-filter" className="label-mono mb-2 block">
            Material
          </label>
          <select
            id="class-filter"
            value={classFilter}
            onChange={(event) => onClassChange(event.target.value as WasteClass | '')}
            className="field-select"
          >
            <option value="">All materials</option>
            {MATERIALS.map((material) => (
              <option key={material.value} value={material.value}>
                {material.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="status-filter" className="label-mono mb-2 block">
            Review status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value as ReviewStatus | '')}
            className="field-select"
          >
            <option value="">All statuses</option>
            {REVIEW_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sort-order" className="label-mono mb-2 block">
            Sort
          </label>
          <select
            id="sort-order"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            className="field-select"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
        <p className="text-[11px] text-muted">
          Filters are applied to the operations API; search and sorting refine the current view.
        </p>
        <button
          type="button"
          onClick={onClear}
          disabled={!hasActiveFilters}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition',
            hasActiveFilters
              ? 'text-forest hover:bg-forest/[0.06]'
              : 'cursor-not-allowed text-muted/40',
          )}
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Reset filters
        </button>
      </div>
    </div>
  );
}
