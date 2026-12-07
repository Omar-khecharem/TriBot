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
        'flex items-start gap-3 border border-danger/20 bg-danger/[0.05] text-graphite',
        compact ? 'rounded-md px-3.5 py-3' : 'rounded-lg px-4 py-4',
        className,
      )}
    >
      <span className="mt-0.5 text-danger">
        {isConnectionError ? (
          <WifiOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('font-semibold', compact ? 'text-xs' : 'text-sm')}>
          {isConnectionError ? 'Operations API unavailable' : 'Something needs attention'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-danger/25 px-2.5 py-1.5 text-[11px] font-semibold text-danger transition hover:bg-danger/10"
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
