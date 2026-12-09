import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { CameraViewport } from '../components/camera/CameraViewport';
import { CameraControls } from '../components/camera/CameraControls';
import { LiveDetectionFeed } from '../components/camera/LiveDetectionFeed';
import { LiveMaterialTally } from '../components/camera/LiveMaterialTally';
import { RegistrySnapshot } from '../components/camera/RegistrySnapshot';
import { SessionTelemetry } from '../components/camera/SessionTelemetry';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { useLiveOperations } from '../context/LiveOperationsContext';
import { useDetections } from '../hooks/useDetections';
import { useSaveVisionDetectionsMutation } from '../hooks/useDetectionMutations';
import { useOperations } from '../context/OperationsContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { useToast } from '../context/ToastContext';
import type { VisionSaveItem } from '../types/vision';
import { getApiErrorMessage } from '../utils/errors';
import { formatNumber } from '../utils/format';
import { cn } from '../utils/cn';

export function OverviewPage() {
  usePageTitle('Live operations');

  const { pushToast } = useToast();
  const {
    statistics,
    refreshing: statisticsRefreshing,
    refresh: refreshStatistics,
  } = useOperations();
  const {
    data: detections,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
  } = useDetections();

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const saveDetectionsMutation = useSaveVisionDetectionsMutation();

  const {
    stream,
    cameraStatus,
    cameraError,
    dimensions,
    tracks,
    latestFrame,
    isRunning,
    isProcessing,
    inferenceError,
    intervalMs,
    setIntervalMs,
    session,
    startSession,
    stopSession,
    start,
    pause,
    captureNow,
    markSaved,
  } = useLiveOperations();

  const handleStartCamera = useCallback(() => {
    void startSession();
  }, [startSession]);

  useEffect(() => {
    setClock(Date.now());

    if (!session.startedAt || session.endedAt) {
      return;
    }

    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session.startedAt, session.endedAt]);

  const liveTracks = useMemo(
    () =>
      tracks
        .filter((track) => !track.saved)
        .sort((left, right) => new Date(right.lastSeen).getTime() - new Date(left.lastSeen).getTime())
        .slice(0, 30),
    [tracks],
  );

  const selectedTracks = useMemo(
    () => liveTracks.filter((track) => selectedKeys.has(track.trackingId)),
    [liveTracks, selectedKeys],
  );

  useEffect(() => {
    setSelectedKeys((current) => {
      const available = new Set(liveTracks.map((track) => track.trackingId));
      const next = new Set([...current].filter((key) => available.has(key)));
      return next.size === current.size ? current : next;
    });
  }, [liveTracks]);

  const recentRegistered = useMemo(
    () =>
      [...detections]
        .sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime())
        .slice(0, 6),
    [detections],
  );

  const pending = statistics?.pendingCount ?? 0;
  const refreshing = statisticsRefreshing;
  const durationMs = session.startedAt
    ? Math.max(0, (session.endedAt ?? clock) - session.startedAt)
    : 0;

  const handleStopCamera = useCallback(() => {
    stopSession();
  }, [stopSession]);

  const handleRetry = () => {
    if (cameraStatus === 'active') {
      captureNow();
      return;
    }
    void handleStartCamera();
  };

  const handleSync = async () => {
    await Promise.allSettled([refreshStatistics(), refreshHistory()]);
  };

  const handleToggleSelection = (trackingId: string) => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(trackingId)) {
        next.delete(trackingId);
      } else {
        next.add(trackingId);
      }
      return next;
    });
  };

  const handleToggleAll = () => {
    if (liveTracks.length > 0 && selectedTracks.length === liveTracks.length) {
      setSelectedKeys(new Set());
      return;
    }
    setSelectedKeys(new Set(liveTracks.map((track) => track.trackingId)));
  };

  const handleSaveSelected = async () => {
    if (selectedTracks.length === 0) {
      return;
    }

    setIsSaving(true);

    try {
      const payload: VisionSaveItem[] = selectedTracks.map((track) => ({
        classPredicted: track.classPredicted,
        confidence: track.confidence,
        bbox: track.bbox,
        timestamp: track.lastSeen,
        imageCropUrl: track.cropUrl,
      }));
      const saved = await saveDetectionsMutation.mutateAsync(payload);
      const routedToReview = saved.filter((detection) => detection.reviewStatus === 'PENDING').length;

      markSaved(
        selectedTracks.map((track) => track.trackingId),
        saved,
      );
      setSelectedKeys(new Set());

      pushToast({
        tone: 'success',
        title: 'Tracks registered',
        message: `${saved.length} ${
          saved.length === 1 ? 'object was' : 'objects were'
        } added to the registry.${routedToReview > 0 ? ` ${routedToReview} routed to review.` : ''}`,
      });
    } catch (saveError) {
      pushToast({
        tone: 'error',
        title: 'Tracks could not be registered',
        message: getApiErrorMessage(saveError),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-line pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 flex items-center gap-2.5">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-sm',
                isRunning ? 'bg-lime animate-pulse-soft' : 'bg-muted/40',
              )}
              aria-hidden="true"
            />
            <span className="label-mono">Live operations center</span>
          </div>
          <h1 className="font-display text-[30px] font-semibold leading-[1.06] tracking-[-0.03em] text-forest sm:text-[38px]">
            The line, in real time.
          </h1>
          <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-muted sm:text-sm">
            One live camera feed, stable object tracking and the current session status. Temporary predictions stay in
            the browser until an operator registers them.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            icon={
              <RefreshCw
                className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                aria-hidden="true"
              />
            }
            onClick={() => void handleSync()}
            disabled={refreshing}
          >
            Sync registry
          </Button>
          <Link
            to="/review"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-3.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Review queue
            {pending > 0 && (
              <span className="rounded-sm bg-white/15 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-white">
                {formatNumber(pending)}
              </span>
            )}
          </Link>
        </div>
      </div>

      {inferenceError && <InlineError message={inferenceError} onRetry={handleRetry} />}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section
            className="overflow-hidden rounded-lg border border-navy-800 bg-navy-950 shadow-panel"
            aria-label="Live camera console"
          >
            <CameraViewport
              stream={stream}
              status={cameraStatus}
              dimensions={dimensions}
              latestFrame={latestFrame}
              isRunning={isRunning}
              isProcessing={isProcessing}
              error={cameraError}
              inferenceError={inferenceError}
            />
            <CameraControls
              status={cameraStatus}
              isRunning={isRunning}
              isProcessing={isProcessing}
              intervalMs={intervalMs}
              session={session}
              onStartCamera={() => void handleStartCamera()}
              onStopCamera={handleStopCamera}
              onStartLive={start}
              onStopLive={pause}
              onCaptureNow={captureNow}
              onIntervalChange={setIntervalMs}
            />
          </section>

          <LiveDetectionFeed
            tracks={liveTracks}
            latestFrame={latestFrame}
            isRunning={isRunning}
            isProcessing={isProcessing}
            selectedKeys={selectedKeys}
            isSaving={isSaving}
            onToggleSelection={handleToggleSelection}
            onToggleAll={handleToggleAll}
            onSaveSelected={() => void handleSaveSelected()}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <LiveMaterialTally tracks={liveTracks} session={session} />
          <SessionTelemetry
            session={session}
            durationMs={durationMs}
            cameraStatus={cameraStatus}
            isRunning={isRunning}
            isProcessing={isProcessing}
            inferenceError={inferenceError}
            apiError={historyError}
            apiLoading={historyLoading}
            intervalMs={intervalMs}
          />
          <RegistrySnapshot
            detections={recentRegistered}
            loading={historyLoading}
            error={historyError}
            onRetry={() => void refreshHistory()}
          />
        </div>
      </div>

      <p className="px-1 text-[10px] leading-relaxed text-muted/70">
        The live session keeps running across the workspace, so tracks and telemetry are preserved when you move
        between pages. Only tracks explicitly registered by an operator are persisted in the operations registry.
      </p>
    </div>
  );
}
