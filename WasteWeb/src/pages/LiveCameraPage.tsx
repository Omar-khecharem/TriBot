import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Camera,
  Clock3,
  ScanLine,
  Server,
  Timer,
  Wifi,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { InlineError } from '../components/ui/InlineError';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { MaterialBadge } from '../components/ui/MaterialBadge';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfidenceMeter } from '../components/ui/ConfidenceMeter';
import { DetectionThumb } from '../components/ui/DetectionThumb';
import { CameraViewport } from '../components/camera/CameraViewport';
import { CameraControls } from '../components/camera/CameraControls';
import { LiveDetectionFeed } from '../components/camera/LiveDetectionFeed';
import { useCamera } from '../hooks/useCamera';
import { useLiveDetection } from '../hooks/useLiveDetection';
import { useDetections } from '../hooks/useDetections';
import { usePageTitle } from '../hooks/usePageTitle';
import { useToast } from '../context/ToastContext';
import { saveVisionDetections } from '../services/vision';
import { notifyDataChanged } from '../services/api';
import type { VisionSaveItem } from '../types/vision';
import { MATERIALS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/errors';
import { formatNumber, relativeTime } from '../utils/format';
import { cn } from '../utils/cn';

function StatusRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'live' | 'warning' | 'idle';
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em]">
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-[1px]',
            tone === 'live' ? 'bg-success-500' : tone === 'warning' ? 'bg-amber' : 'bg-muted/50',
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            tone === 'live' ? 'text-success-700' : tone === 'warning' ? 'text-amber' : 'text-muted',
          )}
        >
          {value}
        </span>
      </dd>
    </div>
  );
}

