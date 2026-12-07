import { useReviewThreshold } from '../../hooks/useReviewThreshold';
import { formatPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

interface ConfidenceMeterProps {
  value: number;
  compact?: boolean;
  className?: string;
}

export function ConfidenceMeter({ value, compact = false, className }: ConfidenceMeterProps) {
  const reviewThreshold = useReviewThreshold();
  const isLow = value < reviewThreshold;
  const color = isLow ? '#B7791F' : '#2F8A63';

  return (
    <div
      className={cn('flex items-center gap-2.5', className)}
      title={isLow ? 'Below review threshold' : 'Above review threshold'}
    >
      {!compact && (
        <div className="h-1 w-16 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
          <div
            className="h-full transition-[width] duration-500"
            style={{ width: `${Math.max(3, Math.min(100, value * 100))}%`, backgroundColor: color }}
          />
        </div>
      )}
      <span
        className={cn(
          'font-mono text-[11px] tabular-nums',
          isLow ? 'text-amber' : 'text-success-700',
        )}
      >
        {formatPercent(value, 0)}
      </span>
    </div>
  );
}
