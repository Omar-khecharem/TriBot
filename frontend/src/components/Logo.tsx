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
          'relative flex h-10 w-10 shrink-0 items-end justify-center gap-[3px] overflow-hidden rounded-[13px] px-[9px] pb-[9px]',
          inverted ? 'bg-lime' : 'bg-forest',
        )}
        aria-hidden="true"
      >
        <span className={cn('h-3 w-[4px] rounded-full', inverted ? 'bg-forest' : 'bg-lime')} />
        <span className={cn('h-5 w-[4px] rounded-full', inverted ? 'bg-forest' : 'bg-paper')} />
        <span className={cn('h-4 w-[4px] rounded-full', inverted ? 'bg-forest/60' : 'bg-lime/55')} />
        <span
          className={cn(
            'absolute right-[7px] top-[7px] h-[5px] w-[5px] rounded-full',
            inverted ? 'bg-forest' : 'bg-lime',
          )}
        />
      </span>
      {!compact && (
        <span className="flex flex-col">
          <span
            className={cn(
              'font-display text-[22px] font-semibold leading-none tracking-[-0.02em]',
              inverted ? 'text-paper' : 'text-forest',
            )}
          >
            TriBot
          </span>
          <span
            className={cn(
              'mt-1 font-mono text-[8px] uppercase tracking-[0.22em]',
              inverted ? 'text-paper/45' : 'text-muted',
            )}
          >
            Waste intelligence
          </span>
        </span>
      )}
    </div>
  );
}
