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
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]',
        state === 'degraded'
          ? 'border-amber/25 bg-amber/[0.08] text-amber'
          : state === 'connecting'
            ? 'border-line bg-paper text-muted'
            : 'border-lime/40 bg-lime/10 text-forest',
      )}
      title={lastUpdated ? `Last sync ${relativeTime(lastUpdated)}` : 'Waiting for the operations API'}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          state === 'degraded' ? 'bg-amber' : state === 'connecting' ? 'bg-muted' : 'bg-[#6E9E2E] animate-pulse-soft',
        )}
        aria-hidden="true"
      />
      {label}
    </div>
  );
}
