import { useMemo, type ReactNode } from 'react';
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
  TriangleAlert,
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

function Metric({
  label,
  value,
  detail,
  icon,
  tone = 'default',
  loading,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  tone?: 'default' | 'warning' | 'success';
  loading?: boolean;
}) {
  return (
    <div className="bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="label-mono">{label}</p>
        <span
          className={cn(
            'text-muted',
            tone === 'warning' && 'text-amber',
            tone === 'success' && 'text-success-600',
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-8 w-24" />
      ) : (
        <p className="mt-3 font-mono text-[30px] font-medium leading-none tracking-[-0.04em] tabular-nums text-graphite">
          {value}
        </p>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-muted">{detail}</p>
    </div>
  );
}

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
  const materialCounts = {
    PLASTIC: statistics?.plasticCount ?? 0,
    METAL: statistics?.metalCount ?? 0,
    GLASS: statistics?.glassCount ?? 0,
  };
  const materialTotal =
    materialCounts.PLASTIC + materialCounts.METAL + materialCounts.GLASS;

  const handleRefresh = async () => {
    await Promise.allSettled([refreshStatistics(), refreshDetections()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations overview"
        title="Waste operations, under control."
        description="A live read on detection volume, material mix and the review decisions that shape the confirmed stream."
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
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              Sync now
            </Button>
            <Link
              to="/review"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-3.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Review queue
              {pending > 0 && (
                <span className="rounded-sm bg-white/15 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-white">
                  {pending}
                </span>
              )}
            </Link>
          </>
        }
      />

      {error && <InlineError message={error} onRetry={() => void handleRefresh()} />}

      <section
        className="panel grid gap-px overflow-hidden bg-line sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Key metrics"
      >
        <Metric
          label="Total detections"
          value={formatNumber(total)}
          detail="Records held in the operations registry."
          icon={<ScanLine className="h-4 w-4" />}
          loading={loading}
        />
        <Metric
          label="Pending review"
          value={formatNumber(pending)}
          detail={`${formatPercent(pendingShare, 0)} of total volume awaiting a decision.`}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone={pending > 0 ? 'warning' : 'success'}
          loading={loading}
        />
        <Metric
          label="Average confidence"
          value={detections.length ? formatPercent(averageConfidence, 0) : '-'}
          detail="Mean model confidence across recent records."
          icon={<Activity className="h-4 w-4" />}
          loading={loading}
        />
        <Metric
          label="Unknown signals"
          value={formatNumber(unknownSignals)}
          detail="Unclassified records flagged for operator attention."
          icon={<TriangleAlert className="h-4 w-4" />}
          tone={unknownSignals > 0 ? 'warning' : 'success'}
          loading={loading}
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
        <section className="panel overflow-hidden" aria-label="Material throughput">
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <p className="label-mono">Stream composition</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Material throughput</h2>
            </div>
            <div className="text-right">
              <p className="font-mono text-[22px] font-medium leading-none tabular-nums text-graphite">
                {formatNumber(materialTotal)}
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                classified units
              </p>
            </div>
          </div>

          <div className="p-5">
            <div className="flex h-2.5 gap-1 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
              {materialTotal > 0 ? (
                MATERIALS.filter((material) => material.value !== 'UNKNOWN').map((material) => {
                  const count = materialCounts[material.value as keyof typeof materialCounts] ?? 0;
                  if (count === 0) {
                    return null;
                  }
                  return (
                    <div
                      key={material.value}
                      className="h-full transition-[width] duration-700"
                      style={{
                        width: `${(count / materialTotal) * 100}%`,
                        backgroundColor: material.color,
                      }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full border border-dashed border-line bg-paper" />
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {MATERIALS.filter((material) => material.value !== 'UNKNOWN').map((material) => {
                const count = materialCounts[material.value as keyof typeof materialCounts] ?? 0;
                const share = materialTotal > 0 ? count / materialTotal : 0;
                return (
                  <div key={material.value} className="rounded-md border border-line bg-paper/60 p-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{ backgroundColor: material.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                        {material.label}
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono text-[24px] font-medium leading-none tabular-nums text-graphite">
                      {formatNumber(count)}
                    </p>
                    <p className="mt-1.5 font-mono text-[10px] text-muted">
                      {formatPercent(share, 0)} of classified
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex items-center gap-2 text-[10px] text-muted">
                <Clock3 className="h-3 w-3" aria-hidden="true" />
                {lastSync ? `Synced ${relativeTime(lastSync)}` : 'Waiting for the first sync'}
              </div>
              <Link
                to="/detections"
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-forest transition hover:text-navy-700"
              >
                Open ledger
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="panel flex flex-col overflow-hidden" aria-label="Control status">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <p className="label-mono">Control status</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Operational health</h2>
            </div>
            <span
              className={cn(
                'flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.08em]',
                error
                  ? 'border-amber/25 bg-amber/[0.06] text-amber'
                  : 'border-success-500/25 bg-success-50 text-success-700',
              )}
            >
              <span
                className={cn('h-1.5 w-1.5 rounded-[1px]', error ? 'bg-amber' : 'bg-success-500')}
                aria-hidden="true"
              />
              {error ? 'Degraded' : 'Online'}
            </span>
          </div>

          <dl className="flex-1 divide-y divide-line px-5">
            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-[12px] text-muted">Operations API</dt>
              <dd
                className={cn(
                  'font-mono text-[11px] font-medium',
                  error ? 'text-danger' : 'text-success-700',
                )}
              >
                {error ? 'Degraded' : 'Live'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-[12px] text-muted">Review backlog</dt>
              <dd className={cn('font-mono text-[11px] font-medium', pending > 0 ? 'text-amber' : 'text-success-700')}>
                {pending > 0 ? `${formatNumber(pending)} pending` : 'Clear'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-[12px] text-muted">Validated records</dt>
              <dd className="font-mono text-[11px] font-medium text-graphite">{formatNumber(validated)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-[12px] text-muted">Last sync</dt>
              <dd className="font-mono text-[11px] font-medium text-graphite">
                {lastSync ? relativeTime(lastSync) : 'Not yet'}
              </dd>
            </div>
          </dl>

          <div className="border-t border-line p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="label-mono">Review load</p>
              <p className="font-mono text-[10px] text-muted">{formatPercent(pendingShare, 0)}</p>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
              <div
                className="h-full bg-amber transition-[width] duration-700"
                style={{ width: `${Math.min(100, pendingShare * 100)}%` }}
              />
            </div>
            <Link
              to="/review"
              className="mt-4 flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-forest transition hover:text-navy-700"
            >
              Open review center
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
        <section className="panel overflow-hidden" aria-label="Latest detections">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <p className="label-mono">Latest activity</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Fresh from the stream</h2>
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
            <div className="divide-y divide-line">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 px-5 py-3.5">
                  <Skeleton className="h-9 w-9 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-md" />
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
            <div className="divide-y divide-line">
              {recent.map((detection) => (
                <Link
                  key={detection.id}
                  to={`/detections?detection=${detection.id}`}
                  className="group flex items-center gap-3 px-5 py-3 transition hover:bg-paper"
                >
                  <DetectionThumb
                    src={detection.imageCropUrl}
                    alt={`Crop for ${detection.trackingId}`}
                    className="h-9 w-9 shrink-0 rounded-md border border-line"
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
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-forest"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel flex flex-col overflow-hidden" aria-label="Review queue preview">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <p className="label-mono">Review queue</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Needs a human</h2>
            </div>
            <span className="flex h-6 min-w-6 items-center justify-center rounded-sm bg-amber/10 px-1.5 font-mono text-[10px] font-semibold text-amber">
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
            <div className="divide-y divide-line">
              {pendingQueue.map((detection) => (
                <Link
                  key={detection.id}
                  to={`/review?id=${detection.id}`}
                  className="group flex items-center gap-3 px-5 py-3 transition hover:bg-paper"
                >
                  <MaterialGlyph value={detection.classPredicted} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[11px] font-medium text-graphite">
                      {detection.trackingId}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {relativeTime(detection.timestamp)} / {formatPercent(detection.confidence, 0)}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-forest"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          )}

          <div className="mt-auto border-t border-line bg-paper/60 px-5 py-3">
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
        Data reflects the operations API at {lastSync ? formatDateTime(lastSync) : 'an unknown time'}. Records are held
        in memory by the backend and reset when it restarts.
      </p>
    </div>
  );
}
