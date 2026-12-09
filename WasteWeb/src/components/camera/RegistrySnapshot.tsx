import { Link } from 'react-router-dom';
import { ArrowUpRight, ScanLine } from 'lucide-react';
import type { Detection } from '../../types/detection';
import { DetectionThumb } from '../ui/DetectionThumb';
import { MaterialBadge } from '../ui/MaterialBadge';
import { ConfidenceMeter } from '../ui/ConfidenceMeter';
import { StatusBadge } from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import { InlineError } from '../ui/InlineError';
import { Skeleton } from '../ui/Skeleton';
import { formatNumber, relativeTime } from '../../utils/format';

interface RegistrySnapshotProps {
  detections: Detection[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function RegistrySnapshot({ detections, loading, error, onRetry }: RegistrySnapshotProps) {
  return (
    <section className="panel flex flex-col overflow-hidden" aria-label="Recently registered detections">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="label-mono">Registered stream</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">Recently registered</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
            {formatNumber(detections.length)} recent
          </span>
          <Link
            to="/detections"
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-forest"
          >
            Ledger
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {error ? (
        <div className="p-5">
          <InlineError message={error} onRetry={onRetry} compact />
        </div>
      ) : loading ? (
        <div className="divide-y divide-line">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-3">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-2.5 w-20" />
              </div>
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
          ))}
        </div>
      ) : detections.length === 0 ? (
        <EmptyState
          compact
          icon={<ScanLine className="h-5 w-5" aria-hidden="true" />}
          title="No registered detections"
          description="Tracks you register from the live feed will appear here with their review status."
        />
      ) : (
        <div className="divide-y divide-line">
          {detections.map((detection) => (
            <Link
              key={detection.id}
              to={`/detections?detection=${detection.id}`}
              className="group flex items-center gap-3 px-5 py-3 transition hover:bg-paper/70"
            >
              <DetectionThumb
                src={detection.imageCropUrl}
                alt={`Crop for ${detection.trackingId}`}
                className="h-10 w-10 shrink-0 rounded-md border border-line"
                iconClassName="h-4 w-4"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-mono text-[11px] font-medium text-graphite">
                    {detection.trackingId}
                  </span>
                  <MaterialBadge value={detection.classPredicted} size="sm" />
                  <ConfidenceMeter value={detection.confidence} compact />
                </div>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                  {relativeTime(detection.timestamp)} / registered
                </p>
              </div>
              <StatusBadge value={detection.reviewStatus} size="sm" className="hidden sm:inline-flex" />
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-forest"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}

      <div className="mt-auto border-t border-line bg-paper/60 px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
          <span>Persisted records with review status</span>
          <Link to="/review" className="transition hover:text-forest">
            Review center
          </Link>
        </div>
      </div>
    </section>
  );
}
