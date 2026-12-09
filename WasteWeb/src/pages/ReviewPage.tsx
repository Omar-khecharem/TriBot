import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  History,
  Inbox,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { MaterialBadge } from '../components/ui/MaterialBadge';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfidenceMeter } from '../components/ui/ConfidenceMeter';
import { DetectionThumb } from '../components/ui/DetectionThumb';
import { ReviewControls } from '../components/ReviewControls';
import { useDetections } from '../hooks/useDetections';
import {
  useClearHistoryMutation,
  useReviewDetectionMutation,
} from '../hooks/useDetectionMutations';
import { useReviewHistory } from '../hooks/useReviewHistory';
import { usePageTitle } from '../hooks/usePageTitle';
import { useReviewThreshold } from '../hooks/useReviewThreshold';
import { useToast } from '../context/ToastContext';
import type { Detection, WasteClass } from '../types/detection';
import { formatDateTime, formatNumber, formatPercent, relativeTime } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';
import { cn } from '../utils/cn';

interface PriorityMeta {
  label: string;
  rank: number;
  color: string;
  softColor: string;
  border: string;
}

function getPriority(detection: Detection, threshold: number): PriorityMeta {
  if (detection.classPredicted === 'UNKNOWN') {
    return {
      label: 'Class needed',
      rank: 0,
      color: '#9A2A20',
      softColor: 'rgba(180, 35, 24, 0.08)',
      border: '#B42318',
    };
  }
  if (detection.confidence < 0.4) {
    return {
      label: 'Critical confidence',
      rank: 1,
      color: '#9A2A20',
      softColor: 'rgba(180, 35, 24, 0.08)',
      border: '#B42318',
    };
  }
  if (detection.confidence < threshold) {
    return {
      label: 'Low confidence',
      rank: 2,
      color: '#9A6413',
      softColor: 'rgba(183, 121, 31, 0.1)',
      border: '#B7791F',
    };
  }
  return {
    label: 'Queued',
    rank: 3,
    color: '#4C6175',
    softColor: 'rgba(76, 97, 117, 0.1)',
    border: '#7C8B9A',
  };
}

function PriorityTag({ priority }: { priority: PriorityMeta }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.07em]"
      style={{
        borderColor: `${priority.border}33`,
        backgroundColor: priority.softColor,
        color: priority.color,
      }}
    >
      <span
        className="h-1 w-1 rounded-full"
        style={{ backgroundColor: priority.border }}
        aria-hidden="true"
      />
      {priority.label}
    </span>
  );
}

