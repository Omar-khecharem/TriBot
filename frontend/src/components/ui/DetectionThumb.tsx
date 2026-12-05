import { useEffect, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { cn } from '../../utils/cn';

interface DetectionThumbProps {
  src: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export function DetectionThumb({ src, alt, className, iconClassName }: DetectionThumbProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-paper text-muted/70',
          className,
        )}
        role="img"
        aria-label={`${alt} — no crop available`}
      >
        <div className="grid-lines absolute inset-0 opacity-60" aria-hidden="true" />
        <ScanLine className={cn('relative h-5 w-5', iconClassName)} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('bg-paper object-cover', className)}
    />
  );
}
