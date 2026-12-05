import type { ReviewStatus } from '../../types/detection';
import { REVIEW_STATUS_MAP } from '../../utils/constants';
import { cn } from '../../utils/cn';

interface StatusBadgeProps {
  value: ReviewStatus;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ value, size = 'md', className }: StatusBadgeProps) {
  const status = REVIEW_STATUS_MAP[value];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border font-medium',
        size === 'sm' ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]',
        className,
      )}
      style={{
        borderColor: `${status.dot}33`,
        backgroundColor: status.softColor,
        color: status.color,
      }}
    >
      <span
        className={cn('rounded-full', size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2')}
        style={{ backgroundColor: status.dot }}
        aria-hidden="true"
      />
      {status.label}
    </span>
  );
}
