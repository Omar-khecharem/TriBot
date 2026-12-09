import { Camera, Pause, Play, ScanLine, Square } from 'lucide-react';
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
  const isOpening = status === 'requesting';
  const stateLabel = isOpening
    ? 'Opening camera'
    : status === 'error'
      ? 'Camera error'
      : isActive
        ? isRunning
          ? isProcessing
            ? 'Analyzing'
            : 'Live inference'
          : 'Preview only'
        : 'Camera offline';

  const dotClass = isOpening
    ? 'bg-amber animate-pulse-soft'
    : status === 'error'
      ? 'bg-danger'
      : isActive
        ? isRunning
          ? 'bg-lime animate-pulse-soft'
          : 'bg-amber'
        : 'bg-white/30';

  return (
    <div className="flex flex-col gap-3 border-t border-white/10 bg-navy-950 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span className={cn('h-1.5 w-1.5 rounded-[1px]', dotClass)} aria-hidden="true" />
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/70" aria-live="polite">
            {stateLabel}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.1em] text-white/40">
          <span>{formatNumber(session.uniqueTracks)} objects</span>
          <span className="h-3 w-px bg-white/10" aria-hidden="true" />
          <span>
            {session.lastLatencyMs === null
              ? 'no latency'
              : `${formatNumber(session.lastLatencyMs)} ms`}
          </span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" aria-hidden="true" />
          <span className="hidden sm:inline">{formatNumber(session.frames)} frames</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!isActive ? (
          <Button
            variant="accent"
            size="sm"
            loading={isOpening}
            disabled={isOpening}
            icon={<Camera className="h-4 w-4" aria-hidden="true" />}
            onClick={onStartCamera}
          >
            {status === 'error' ? 'Reconnect camera' : 'Start camera'}
          </Button>
        ) : (
          <>
            <Button
              variant={isRunning ? 'dark' : 'accent'}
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
              {isRunning ? 'Pause' : 'Resume'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={<Square className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onStopCamera}
            >
              Stop
            </Button>
          </>
        )}

        <Button
          variant="dark"
          size="sm"
          icon={<ScanLine className="h-4 w-4" aria-hidden="true" />}
          onClick={onCaptureNow}
          disabled={!isActive || !isRunning || isProcessing}
          title="Run one inference on the current frame"
        >
          Capture
        </Button>

        <label className="sr-only" htmlFor="capture-interval">
          Capture interval
        </label>
        <select
          id="capture-interval"
          className="h-8 appearance-none rounded-md border border-white/15 bg-white/[0.06] py-0 pl-2.5 pr-8 font-mono text-[10px] text-white/70 outline-none transition hover:border-white/25 focus:border-lime/50 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF99' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 0.55rem center',
          }}
          value={intervalMs}
          onChange={(event) => onIntervalChange(Number(event.target.value))}
          disabled={!isActive}
          title="Capture interval"
        >
          {CAPTURE_INTERVAL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value} className="bg-navy-950 text-white">
              {option.label}
            </option>
          ))}
        </select>

      </div>
    </div>
  );
}
