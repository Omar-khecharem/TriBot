import { cn } from '../utils/cn';

interface LogoProps {
  compact?: boolean;
  inverted?: boolean;
  className?: string;
}

export function Logo({ compact = false, inverted = false, className }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span
        className={cn(
          'relative flex h-10 w-10 shrink-0 items-end overflow-hidden rounded-md',
          inverted ? 'bg-white/10 ring-1 ring-inset ring-white/15' : 'bg-forest',
        )}
        aria-hidden="true"
      >
        <span className="absolute bottom-[9px] left-[9px] h-[11px] w-[4px] rounded-sm bg-white/90" />
        <span className="absolute bottom-[9px] left-[16px] h-[20px] w-[4px] rounded-sm bg-lime" />
        <span className="absolute bottom-[9px] left-[23px] h-[28px] w-[4px] rounded-sm bg-white" />
        <span className="absolute left-[9px] top-[8px] h-[2px] w-[8px] rounded-sm bg-white/35" />
      </span>
      {!compact && (
        <span className="flex flex-col">
          <span
            className={cn(
              'font-display text-[20px] font-semibold leading-none tracking-[-0.02em]',
              inverted ? 'text-white' : 'text-forest',
            )}
          >
            TriBot
          </span>
          <span
            className={cn(
              'mt-1.5 font-mono text-[8px] font-medium uppercase tracking-[0.2em]',
              inverted ? 'text-white/45' : 'text-muted',
            )}
          >
            Waste intelligence
          </span>
        </span>
      )}
    </div>
  );
}
