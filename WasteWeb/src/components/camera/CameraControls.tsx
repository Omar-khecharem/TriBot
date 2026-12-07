import { Camera, CameraOff, Pause, Play, ScanLine } from 'lucide-react';
import type { CameraStatus, LiveDetectionSession } from '../../types/vision';
import { CAPTURE_INTERVAL_OPTIONS } from '../../hooks/useLiveDetection';
import { Button } from '../ui/Button';
import { formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';

interface CameraControlsProps {
  status: CameraStatus;
  isRunning: boolean;
  isProcessing: boolean;
  intervalMs: number;
  session: LiveDetectionSession;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onStartLive: () => void;
  onStopLive: () => void;
  onCaptureNow: () => void;
  onIntervalChange: (value: number) => void;
}

function SessionMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'danger';
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p
        className={cn(
          'mt-2 font-mono text-[20px] font-medium leading-none tabular-nums',
          tone === 'danger' ? 'text-danger' : 'text-graphite',
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function CameraControls({
  status,
  isRunning,
  isProcessing,
  intervalMs,
  session,
  onStartCamera,
  onStopCamera,
  onStartLive,
  onStopLive,
  onCaptureNow,
  onIntervalChange,
}: CameraControlsProps) {
  const isActive = status === 'active';

  return (
    <section className="panel overflow-hidden" aria-label="Camera controls">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <p className="label-mono">Camera controls</p>
          <p className="mt-1 text-[12px] text-muted">
            Start the device, run live inference, or capture a single frame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isActive ? (
            <>
              <Button
                variant={isRunning ? 'secondary' : 'primary'}
                size="sm"
                icon={
                  isRunning ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )
                }
                onClick={isRunning ? onStopLive : onStartLive}
              >
                {isRunning ? 'Pause live' : 'Start live'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<CameraOff className="h-4 w-4" aria-hidden="true" />}
                onClick={onStopCamera}
              >
                Stop camera
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              loading={status === 'requesting'}
              icon={<Camera className="h-4 w-4" aria-hidden="true" />}
              onClick={onStartCamera}
              disabled={status === 'requesting'}
            >
              Start camera
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            icon={<ScanLine className="h-4 w-4" aria-hidden="true" />}
            onClick={onCaptureNow}
            disabled={!isActive || isProcessing}
          >
            Capture now
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <SessionMetric label="Frames analyzed" value={formatNumber(session.frames)} />
        <SessionMetric label="Detections found" value={formatNumber(session.detections)} />
        <SessionMetric
          label="Last latency"
          value={session.lastLatencyMs === null ? '-' : `${formatNumber(session.lastLatencyMs)} ms`}
        />
        <SessionMetric
          label="Inference errors"
          value={formatNumber(session.errors)}
          tone={session.errors > 0 ? 'danger' : 'default'}
        />
      </dl>

      <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3.5">
        <label htmlFor="capture-interval" className="text-[11px] font-medium text-graphite">
          Capture interval
        </label>
        <select
          id="capture-interval"
          className="field-select h-8 w-auto min-w-[148px] py-0 text-[12px]"
          value={intervalMs}
          onChange={(event) => onIntervalChange(Number(event.target.value))}
        >
          {CAPTURE_INTERVAL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="text-[10px] leading-relaxed text-muted">
          Requests run only while the camera is active and the tab is visible.
        </p>
      </div>
    </section>
  );
}
