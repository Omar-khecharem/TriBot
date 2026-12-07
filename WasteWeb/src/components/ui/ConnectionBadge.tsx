import { cn } from '../../utils/cn';
import { relativeTime } from '../../utils/format';

interface ConnectionBadgeProps {
  error: string | null;
  loading: boolean;
  lastUpdated: Date | null;
}

export function ConnectionBadge({ error, loading, lastUpdated }: ConnectionBadgeProps) {
  const state = error ? 'degraded' : loading ? 'connecting' : 'live';
  const label = state === 'degraded' ? 'API degraded' : state === 'connecting' ? 'Connecting' : 'Live';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em]',
        state === 'degraded'
          ? 'border-amber/30 bg-amber/[0.07] text-amber'
          : state === 'connecting'
            ? 'border-line bg-paper text-muted'
            : 'border-success-500/30 bg-success-50 text-success-700',
      )}
      title={lastUpdated ? `Last sync ${relativeTime(lastUpdated)}` : 'Waiting for the operations API'}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-[1px]',
          state === 'degraded'
            ? 'bg-amber'
            : state === 'connecting'
              ? 'bg-muted'
              : 'bg-success-500 animate-pulse-soft',
        )}
        aria-hidden="true"
      />
      {label}
    </div>
  );
}
