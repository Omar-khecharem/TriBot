import { Loader2, Save, ScanLine } from 'lucide-react';
import type { LiveInferenceFrame, LiveTrack } from '../../types/vision';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { DetectionThumb } from '../ui/DetectionThumb';
import { MaterialBadge } from '../ui/MaterialBadge';
import { ConfidenceMeter } from '../ui/ConfidenceMeter';
import { formatNumber, formatTime } from '../../utils/format';
import { cn } from '../../utils/cn';

interface LiveDetectionFeedProps {
  tracks: LiveTrack[];
  latestFrame: LiveInferenceFrame | null;
  isRunning: boolean;
  isProcessing: boolean;
  selectedKeys: Set<string>;
  isSaving: boolean;
  onToggleSelection: (trackingId: string) => void;
  onToggleAll: () => void;
  onSaveSelected: () => void;
}

export function LiveDetectionFeed({
  tracks,
  latestFrame,
  isRunning,
  isProcessing,
  selectedKeys,
  isSaving,
  onToggleSelection,
  onToggleAll,
  onSaveSelected,
}: LiveDetectionFeedProps) {
  const selectedCount = tracks.filter((track) => selectedKeys.has(track.trackingId)).length;
  const allSelected = tracks.length > 0 && selectedCount === tracks.length;

  return (
    <section className="panel flex min-h-0 flex-1 flex-col overflow-hidden" aria-label="Live detection feed">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="label-mono">Current stream</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">Live detection feed</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
            {formatNumber(tracks.length)} in feed
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-sm border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em]',
              isRunning
                ? 'border-success-500/25 bg-success-50 text-success-700'
                : 'border-line bg-paper text-muted',
            )}
          >
            {isProcessing ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <span
                className={cn('h-1.5 w-1.5 rounded-[1px]', isRunning ? 'bg-success-500' : 'bg-muted/50')}
                aria-hidden="true"
              />
            )}
            {isProcessing ? 'Analyzing' : isRunning ? 'Streaming' : 'Paused'}
          </span>
        </div>
      </div>

      {tracks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/60 px-5 py-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-graphite">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onToggleAll}
              className="h-3.5 w-3.5 rounded-sm border-line accent-forest"
            />
            Select all
          </label>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] tabular-nums text-muted">
              {formatNumber(selectedCount)} selected
            </span>
            <Button
              size="sm"
              onClick={onSaveSelected}
              loading={isSaving}
              disabled={selectedCount === 0 || isSaving}
              icon={<Save className="h-4 w-4" aria-hidden="true" />}
            >
              Register selected
            </Button>
          </div>
        </div>
      )}

      {latestFrame && latestFrame.predictions.length === 0 && tracks.length === 0 && (
        <div className="border-b border-line bg-paper/60 px-5 py-2.5 text-[11px] text-muted">
          Latest frame analyzed / no objects detected.
        </div>
      )}

      {tracks.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <EmptyState
            compact
            icon={<ScanLine className="h-5 w-5" aria-hidden="true" />}
            title={isRunning ? 'Watching the stream' : 'Live feed paused'}
            description={
              isRunning
                ? 'Tracked objects appear here as soon as the model finds them. Nothing is recorded until you register a track.'
                : 'Resume live inference to keep tracking objects in the current session.'
            }
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {tracks.map((track) => (
            <label
              key={track.trackingId}
              className="flex cursor-pointer items-start gap-3 px-5 py-3 transition hover:bg-paper/70"
            >
              <input
                type="checkbox"
                checked={selectedKeys.has(track.trackingId)}
                onChange={() => onToggleSelection(track.trackingId)}
                className="mt-4 h-3.5 w-3.5 shrink-0 rounded-sm border-line accent-forest"
                aria-label={`Select ${track.trackingId}`}
              />
              <DetectionThumb
                src={track.cropUrl}
                alt={`Crop for ${track.trackingId}`}
                className="h-11 w-11 shrink-0 rounded-md border border-line"
                iconClassName="h-4 w-4"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-graphite">
                    {track.trackingId}
                  </span>
                  <MaterialBadge value={track.classPredicted} size="sm" />
                  <ConfidenceMeter value={track.confidence} compact />
                  <span className="font-mono text-[10px] text-muted">{formatTime(track.lastSeen)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                  <span className="rounded-sm border border-line bg-paper px-1.5 py-0.5 text-[8px] tracking-[0.1em]">
                    Temporary
                  </span>
                  <span>{formatNumber(track.frameCount)} frames</span>
                  <span className="text-line" aria-hidden="true">
                    /
                  </span>
                  <span>first {formatTime(track.firstSeen)}</span>
                  {track.bbox && (
                    <>
                      <span className="text-line" aria-hidden="true">
                        /
                      </span>
                      <span className="max-w-[150px] truncate normal-case tracking-normal" title={track.bbox}>
                        {track.bbox}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </label>
          ))}
        </div>
      )}

      <div className="mt-auto border-t border-line bg-paper/60 px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
          <span>Unique tracks, not per-frame duplicates</span>
          <span>
            {latestFrame
              ? `Last frame ${formatNumber(Math.round(latestFrame.processingTime * 1000))} ms`
              : 'Awaiting first frame'}
          </span>
        </div>
      </div>
    </section>
  );
}
