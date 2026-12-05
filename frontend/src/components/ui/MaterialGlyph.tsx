import { Box, CircleHelp, GlassWater, Hexagon, type LucideIcon } from 'lucide-react';
import type { WasteClass } from '../../types/detection';
import { MATERIAL_MAP } from '../../utils/constants';
import { cn } from '../../utils/cn';

const glyphs: Record<WasteClass, LucideIcon> = {
  PLASTIC: Box,
  METAL: Hexagon,
  GLASS: GlassWater,
  UNKNOWN: CircleHelp,
};

interface MaterialGlyphProps {
  value: WasteClass;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function MaterialGlyph({ value, size = 'md', className }: MaterialGlyphProps) {
  const Icon = glyphs[value];
  const material = MATERIAL_MAP[value];
  const sizeClass = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-xl', sizeClass, className)}
      style={{ backgroundColor: material.softColor, color: material.color }}
      aria-hidden="true"
    >
      <Icon className={iconClass} />
    </span>
  );
}
