import type { RefObject } from 'react';
import { Camera, CameraOff, Loader2, ScanLine } from 'lucide-react';
import type {
  CameraDimensions,
  CameraStatus,
  LiveInferenceFrame,
} from '../../types/vision';
import { DetectionOverlay } from './DetectionOverlay';
import { formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';

interface CameraViewportProps {
  videoRef: RefObject<HTMLVideoElement>;
  status: CameraStatus;
  dimensions: CameraDimensions | null;
  latestFrame: LiveInferenceFrame | null;
  isRunning: boolean;
  isProcessing: boolean;
}

export function CameraViewport({
  videoRef,
  status,
  dimensions,
  latestFrame,
  isRunning,
  isProcessing,
}: CameraViewportProps) {
  const statusLabel =
    status === 'active'
      ? 'Camera live'
      : status === 'requesting'
        ? 'Requesting access'
        : status === 'error'
          ? 'Camera error'
          : 'Camera off';

  const statusDotClass =
    status === 'active'
      ? 'bg-lime'
      : status === 'requesting'
        ? 'bg-amber'
        : status === 'error'
          ? 'bg-danger'
          : 'bg-white/35';

  return (
    <section
      className="relative overflow-hidden rounded-lg border border-navy-800 bg-navy-950 shadow-soft"
      aria-label="Live camera preview"
    >
      <div
        className="relative w-full"
        style={{
          aspectRatio: dimensions ? `${dimensions.width} / ${dimensions.height}` : '16 / 9',
        }}
      >
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden="true" />
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-300',
            status === 'active' ? 'opacity-100' : 'opacity-0',
          )}
        />

        {status === 'active' && latestFrame && <DetectionOverlay frame={latestFrame} />}

        {status !== 'active' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
            <span className="flex h-14 w-14 items-center justify-center rounded-md border border-white/10 bg-white/[0.05] text-lime">
              {status === 'requesting' ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : status === 'error' ? (
                <CameraOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Camera className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <p className="mt-5 font-display text-xl font-semibold tracking-[-0.02em]">
              {status === 'requesting'
                ? 'Opening the camera'
                : status === 'error'
                  ? 'Camera unavailable'
                  : 'Camera is off'}
            </p>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-white/45">
              {status === 'requesting'
                ? 'Approve the browser permission prompt to start the live preview.'
                : status === 'error'
                  ? 'Check camera permissions and make sure no other application is using the device.'
                  : 'Start the camera to open a real-time preview and send frames for detection.'}
            </p>
          </div>
        )}

        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-sm border border-white/10 bg-navy-950/80 px-2.5 py-1.5 backdrop-blur-md">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-[1px]',
              statusDotClass,
              status === 'active' && 'animate-pulse-soft',
            )}
            aria-hidden="true"
          />
          <span
            className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/75"
            aria-live="polite"
          >
            {statusLabel}
          </span>
        </div>

        {status === 'active' && (
          <div className="absolute right-4 top-4 flex items-center gap-2 rounded-sm border border-white/10 bg-navy-950/80 px-2.5 py-1.5 backdrop-blur-md">
            {isProcessing ? (
              <Loader2 className="h-3 w-3 animate-spin text-lime" aria-hidden="true" />
            ) : isRunning ? (
              <span className="h-1.5 w-1.5 rounded-[1px] bg-lime" aria-hidden="true" />
            ) : (
              <ScanLine className="h-3 w-3 text-white/50" aria-hidden="true" />
            )}
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/75">
              {isProcessing ? 'Analyzing frame' : isRunning ? 'Live inference' : 'Preview only'}
            </span>
          </div>
        )}

        {status === 'active' && (
          <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-white/55">
            <span>
              {dimensions ? `${dimensions.width} x ${dimensions.height}` : 'Unknown resolution'}
              {latestFrame ? ` / ${latestFrame.imageWidth} x ${latestFrame.imageHeight} source` : ''}
            </span>
            <span>
              {latestFrame
                ? `${formatNumber(Math.round(latestFrame.processingTime * 1000))} ms inference`
                : 'Awaiting inference'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
