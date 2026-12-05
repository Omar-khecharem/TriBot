import { AlertTriangle, RotateCw, WifiOff } from 'lucide-react';
import { cn } from '../../utils/cn';

interface InlineErrorProps {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}

export function InlineError({ message, onRetry, compact = false, className }: InlineErrorProps) {
  const isConnectionError = message.toLowerCase().includes('cannot reach');

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 border border-amber/25 bg-amber/[0.07] text-graphite',
        compact ? 'rounded-xl px-3.5 py-3' : 'rounded-2xl px-4 py-4',
        className,
      )}
    >
      <span className="mt-0.5 text-amber">
        {isConnectionError ? (
          <WifiOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('font-medium', compact ? 'text-xs' : 'text-sm')}>
          {isConnectionError ? 'Operations API unavailable' : 'Something needs attention'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber/25 px-2.5 py-1.5 text-[11px] font-semibold text-amber transition hover:bg-amber/10"
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
