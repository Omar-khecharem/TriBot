import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { MaterialBadge } from '../components/ui/MaterialBadge';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConfidenceMeter } from '../components/ui/ConfidenceMeter';
import { DetectionThumb } from '../components/ui/DetectionThumb';
import { MaterialGlyph } from '../components/ui/MaterialGlyph';
import { useOperations } from '../context/OperationsContext';
import { useDetections } from '../hooks/useDetections';
import { usePageTitle } from '../hooks/usePageTitle';
import { MATERIALS } from '../utils/constants';
import { formatDateTime, formatNumber, formatPercent, relativeTime } from '../utils/format';
import { cn } from '../utils/cn';

export function OverviewPage() {
  usePageTitle('Overview');

  const {
    statistics,
    loading: statisticsLoading,
    refreshing: statisticsRefreshing,
    error: statisticsError,
    lastUpdated: statisticsUpdated,
    refresh: refreshStatistics,
  } = useOperations();

  const {
    data: detections,
    loading: detectionsLoading,
    refreshing: detectionsRefreshing,
    error: detectionsError,
    lastUpdated: detectionsUpdated,
    refresh: refreshDetections,
  } = useDetections();

  const refreshing = statisticsRefreshing || detectionsRefreshing;
  const loading = statisticsLoading || detectionsLoading;
  const error = statisticsError ?? detectionsError;
  const lastSync =
    [statisticsUpdated, detectionsUpdated]
      .filter((value): value is Date => value !== null)
      .sort((left, right) => right.getTime() - left.getTime())[0] ?? null;

  const recent = useMemo(
    () =>
      [...detections]
        .sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime())
        .slice(0, 6),
    [detections],
  );

  const pendingQueue = useMemo(
    () =>
      detections
        .filter((detection) => detection.reviewStatus === 'PENDING')
        .sort((left, right) => new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime())
        .slice(0, 4),
    [detections],
  );

  const total = statistics?.totalDetections ?? detections.length;
  const pending = statistics?.pendingCount ?? 0;
  const validated = detections.filter((detection) => detection.reviewStatus === 'VALIDATED').length;
  const unknownSignals = detections.filter((detection) => detection.classPredicted === 'UNKNOWN').length;
  const averageConfidence = detections.length
    ? detections.reduce((sum, detection) => sum + detection.confidence, 0) / detections.length
    : 0;
  const pendingShare = total > 0 ? pending / total : 0;
  const materialTotal =
    (statistics?.plasticCount ?? 0) + (statistics?.metalCount ?? 0) + (statistics?.glassCount ?? 0);
  const materialCounts = {
    PLASTIC: statistics?.plasticCount ?? 0,
    METAL: statistics?.metalCount ?? 0,
    GLASS: statistics?.glassCount ?? 0,
  };

  const handleRefresh = async () => {
    await Promise.allSettled([refreshStatistics(), refreshDetections()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live operations"
        title="The floor, at a glance."
        description="A live read on detection volume, material mix and the review decisions that shape the confirmed stream."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<RefreshCw className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden="true" />}
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              Sync now
            </Button>
            <Link
              to="/review"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-forest bg-forest px-4 text-[13px] font-semibold text-paper transition hover:bg-[#1D4C40]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Review queue
              {pending > 0 && (
                <span className="rounded-full bg-lime px-1.5 py-0.5 font-mono text-[9px] text-forest">
                  {pending}
                </span>
              )}
            </Link>
          </>
        }
      />

      {error && <InlineError message={error} onRetry={() => void handleRefresh()} />}

      <div className="grid gap-5 xl:grid-cols-[1.45fr_0.85fr]">
        <section className="relative flex min-h-[340px] flex-col overflow-hidden rounded-[24px] bg-forest p-6 text-paper shadow-soft sm:p-8">
          <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.07]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-28 -top-32 h-[360px] w-[360px] rounded-full border border-lime/10"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-40 right-16 h-[280px] w-[280px] rounded-full bg-lime/[0.06] blur-2xl"
            aria-hidden="true"
          />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" aria-hidden="true" />
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-paper/45">
                  Detection feed · live
                </span>
              </div>
              <p className="mt-5 font-display text-[13px] text-paper/55">Total detections recorded</p>
            </div>
            <ScanLine className="h-5 w-5 text-lime/70" aria-hidden="true" />
          </div>

          {loading ? (
            <div className="relative mt-4 h-[76px] w-44 animate-pulse rounded-xl bg-white/10" aria-hidden="true" />
          ) : (
            <p className="relative mt-1 font-display text-[76px] font-light leading-none tabular-nums tracking-[-0.06em] text-paper sm:text-[92px]">
              {formatNumber(total)}
            </p>
          )}

          <div className="relative mt-auto pt-8">
            <div className="flex h-2.5 gap-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              {materialTotal > 0 ? (
                MATERIALS.filter((material) => material.value !== 'UNKNOWN').map((material) => {
                  const count = materialCounts[material.value as keyof typeof materialCounts] ?? 0;
                  if (count === 0) {
                    return null;
                  }
                  return (
                    <div
                      key={material.value}
                      className="h-full rounded-full transition-[width] duration-700"
                      style={{
                        width: `${(count / materialTotal) * 100}%`,
                        backgroundColor: material.color,
                      }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full rounded-full border border-dashed border-white/15" />
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {MATERIALS.filter((material) => material.value !== 'UNKNOWN').map((material) => {
                const count = materialCounts[material.value as keyof typeof materialCounts] ?? 0;
                return (
                  <div key={material.value} className="flex items-start gap-2">
                    <span
                      className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: material.color }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-mono text-[15px] font-medium tabular-nums text-paper">
                        {formatNumber(count)}
                      </p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-[0.1em] text-paper/35">
                        {material.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 text-[10px] text-paper/35">
                <Clock3 className="h-3 w-3" aria-hidden="true" />
                {lastSync ? `Synced ${relativeTime(lastSync)}` : 'Waiting for the first sync'}
              </div>
              <Link
                to="/detections"
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-lime transition hover:text-paper"
              >
                Open ledger
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <section className="panel flex flex-col rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label-mono">Review load</p>
                <p className="mt-1.5 text-xs text-muted">Items waiting for a human decision.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber/10 text-amber" aria-hidden="true">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-6 flex items-end justify-between gap-3">
              <p className="font-display text-[52px] font-medium leading-none tabular-nums tracking-[-0.05em] text-graphite">
                {formatNumber(pending)}
              </p>
              <p className="pb-1 font-mono text-[10px] text-muted">
                {formatPercent(pendingShare, 0)} of total
              </p>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line/80" aria-hidden="true">
              <div
                className="h-full rounded-full bg-amber transition-[width] duration-700"
                style={{ width: `${Math.min(100, pendingShare * 100)}%` }}
              />
            </div>

            <div className="mt-auto flex items-center justify-between pt-5">
              <span className="text-[10px] text-muted">
                {pending > 0 ? 'Human review keeps the stream accountable.' : 'No review backlog.'}
              </span>
              <Link
                to="/review"
                className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-forest transition hover:text-forest/70"
              >
                Review
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="panel flex flex-col rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label-mono">Signal quality</p>
                <p className="mt-1.5 text-xs text-muted">A quick read on model and review health.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime/25 text-[#5E7F24]" aria-hidden="true">
                <Activity className="h-4 w-4" />
              </span>
            </div>

            <dl className="mt-5 divide-y divide-line/60">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Average confidence</dt>
                <dd className="font-mono text-[12px] font-medium text-graphite">
                  {detections.length ? formatPercent(averageConfidence, 0) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Validated records</dt>
                <dd className="font-mono text-[12px] font-medium text-graphite">{formatNumber(validated)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Unknown signals</dt>
                <dd className={cn('font-mono text-[12px] font-medium', unknownSignals > 0 ? 'text-amber' : 'text-graphite')}>
                  {formatNumber(unknownSignals)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_0.85fr]">
        <section className="panel overflow-hidden rounded-2xl" aria-label="Latest detections">
          <div className="flex items-center justify-between gap-4 border-b border-line/80 px-5 py-4">
            <div>
              <p className="label-mono">Latest activity</p>
              <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.01em] text-forest">
                Fresh from the stream
              </h2>
            </div>
            <Link
              to="/detections"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-forest"
            >
              View all
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="divide-y divide-line/60">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 px-5 py-3.5">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              compact
              icon={<ScanLine className="h-5 w-5" aria-hidden="true" />}
              title="No detections yet"
              description="New records will appear here as the operations API receives them."
            />
          ) : (
            <div className="divide-y divide-line/60">
              {recent.map((detection) => (
                <Link
                  key={detection.id}
                  to={`/detections?detection=${detection.id}`}
                  className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-paper/80"
                >
                  <DetectionThumb
                    src={detection.imageCropUrl}
                    alt={`Crop for ${detection.trackingId}`}
                    className="h-10 w-10 shrink-0 rounded-xl border border-line/80"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-mono text-[11px] font-medium text-graphite">
                        {detection.trackingId}
                      </p>
                      <span className="hidden text-[10px] text-muted sm:inline">
                        {relativeTime(detection.timestamp)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <MaterialBadge value={detection.classPredicted} size="sm" />
                      <ConfidenceMeter value={detection.confidence} compact />
                    </div>
                  </div>
                  <StatusBadge value={detection.reviewStatus} size="sm" className="hidden sm:inline-flex" />
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-forest" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel flex flex-col overflow-hidden rounded-2xl" aria-label="Review queue preview">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
            <div>
              <p className="label-mono">Review queue</p>
              <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.01em] text-forest">
                Needs a human
              </h2>
            </div>
            <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-amber/10 px-2 font-mono text-[10px] font-semibold text-amber">
              {formatNumber(pending)}
            </span>
          </div>

          {pendingQueue.length === 0 ? (
            <EmptyState
              compact
              icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
              title="Queue is clear"
              description="No pending decisions. The confirmed stream is fully reviewed."
            />
          ) : (
            <div className="divide-y divide-line/60">
              {pendingQueue.map((detection) => (
                <Link
                  key={detection.id}
                  to={`/review?id=${detection.id}`}
                  className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-paper/80"
                >
                  <MaterialGlyph value={detection.classPredicted} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[11px] font-medium text-graphite">
                      {detection.trackingId}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {relativeTime(detection.timestamp)} · {formatPercent(detection.confidence, 0)}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-forest" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}

          <div className="mt-auto border-t border-line/80 bg-paper/40 px-5 py-3.5">
            <Link
              to="/review"
              className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-forest"
            >
              Open review center
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <p className="px-1 text-[10px] text-muted/70">
        Data reflects the operations API at {lastSync ? formatDateTime(lastSync) : 'an unknown time'}. Records are held in
        memory by the backend and reset when it restarts.
      </p>
    </div>
  );
}
