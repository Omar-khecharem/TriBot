import type { WasteClass } from '../../types/detection';
import { MATERIAL_MAP } from '../../utils/constants';
import { cn } from '../../utils/cn';

interface MaterialBadgeProps {
  value: WasteClass;
  muted?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function MaterialBadge({ value, muted = false, size = 'md', className }: MaterialBadgeProps) {
  const material = MATERIAL_MAP[value];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border font-medium',
        size === 'sm' ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]',
        muted && 'opacity-70',
        className,
      )}
      style={{
        borderColor: `${material.color}33`,
        backgroundColor: material.softColor,
        color: material.color,
      }}
    >
      <span
        className={cn('rounded-full', size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2')}
        style={{ backgroundColor: material.color }}
        aria-hidden="true"
      />
      {material.label}
    </span>
  );
}
