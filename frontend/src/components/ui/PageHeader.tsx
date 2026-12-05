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
    <div className={cn('flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl">
        <div className="mb-4 flex items-center gap-3">
          <span className="h-px w-8 bg-lime" aria-hidden="true" />
          <span className="label-mono">{eyebrow}</span>
        </div>
        <h1 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.03em] text-forest sm:text-[42px]">
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
          {description}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
