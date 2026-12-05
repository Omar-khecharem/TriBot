import { ArrowUpRight } from 'lucide-react';
import type { Detection } from '../types/detection';
import { formatDateTime, formatPercent, relativeTime } from '../utils/format';
import { MaterialBadge } from './ui/MaterialBadge';
import { StatusBadge } from './ui/StatusBadge';
import { ConfidenceMeter } from './ui/ConfidenceMeter';
import { DetectionThumb } from './ui/DetectionThumb';

interface DetectionTableProps {
  detections: Detection[];
  onSelect: (detection: Detection) => void;
}

export function DetectionTable({ detections, onSelect }: DetectionTableProps) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line/80 bg-paper/50">
              <th className="px-5 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                Detection
              </th>
              <th className="px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                Predicted
              </th>
              <th className="px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                Confidence
              </th>
              <th className="px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                Review
              </th>
              <th className="px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                Confirmed
              </th>
              <th className="w-12 px-4 py-3" aria-label="Open detail" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {detections.map((detection) => (
              <tr
                key={detection.id}
                tabIndex={0}
                onClick={() => onSelect(detection)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(detection);
                  }
                }}
                className="group cursor-pointer transition hover:bg-paper/80 focus:bg-paper"
                aria-label={`Open detection ${detection.trackingId}`}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <DetectionThumb
                      src={detection.imageCropUrl}
                      alt={`Crop for ${detection.trackingId}`}
                      className="h-10 w-10 shrink-0 rounded-xl border border-line/80"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11px] font-medium text-graphite">
                        {detection.trackingId}
                      </p>
                      <p
                        className="mt-0.5 truncate text-[10px] text-muted"
                        title={formatDateTime(detection.timestamp)}
                      >
                        {relativeTime(detection.timestamp)} · {formatDateTime(detection.timestamp)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <MaterialBadge value={detection.classPredicted} size="sm" />
                </td>
                <td className="px-4 py-3.5">
                  <ConfidenceMeter value={detection.confidence} />
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge value={detection.reviewStatus} size="sm" />
                </td>
                <td className="px-4 py-3.5">
                  {detection.classConfirmed ? (
                    <span className="text-[11px] font-medium text-graphite">
                      {detection.classConfirmed.charAt(0) +
                        detection.classConfirmed.slice(1).toLowerCase()}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-muted/60">—</span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted/50 transition group-hover:bg-forest/[0.06] group-hover:text-forest">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-line/60 lg:hidden">
        {detections.map((detection) => (
          <button
            key={detection.id}
            type="button"
            onClick={() => onSelect(detection)}
            className="flex w-full items-start gap-3 px-4 py-4 text-left transition active:bg-paper"
          >
            <DetectionThumb
              src={detection.imageCropUrl}
              alt={`Crop for ${detection.trackingId}`}
              className="h-12 w-12 shrink-0 rounded-xl border border-line/80"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] font-medium text-graphite">
                    {detection.trackingId}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {relativeTime(detection.timestamp)}
                  </p>
                </div>
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/50" aria-hidden="true" />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <MaterialBadge value={detection.classPredicted} size="sm" />
                <StatusBadge value={detection.reviewStatus} size="sm" />
                <span className="ml-auto font-mono text-[10px] tabular-nums text-muted">
                  {formatPercent(detection.confidence, 0)}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
