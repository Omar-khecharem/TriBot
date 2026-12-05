import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  ExternalLink,
  Fingerprint,
  ScanLine,
  Trash2,
  X,
} from 'lucide-react';
import type { Detection, ReviewStatus, WasteClass } from '../types/detection';
import { formatDateTime, formatPercent, relativeTime } from '../utils/format';
import { DetectionThumb } from './ui/DetectionThumb';
import { MaterialBadge } from './ui/MaterialBadge';
import { StatusBadge } from './ui/StatusBadge';
import { ConfidenceMeter } from './ui/ConfidenceMeter';
import { ReviewControls } from './ReviewControls';

interface DetectionDrawerProps {
  detection: Detection | null;
  onClose: () => void;
  onReview: (detection: Detection, status: ReviewStatus, classConfirmed: WasteClass | null) => Promise<void>;
  onRequestDelete?: (detection: Detection) => void;
  busy?: boolean;
}

export function DetectionDrawer({
  detection,
  onClose,
  onReview,
  onRequestDelete,
  busy = false,
}: DetectionDrawerProps) {
  const [selectedClass, setSelectedClass] = useState<WasteClass | null>(null);

  useEffect(() => {
    if (!detection) {
      return;
    }
    setSelectedClass(
      detection.classPredicted === 'UNKNOWN'
        ? detection.classConfirmed
        : (detection.classConfirmed ?? detection.classPredicted),
    );
  }, [detection?.id, detection?.classPredicted, detection?.classConfirmed]);

  useEffect(() => {
    if (!detection) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [detection, onClose]);

  if (!detection) {
    return null;
  }

  const handleValidate = async () => {
    if (!selectedClass) {
      return;
    }
    await onReview(detection, 'VALIDATED', selectedClass);
  };

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <button
        type="button"
        aria-label="Close detection detail"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-forest/35 backdrop-blur-[2px] animate-fade-in"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="detection-drawer-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col border-l border-line bg-surface shadow-drawer animate-slide-in-right"
      >
        <div className="flex items-center justify-between border-b border-line/80 px-5 py-4">
          <div>
            <p className="label-mono">Detection detail</p>
            <h2
              id="detection-drawer-title"
              className="mt-1 font-mono text-sm font-medium text-graphite"
            >
              {detection.trackingId}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-paper">
            <DetectionThumb
              src={detection.imageCropUrl}
              alt={`Crop for ${detection.trackingId}`}
              className="h-full w-full"
              iconClassName="h-8 w-8"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <MaterialBadge value={detection.classPredicted} />
              <StatusBadge value={detection.reviewStatus} />
            </div>
            {detection.imageCropUrl && (
              <a
                href={detection.imageCropUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-forest/80 px-2.5 py-1.5 text-[10px] font-semibold text-paper backdrop-blur transition hover:bg-forest"
              >
                Open crop
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="space-y-6 p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line/70 bg-paper/60 p-3.5">
                <div className="flex items-center gap-2 text-muted">
                  <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="label-mono">Confidence</span>
                </div>
                <div className="mt-2.5">
                  <ConfidenceMeter value={detection.confidence} />
                </div>
              </div>
              <div className="rounded-xl border border-line/70 bg-paper/60 p-3.5">
                <div className="flex items-center gap-2 text-muted">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="label-mono">Captured</span>
                </div>
                <p className="mt-2 text-[11px] font-medium text-graphite">
                  {relativeTime(detection.timestamp)}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">{formatDateTime(detection.timestamp)}</p>
              </div>
            </div>

            <div>
              <p className="label-mono mb-2.5">Record</p>
              <dl className="divide-y divide-line/60 rounded-xl border border-line/70">
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="flex items-center gap-2 text-[11px] text-muted">
                    <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                    Tracking ID
                  </dt>
                  <dd className="font-mono text-[11px] text-graphite">{detection.trackingId}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-[11px] text-muted">Record ID</dt>
                  <dd className="font-mono text-[11px] text-graphite">#{detection.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-[11px] text-muted">Model confidence</dt>
                  <dd className="font-mono text-[11px] text-graphite">
                    {formatPercent(detection.confidence, 1)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-[11px] text-muted">Bounding box</dt>
                  <dd className="max-w-[55%] truncate font-mono text-[10px] text-graphite" title={detection.bbox ?? undefined}>
                    {detection.bbox || 'Not supplied'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-[11px] text-muted">Confirmed class</dt>
                  <dd>
                    {detection.classConfirmed ? (
                      <MaterialBadge value={detection.classConfirmed} size="sm" />
                    ) : (
                      <span className="font-mono text-[10px] text-muted/60">Not confirmed</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            <ReviewControls
              value={selectedClass}
              predicted={detection.classPredicted}
              onChange={setSelectedClass}
              onValidate={handleValidate}
              onReject={() => onReview(detection, 'REJECTED', null)}
              busy={busy}
            />
          </div>
        </div>

        {onRequestDelete && (
          <div className="border-t border-line/80 bg-paper/50 px-5 py-4">
            <button
              type="button"
              onClick={() => onRequestDelete(detection)}
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-danger transition hover:bg-danger/[0.07]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete detection
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
