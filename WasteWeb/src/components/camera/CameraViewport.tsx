import { useEffect, useMemo, useRef } from 'react';
import { Camera, CameraOff, Loader2, ScanLine, TriangleAlert } from 'lucide-react';
import type {
  CameraDimensions,
  CameraStatus,
  LiveInferenceFrame,
} from '../../types/vision';
import { DetectionOverlay } from './DetectionOverlay';
import { MATERIALS } from '../../utils/constants';
import { formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';

interface CameraViewportProps {
  stream: MediaStream | null;
  status: CameraStatus;
  dimensions: CameraDimensions | null;
  latestFrame: LiveInferenceFrame | null;
  isRunning: boolean;
  isProcessing: boolean;
  error?: string | null;
  inferenceError?: string | null;
}

export function CameraViewport({
  stream,
  status,
  dimensions,
  latestFrame,
  isRunning,
  isProcessing,
  error,
  inferenceError,
}: CameraViewportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    if (stream) {
      const playback = video.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch(() => undefined);
      }
    }

    return () => {
      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [stream]);

  const sourceWidth = latestFrame?.imageWidth ?? dimensions?.width ?? null;
  const sourceHeight = latestFrame?.imageHeight ?? dimensions?.height ?? null;

  const statusLabel =
    status === 'active'
      ? isRunning
        ? 'Camera live'
        : 'Camera preview'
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

  const overlayVisible =
    status === 'active' && isRunning && !inferenceError && latestFrame !== null;
  const objectCount = overlayVisible ? latestFrame.predictions.length : 0;

  const frameMaterials = useMemo(() => {
    if (!overlayVisible || !latestFrame) {
      return [];
    }

    const counts = latestFrame.predictions.reduce<Record<string, number>>((accumulator, prediction) => {
      accumulator[prediction.classPredicted] = (accumulator[prediction.classPredicted] ?? 0) + 1;
      return accumulator;
    }, {});

    return MATERIALS.filter((material) => (counts[material.value] ?? 0) > 0).map((material) => ({
      ...material,
      count: counts[material.value] ?? 0,
    }));
  }, [latestFrame, overlayVisible]);

  return (
    <div
      className="relative w-full overflow-hidden bg-navy-950"
      style={{
        aspectRatio: sourceWidth && sourceHeight ? `${sourceWidth} / ${sourceHeight}` : '16 / 9',
      }}
    >
      <div className="grid-lines pointer-events-none absolute inset-0 z-0 opacity-[0.06]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_38%,rgba(47,138,99,0.12),transparent_62%)]"
        aria-hidden="true"
      />

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={cn(
          'absolute inset-0 z-[1] h-full w-full object-contain transition-opacity duration-500',
          status === 'active' ? 'opacity-100' : 'opacity-0',
        )}
      />

      {overlayVisible && <DetectionOverlay frame={latestFrame} />}

      {status !== 'active' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center text-white">
          <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-lime">
            {status === 'requesting' ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : status === 'error' ? (
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Camera className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <p className="mt-5 font-display text-2xl font-semibold tracking-[-0.02em]">
            {status === 'requesting'
              ? 'Opening the camera'
              : status === 'error'
                ? 'Camera unavailable'
                : 'Camera is off'}
          </p>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/45">
            {status === 'requesting'
              ? 'Approve the browser permission prompt to open the live production feed.'
              : status === 'error'
                ? error ??
                  'Check camera permissions and make sure no other application is using the device.'
                : 'The camera starts automatically when this page opens. Use Start camera to reconnect.'}
          </p>
          {status === 'error' && error && (
            <p className="mt-3 max-w-lg rounded-md border border-danger/30 bg-danger/10 px-3 py-2 font-mono text-[10px] leading-relaxed text-white/70">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-sm border border-white/10 bg-navy-950/75 px-2.5 py-1.5 backdrop-blur-md">
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-[1px]',
            statusDotClass,
            status === 'active' && isRunning && 'animate-pulse-soft',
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

      {overlayVisible && frameMaterials.length > 0 && (
        <div
          className="absolute left-4 top-14 z-20 flex flex-col gap-1.5"
          aria-label="Detected materials"
        >
          {frameMaterials.map((material) => (
            <div
              key={material.value}
              className="flex items-center gap-2 rounded-sm border border-white/10 bg-navy-950/75 px-2 py-1 backdrop-blur-md"
            >
              <span
                className="h-2 w-2 rounded-full ring-1 ring-white/20"
                style={{ backgroundColor: material.color }}
                aria-hidden="true"
              />
              <span className="font-mono text-[10px] font-semibold tracking-[0.02em] text-white">
                {material.label}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-white/55">
                x{material.count}
              </span>
            </div>
          ))}
        </div>
      )}

      {status === 'active' && (
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2 rounded-sm border border-white/10 bg-navy-950/75 px-2.5 py-1.5 backdrop-blur-md">
          {inferenceError ? (
            <TriangleAlert className="h-3 w-3 text-amber" aria-hidden="true" />
          ) : isProcessing ? (
            <Loader2 className="h-3 w-3 animate-spin text-lime" aria-hidden="true" />
          ) : isRunning ? (
            <span className="h-1.5 w-1.5 rounded-[1px] bg-lime" aria-hidden="true" />
          ) : (
            <ScanLine className="h-3 w-3 text-white/50" aria-hidden="true" />
          )}
          <span
            className={cn(
              'font-mono text-[9px] uppercase tracking-[0.14em]',
              inferenceError ? 'text-amber' : 'text-white/75',
            )}
          >
            {inferenceError
              ? 'Inference fault'
              : isProcessing
                ? 'Analyzing frame'
                : isRunning
                  ? 'Live inference'
                  : 'Preview only'}
          </span>
          {overlayVisible && (
            <>
              <span className="h-3 w-px bg-white/15" aria-hidden="true" />
              <span className="font-mono text-[9px] tabular-nums tracking-[0.08em] text-white/55">
                {formatNumber(objectCount)} obj
              </span>
            </>
          )}
        </div>
      )}

      {overlayVisible && latestFrame.predictions.length === 0 && (
        <div className="absolute bottom-14 left-1/2 z-20 -translate-x-1/2 rounded-sm border border-white/10 bg-navy-950/75 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 backdrop-blur-md">
          Frame clear / no objects
        </div>
      )}

      {status === 'active' && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-end justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-white/50">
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

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-24 bg-gradient-to-t from-navy-950/80 to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