export function ReviewPage() {
  usePageTitle('Review Center');

  const { pushToast } = useToast();
  const reviewThreshold = useReviewThreshold();
  const history = useReviewHistory(8);
  const [searchParams] = useSearchParams();
  const requestedId = useMemo(() => {
    const rawValue = searchParams.get('id');
    const parsedValue = Number(rawValue);
    return rawValue && Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
  }, [searchParams]);
  const { data, loading, refreshing, error, lastUpdated, refresh } = useDetections({
    reviewStatus: 'PENDING',
  });
  const reviewMutation = useReviewDetectionMutation();
  const clearHistoryMutation = useClearHistoryMutation();
  const [selectedId, setSelectedId] = useState<number | null>(requestedId);
  const [selectedClass, setSelectedClass] = useState<WasteClass | null>(null);
  const [busy, setBusy] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const queue = useMemo(
    () =>
      [...data].sort((left, right) => {
        const priorityDifference =
          getPriority(left, reviewThreshold).rank - getPriority(right, reviewThreshold).rank;
        if (priorityDifference !== 0) {
          return priorityDifference;
        }
        return new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime();
      }),
    [data, reviewThreshold],
  );

  const selected = queue.find((detection) => detection.id === selectedId) ?? null;
  const selectedPriority = selected ? getPriority(selected, reviewThreshold) : null;
  const priorityCount = queue.filter(
    (detection) => getPriority(detection, reviewThreshold).rank <= 1,
  ).length;
  const decisions = history.data.filter((detection) => detection.reviewedAt !== null);

  useEffect(() => {
    if (queue.length === 0) {
      return;
    }
    if (selectedId === null || !queue.some((detection) => detection.id === selectedId)) {
      setSelectedId(queue[0].id);
    }
  }, [queue, selectedId]);

  useEffect(() => {
    if (!selected) {
      setSelectedClass(null);
      return;
    }
    setSelectedClass(
      selected.classConfirmed ??
        (selected.classPredicted === 'UNKNOWN' ? null : selected.classPredicted),
    );
  }, [selected?.id, selected?.classConfirmed, selected?.classPredicted]);

  const handleDecision = async (status: 'VALIDATED' | 'REJECTED') => {
    if (!selected) {
      return;
    }
    if (status === 'VALIDATED' && !selectedClass) {
      return;
    }

    setBusy(true);

    try {
      await reviewMutation.mutateAsync({
        id: selected.id,
        payload: {
          reviewStatus: status,
          classConfirmed: status === 'VALIDATED' ? selectedClass : null,
        },
      });
      setSelectedId(null);
      void Promise.allSettled([refresh(), history.refresh()]);
      pushToast({
        tone: 'success',
        title: status === 'VALIDATED' ? 'Review validated' : 'Detection rejected',
        message:
          status === 'VALIDATED'
            ? `${selected.trackingId} is confirmed for the selected material stream.`
            : `${selected.trackingId} has been excluded from the confirmed stream.`,
      });
    } catch (reviewError) {
      pushToast({
        tone: 'error',
        title: 'Review could not be saved',
        message: getApiErrorMessage(reviewError),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleClearHistory = async () => {
    setClearing(true);

    try {
      await clearHistoryMutation.mutateAsync();
      setSelectedId(null);
      void Promise.allSettled([refresh(), history.refresh()]);
      pushToast({
        tone: 'success',
        title: 'History cleared',
        message: 'All detection records and review decisions have been deleted.',
      });
      setClearOpen(false);
    } catch (clearError) {
      pushToast({
        tone: 'error',
        title: 'History could not be cleared',
        message: getApiErrorMessage(clearError),
      });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Human in the loop"
        title="The decisions behind the stream."
        description="Unclassified and low-confidence detections are ordered by review priority. Confirm the correct material or reject the item, then verify the recorded decision in the history below."
        actions={
          <>
            <Button
              variant="secondary"
              icon={
                <RefreshCw
                  className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                  aria-hidden="true"
                />
              }
              onClick={() => void refresh()}
              disabled={refreshing}
            >
              Refresh queue
            </Button>
            <Link
              to="/detections"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-3.5 text-[13px] font-semibold text-graphite transition hover:border-forest/30 hover:text-forest"
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              Open ledger
            </Link>
          </>
        }
      />

      {error && <InlineError message={error} onRetry={() => void refresh()} />}

      {loading ? (
        <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <div className="panel p-4">
            <Skeleton className="h-3 w-24" />
            <div className="mt-5 space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="rounded-md border border-line p-3">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="mt-2 h-2.5 w-40" />
                </div>
              ))}
            </div>
          </div>
          <div className="panel p-6">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-4 h-7 w-56" />
            <Skeleton className="mt-6 aspect-[16/8] w-full rounded-md" />
            <Skeleton className="mt-6 h-24 w-full rounded-md" />
          </div>
        </div>
      ) : queue.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
            title="Review queue is clear"
            description="Every flagged detection has an operator decision. New low-confidence or unclassified items will appear here automatically."
            action={
              <Link
                to="/detections"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-3.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
              >
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                Browse detections
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <aside
            className="panel flex flex-col overflow-hidden xl:sticky xl:top-[88px] xl:max-h-[calc(100vh-112px)]"
            aria-label="Pending review queue"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <div className="flex items-baseline gap-2">
                <h2 className="font-mono text-[16px] font-medium tabular-nums text-forest">
                  {formatNumber(queue.length)}
                </h2>
                <span className="text-[11px] text-muted">
                  {queue.length === 1 ? 'item awaiting' : 'items awaiting'} review
                </span>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                Priority first
              </span>
            </div>

            <div className="border-b border-line bg-paper/50 px-4 py-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                {priorityCount > 0
                  ? `${formatNumber(priorityCount)} high-priority ${
                      priorityCount === 1 ? 'item' : 'items'
                    }`
                  : 'No critical items in queue'}
              </p>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
              {queue.map((detection) => {
                const priority = getPriority(detection, reviewThreshold);
                const isSelected = detection.id === selectedId;

                return (
                  <button
                    key={detection.id}
                    type="button"
                    onClick={() => setSelectedId(detection.id)}
                    aria-current={isSelected}
                    className={cn(
                      'flex w-full items-start gap-3 border-l-2 px-4 py-3 text-left transition',
                      isSelected ? 'bg-forest/[0.04]' : 'border-transparent hover:bg-paper',
                    )}
                    style={isSelected ? { borderLeftColor: priority.border } : undefined}
                  >
                    <DetectionThumb
                      src={detection.imageCropUrl}
                      alt={`Crop for ${detection.trackingId}`}
                      className="h-10 w-10 shrink-0 rounded-md border border-line"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-mono text-[11px] font-medium text-graphite">
                          {detection.trackingId}
                        </p>
                        <span className="shrink-0 text-[9px] text-muted">
                          {relativeTime(detection.timestamp)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <MaterialBadge value={detection.classPredicted} size="sm" />
                        <span className="font-mono text-[9px] tabular-nums text-muted">
                          {formatPercent(detection.confidence, 0)}
                        </span>
                      </div>
                      <div className="mt-2">
                        <PriorityTag priority={priority} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 border-t border-line bg-paper/60 px-4 py-3">
              <Clock3 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <p className="text-[10px] text-muted">
                {lastUpdated ? `Queue synced ${relativeTime(lastUpdated)}` : 'Waiting for sync'}
              </p>
            </div>
          </aside>

          {selected && selectedPriority && (
            <section className="panel overflow-hidden" aria-label="Review detail">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <p className="label-mono">Review session</p>
                  <h2 className="mt-1 font-mono text-[13px] font-medium text-graphite">
                    {selected.trackingId}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityTag priority={selectedPriority} />
                  <span className="font-mono text-[10px] text-muted">
                    {formatDateTime(selected.timestamp)}
                  </span>
                  <StatusBadge value={selected.reviewStatus} size="sm" />
                </div>
              </div>

              <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
                <div className="border-b border-line lg:border-b-0 lg:border-r">
                  <div className="relative aspect-[16/10] overflow-hidden bg-paper">
                    <DetectionThumb
                      src={selected.imageCropUrl}
                      alt={`Crop for ${selected.trackingId}`}
                      className="h-full w-full"
                      iconClassName="h-8 w-8"
                    />
                    <div className="absolute left-4 top-4">
                      <MaterialBadge value={selected.classPredicted} />
                    </div>
                    <div className="absolute right-4 top-4">
                      <PriorityTag priority={selectedPriority} />
                    </div>
                    <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-sm border border-line bg-surface/90 px-2.5 py-1.5 backdrop-blur">
                      <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                        Confidence
                      </span>
                      <span className="font-mono text-[11px] font-medium tabular-nums text-graphite">
                        {formatPercent(selected.confidence, 1)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
                      <div className="bg-surface p-3.5">
                        <dt className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Predicted
                        </dt>
                        <dd className="mt-2">
                          <MaterialBadge value={selected.classPredicted} size="sm" />
                        </dd>
                      </div>
                      <div className="bg-surface p-3.5">
                        <dt className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Captured
                        </dt>
                        <dd className="mt-2 text-[11px] font-medium text-graphite">
                          {relativeTime(selected.timestamp)}
                        </dd>
                      </div>
                      <div className="bg-surface p-3.5">
                        <dt className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Record
                        </dt>
                        <dd className="mt-2 font-mono text-[11px] text-graphite">#{selected.id}</dd>
                      </div>
                      <div className="bg-surface p-3.5">
                        <dt className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Bounding box
                        </dt>
                        <dd
                          className="mt-2 truncate font-mono text-[10px] text-graphite"
                          title={selected.bbox ?? undefined}
                        >
                          {selected.bbox || 'Not supplied'}
                        </dd>
                      </div>
                    </dl>

                    <div>
                      <p className="label-mono mb-2">Confidence against threshold</p>
                      <div className="rounded-md border border-line bg-paper/60 p-3.5">
                        <ConfidenceMeter value={selected.confidence} />
                        <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                          Review threshold {formatPercent(reviewThreshold, 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col p-5">
                  <div
                    className="rounded-md border p-4"
                    style={{
                      borderColor: `${selectedPriority.border}33`,
                      backgroundColor: selectedPriority.softColor,
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      {selectedPriority.rank <= 1 ? (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: selectedPriority.color }}
                          aria-hidden="true"
                        />
                      ) : (
                        <Inbox
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: selectedPriority.color }}
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p className="text-[12px] font-semibold text-graphite">
                          Why this has priority
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          {selected.classPredicted === 'UNKNOWN'
                            ? 'The model returned UNKNOWN. A human must assign the correct material stream.'
                            : selected.confidence < reviewThreshold
                              ? `Confidence is below the ${formatPercent(
                                  reviewThreshold,
                                  0,
                                )} review threshold. Low scores are surfaced before routine confirmations.`
                              : 'This item requires an operator confirmation before it can enter the confirmed stream.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <ReviewControls
                      value={selectedClass}
                      predicted={selected.classPredicted}
                      onChange={setSelectedClass}
                      onValidate={() => void handleDecision('VALIDATED')}
                      onReject={() => void handleDecision('REJECTED')}
                      busy={busy}
                    />
                  </div>

                  <div className="mt-auto flex items-start gap-2.5 border-t border-line pt-5 lg:mt-8">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    <p className="text-[10px] leading-relaxed text-muted">
                      Decisions are written to the operations API immediately. The registry,
                      statistics and decision history refresh after every decision.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      <section className="panel overflow-hidden" aria-label="Recent review decisions">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted" aria-hidden="true" />
            <div>
              <h2 className="text-[12px] font-semibold text-graphite">Recent decisions</h2>
              <p className="mt-0.5 text-[10px] text-muted">
                Persisted operator decisions with their recorded review time.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => void history.refresh()}
            >
              Refresh history
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setClearOpen(true)}
            >
              Clear history
            </Button>
          </div>
        </div>

        {history.error && (
          <div className="px-5 py-4">
            <InlineError
              compact
              message={history.error}
              onRetry={() => void history.refresh()}
            />
          </div>
        )}

        {history.loading ? (
          <div className="divide-y divide-line" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-10 w-10" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-2.5 w-48" />
                </div>
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        ) : decisions.length === 0 ? (
          <EmptyState
            compact
            icon={<History className="h-5 w-5" aria-hidden="true" />}
            title="No review timestamps yet"
            description="The next validation or rejection will be recorded here with its decision time. Older records created before this audit field are not backfilled."
          />
        ) : (
          <div className="divide-y divide-line">
            {decisions.map((decision) => (
              <article
                key={decision.id}
                className="flex flex-wrap items-center gap-4 px-5 py-4"
              >
                <DetectionThumb
                  src={decision.imageCropUrl}
                  alt={`Crop for ${decision.trackingId}`}
                  className="h-11 w-11 shrink-0 rounded-md border border-line"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-[11px] font-medium text-graphite">
                      {decision.trackingId}
                    </p>
                    <StatusBadge value={decision.reviewStatus} size="sm" />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <MaterialBadge value={decision.classPredicted} size="sm" />
                    {decision.reviewStatus === 'VALIDATED' && decision.classConfirmed && (
                      <>
                        <span className="font-mono text-[9px] text-muted">confirmed as</span>
                        <MaterialBadge value={decision.classConfirmed} size="sm" />
                      </>
                    )}
                    <span className="font-mono text-[9px] tabular-nums text-muted">
                      {formatPercent(decision.confidence, 0)} model confidence
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[10px] font-medium text-graphite">
                    {relativeTime(decision.reviewedAt)}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] text-muted">
                    {formatDateTime(decision.reviewedAt)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={clearOpen}
        onClose={() => {
          if (!clearing) {
            setClearOpen(false);
          }
        }}
        title="Clear all history?"
        description="This permanently deletes every detection and review decision stored by the operations API. The action cannot be undone."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setClearOpen(false)} disabled={clearing}>
              Keep history
            </Button>
            <Button
              variant="danger"
              loading={clearing}
              onClick={() => void handleClearHistory()}
              icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            >
              Clear history
            </Button>
          </div>
        }
      >
        <div className="rounded-md border border-danger/20 bg-danger/[0.04] p-4">
          <p className="text-xs leading-relaxed text-muted">
            The detection ledger, the statistics and the{' '}
            <span className="font-semibold text-graphite">Recent decisions</span> list will all be
            emptied. Make sure you have exported anything you still need.
          </p>
        </div>
      </Modal>
    </div>
  );
}