export function LiveCameraPage() {
  usePageTitle('Live Camera');

  const { pushToast } = useToast();
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const {
    videoRef,
    status,
    error: cameraError,
    dimensions,
    startCamera,
    stopCamera,
    captureFrame,
  } = useCamera();

  const {
    feed,
    latestFrame,
    isRunning,
    isProcessing,
    error: inferenceError,
    intervalMs,
    setIntervalMs,
    session,
    start,
    stop,
    captureNow,
    clearFeed,
    removePredictions,
  } = useLiveDetection({
    captureFrame,
    isCameraActive: status === 'active',
  });

  const {
    data: detections,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
  } = useDetections();

  const recentHistory = useMemo(
    () =>
      [...detections]
        .sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime())
        .slice(0, 6),
    [detections],
  );

  const detectionMix = useMemo(() => {
    const counts = MATERIALS.map((material) => ({
      ...material,
      count: feed.filter((prediction) => prediction.classPredicted === material.value).length,
    }));
    return { counts, total: feed.length };
  }, [feed]);

  const error = cameraError ?? inferenceError;
  const selectedPredictions = feed.filter((prediction) => selectedKeys.has(prediction.key));
  const allSelected = feed.length > 0 && selectedPredictions.length === feed.length;

  const handleStartCamera = async () => {
    const started = await startCamera();
    if (started) {
      start();
    }
  };

  const handleStopCamera = () => {
    stop();
    stopCamera();
  };

  const handleRetry = () => {
    if (status === 'active') {
      captureNow();
      return;
    }
    void handleStartCamera();
  };

  const handleToggleSelection = (key: string) => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedKeys(new Set());
      return;
    }
    setSelectedKeys(new Set(feed.map((prediction) => prediction.key)));
  };

  const handleClearFeed = () => {
    clearFeed();
    setSelectedKeys(new Set());
  };

  const handleSaveSelected = async () => {
    if (selectedPredictions.length === 0) {
      return;
    }

    setIsSaving(true);

    try {
      const payload: VisionSaveItem[] = selectedPredictions.map((prediction) => ({
        classPredicted: prediction.classPredicted,
        confidence: prediction.confidence,
        bbox: prediction.bbox,
        timestamp: prediction.timestamp,
        imageCropUrl: null,
      }));
      const saved = await saveVisionDetections(payload);
      const pending = saved.filter((detection) => detection.reviewStatus === 'PENDING').length;

      notifyDataChanged();
      removePredictions(selectedPredictions.map((prediction) => prediction.key));
      setSelectedKeys(new Set());
      void refreshHistory();

      pushToast({
        tone: 'success',
        title: 'Detections saved',
        message: `${saved.length} ${
          saved.length === 1 ? 'detection' : 'detections'
        } added to the registry.${pending > 0 ? ` ${pending} routed to the Review Center.` : ''}`,
      });
    } catch (saveError) {
      pushToast({
        tone: 'error',
        title: 'Detections could not be saved',
        message: getApiErrorMessage(saveError),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vision station"
        title="The stream, frame by frame."
        description="Open a real camera feed, send frames to the YOLO inference service, then select the predictions that belong in the registry."
        actions={
          <Link
            to="/detections"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-3.5 text-[13px] font-semibold text-graphite transition hover:border-forest/30 hover:text-forest"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            View detections
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />

      {error && <InlineError message={error} onRetry={handleRetry} />}

      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
        <div className="space-y-5">
          <CameraViewport
            videoRef={videoRef}
            status={status}
            dimensions={dimensions}
            latestFrame={latestFrame}
            isRunning={isRunning}
            isProcessing={isProcessing}
          />

          <CameraControls
            status={status}
            isRunning={isRunning}
            isProcessing={isProcessing}
            intervalMs={intervalMs}
            session={session}
            onStartCamera={() => void handleStartCamera()}
            onStopCamera={handleStopCamera}
            onStartLive={start}
            onStopLive={stop}
            onCaptureNow={captureNow}
            onIntervalChange={setIntervalMs}
          />
        </div>

        <div className="space-y-5">
          <section className="panel overflow-hidden" aria-label="Session telemetry">
            <div className="border-b border-line px-5 py-4">
              <p className="label-mono">Session telemetry</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Station status</h2>
            </div>

            <dl className="divide-y divide-line px-5">
              <StatusRow
                label="Camera"
                value={status === 'active' ? 'Online' : status === 'requesting' ? 'Opening' : 'Offline'}
                tone={status === 'active' ? 'live' : status === 'requesting' ? 'warning' : 'idle'}
              />
              <StatusRow
                label="Inference service"
                value={inferenceError ? 'Fault' : isRunning ? 'Streaming' : 'Idle'}
                tone={inferenceError ? 'warning' : isRunning ? 'live' : 'idle'}
              />
              <StatusRow label="Operations API" value={historyError ? 'Degraded' : 'Live'} tone={historyError ? 'warning' : 'live'} />
              <StatusRow label="Capture interval" value={`${intervalMs / 1000}s`} tone="idle" />
            </dl>

            <div className="border-t border-line p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="label-mono">Detection mix</p>
                <p className="font-mono text-[10px] tabular-nums text-muted">
                  {formatNumber(detectionMix.total)} in feed
                </p>
              </div>

              {detectionMix.total === 0 ? (
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  No live predictions yet. Start the camera to populate the current session mix.
                </p>
              ) : (
                <>
                  <div className="mt-3 flex h-2 gap-1 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                    {detectionMix.counts.map((material) =>
                      material.count > 0 ? (
                        <div
                          key={material.value}
                          className="h-full"
                          style={{
                            width: `${(material.count / detectionMix.total) * 100}%`,
                            backgroundColor: material.color,
                          }}
                        />
                      ) : null,
                    )}
                  </div>
                  <dl className="mt-4 space-y-2">
                    {detectionMix.counts.map((material) => (
                      <div key={material.value} className="flex items-center justify-between gap-3">
                        <dt className="flex items-center gap-2 text-[11px] text-muted">
                          <span
                            className="h-1.5 w-1.5 rounded-sm"
                            style={{ backgroundColor: material.color }}
                            aria-hidden="true"
                          />
                          {material.label}
                        </dt>
                        <dd className="font-mono text-[10px] tabular-nums text-graphite">
                          {formatNumber(material.count)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
          </section>

          <LiveDetectionFeed
            feed={feed}
            latestFrame={latestFrame}
            isRunning={isRunning}
            isProcessing={isProcessing}
            selectedKeys={selectedKeys}
            isSaving={isSaving}
            onToggleSelection={handleToggleSelection}
            onToggleAll={handleToggleAll}
            onSaveSelected={() => void handleSaveSelected()}
            onClear={handleClearFeed}
          />
        </div>
      </div>

      <section className="panel overflow-hidden" aria-label="Recent detection events">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <p className="label-mono">Detection history</p>
            <h2 className="mt-1 text-[15px] font-semibold text-forest">Recent detection events</h2>
          </div>
          <Link
            to="/detections"
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-forest"
          >
            Open ledger
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {historyError ? (
          <div className="p-5">
            <InlineError message={historyError} onRetry={() => void refreshHistory()} compact />
          </div>
        ) : historyLoading ? (
          <div className="divide-y divide-line">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 px-5 py-3">
                <Skeleton className="h-9 w-9 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-2.5 w-24" />
                </div>
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>
            ))}
          </div>
        ) : recentHistory.length === 0 ? (
          <EmptyState
            compact
            icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
            title="No saved detections"
            description="Saved predictions will appear here with their review status and material class."
          />
        ) : (
          <div className="divide-y divide-line">
            {recentHistory.map((detection) => (
              <Link
                key={detection.id}
                to={`/detections?detection=${detection.id}`}
                className="group flex items-center gap-3 px-5 py-3 transition hover:bg-paper/70"
              >
                <DetectionThumb
                  src={detection.imageCropUrl}
                  alt={`Crop for ${detection.trackingId}`}
                  className="h-9 w-9 shrink-0 rounded-md border border-line"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-medium text-graphite">
                      {detection.trackingId}
                    </span>
                    <MaterialBadge value={detection.classPredicted} size="sm" />
                    <ConfidenceMeter value={detection.confidence} compact />
                  </div>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                    {relativeTime(detection.timestamp)} / capture event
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
      </section>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-[10px] text-muted/70">
        <span className="inline-flex items-center gap-1.5">
          <Camera className="h-3 w-3" aria-hidden="true" />
          Frames are captured from the active camera.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Server className="h-3 w-3" aria-hidden="true" />
          Only explicitly saved predictions become detections.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Timer className="h-3 w-3" aria-hidden="true" />
          Requests pause while the tab is hidden.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Wifi className="h-3 w-3" aria-hidden="true" />
          Live feed is temporary; history reflects the shared registry.
        </span>
      </div>
    </div>
  );
}
