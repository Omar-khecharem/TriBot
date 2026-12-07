import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-sm bg-lime" aria-hidden="true" />
          <span className="label-mono">{eyebrow}</span>
        </div>
        <h1 className="font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] text-forest sm:text-[38px]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-muted sm:text-sm">
          {description}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
