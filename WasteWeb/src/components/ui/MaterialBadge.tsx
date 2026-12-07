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
        'inline-flex items-center gap-1.5 rounded-md border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
        muted && 'opacity-70',
        className,
      )}
      style={{
        borderColor: `${material.color}38`,
        backgroundColor: material.softColor,
        color: material.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: material.color }}
        aria-hidden="true"
      />
      {material.label}
    </span>
  );
}
