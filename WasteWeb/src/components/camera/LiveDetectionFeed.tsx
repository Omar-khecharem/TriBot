import { Loader2, Save, ScanLine, Trash2 } from 'lucide-react';
import type { LiveInferenceFrame, LivePrediction } from '../../types/vision';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { MaterialGlyph } from '../ui/MaterialGlyph';
import { MaterialBadge } from '../ui/MaterialBadge';
import { ConfidenceMeter } from '../ui/ConfidenceMeter';
import { formatNumber, formatTime } from '../../utils/format';
import { cn } from '../../utils/cn';

interface LiveDetectionFeedProps {
  feed: LivePrediction[];
  latestFrame: LiveInferenceFrame | null;
  isRunning: boolean;
  isProcessing: boolean;
  selectedKeys: Set<string>;
  isSaving: boolean;
  onToggleSelection: (key: string) => void;
  onToggleAll: () => void;
  onSaveSelected: () => void;
  onClear: () => void;
}

export function LiveDetectionFeed({
  feed,
  latestFrame,
  isRunning,
  isProcessing,
  selectedKeys,
  isSaving,
  onToggleSelection,
  onToggleAll,
  onSaveSelected,
  onClear,
}: LiveDetectionFeedProps) {
  const selectedCount = feed.filter((prediction) => selectedKeys.has(prediction.key)).length;
  const allSelected = feed.length > 0 && selectedCount === feed.length;

  return (
    <section className="panel flex min-h-0 flex-col overflow-hidden" aria-label="Live detection feed">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="label-mono">Prediction feed</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">Latest predictions</h2>
        </div>
        <div className="flex items-center gap-2">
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
                className={cn(
                  'h-1.5 w-1.5 rounded-[1px]',
                  isRunning ? 'bg-success-500' : 'bg-muted/50',
                )}
                aria-hidden="true"
              />
            )}
            {isProcessing ? 'Analyzing' : isRunning ? 'Running' : 'Paused'}
          </span>
          {feed.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="icon-button h-7 w-7"
              aria-label="Clear prediction feed"
              title="Clear feed"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {feed.length > 0 && (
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
              Save selected
            </Button>
          </div>
        </div>
      )}

      {latestFrame && latestFrame.predictions.length === 0 && (
        <div className="border-b border-line bg-paper/60 px-5 py-2.5 text-[11px] text-muted">
          Latest frame analyzed / no objects detected.
        </div>
      )}

      {feed.length === 0 ? (
        <EmptyState
          compact
          icon={<ScanLine className="h-5 w-5" aria-hidden="true" />}
          title="Waiting for predictions"
          description="Start the camera and enable live inference. Select the predictions you want to keep, then save them to the registry."
        />
      ) : (
        <div className="max-h-[560px] divide-y divide-line overflow-y-auto">
          {feed.map((prediction) => (
            <label
              key={prediction.key}
              className="flex cursor-pointer items-start gap-3 px-5 py-3 transition hover:bg-paper/70"
            >
              <input
                type="checkbox"
                checked={selectedKeys.has(prediction.key)}
                onChange={() => onToggleSelection(prediction.key)}
                className="mt-1 h-3.5 w-3.5 shrink-0 rounded-sm border-line accent-forest"
                aria-label={`Select ${prediction.classPredicted.toLowerCase()} prediction`}
              />
              <MaterialGlyph value={prediction.classPredicted} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <MaterialBadge value={prediction.classPredicted} size="sm" />
                  <ConfidenceMeter value={prediction.confidence} compact />
                  <span className="font-mono text-[10px] text-muted">
                    {formatTime(prediction.timestamp)}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                  <span>{formatNumber(Math.round(prediction.processingTime * 1000))} ms</span>
                  <span className="text-line" aria-hidden="true">
                    /
                  </span>
                  <span className="rounded-sm border border-line px-1.5 py-0.5 text-[8px] tracking-[0.1em]">
                    Temporary
                  </span>
                  {prediction.bbox && (
                    <span className="max-w-[150px] truncate normal-case tracking-normal" title={prediction.bbox}>
                      {prediction.bbox}
                    </span>
                  )}
                </div>
              </div>
            </label>
          ))}
        </div>
      )}

      <div className="mt-auto border-t border-line bg-paper/60 px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
          <span>{formatNumber(feed.length)} predictions in feed</span>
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
