import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 text-center',
        compact ? 'py-10' : 'py-16',
        className,
      )}
    >
      <div className="relative mb-5 flex h-12 w-12 items-center justify-center rounded-md border border-line bg-paper text-muted">
        <span
          className="absolute -right-px -top-px h-2 w-2 rounded-tr-md bg-lime"
          aria-hidden="true"
        />
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-forest">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
