import { CONFIDENCE_THRESHOLD } from '../../utils/constants';
import { formatPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

interface ConfidenceMeterProps {
  value: number;
  compact?: boolean;
  className?: string;
}

export function ConfidenceMeter({ value, compact = false, className }: ConfidenceMeterProps) {
  const isLow = value < CONFIDENCE_THRESHOLD;
  const color = isLow ? '#D99A43' : '#8FB43A';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      {!compact && (
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line/80" aria-hidden="true">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${Math.max(3, Math.min(100, value * 100))}%`, backgroundColor: color }}
          />
        </div>
      )}
      <span
        className={cn(
          'font-mono text-[11px] tabular-nums',
          isLow ? 'text-amber' : 'text-forest',
        )}
      >
        {formatPercent(value, 0)}
      </span>
    </div>
  );
}
