import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  Download,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { AnalyticsBrief } from '../components/analytics/AnalyticsBrief';
import { MaterialTrendsPanel } from '../components/analytics/MaterialTrendsPanel';
import { ActivityPanel } from '../components/analytics/ActivityPanel';
import { ConfidencePanel } from '../components/analytics/ConfidencePanel';
import { ReviewInsightsPanel } from '../components/analytics/ReviewInsightsPanel';
import { SessionComparisonPanel } from '../components/analytics/SessionComparisonPanel';
import { useOperations } from '../context/OperationsContext';
import { useDetections } from '../hooks/useDetections';
import { usePageTitle } from '../hooks/usePageTitle';
import { useToast } from '../context/ToastContext';
import type { WasteClass } from '../types/detection';
import {
  ANALYTICS_RANGE_OPTIONS,
  buildConfidenceStatistics,
  buildHourlyRhythm,
  buildMaterialComparison,
  buildMaterialMix,
  buildMaterialTimeline,
  buildReviewInsights,
  buildSessionDetectionMap,
  buildSessions,
  filterDetectionsByPreviousWindow,
  filterDetectionsByWindow,
  findDominantMaterial,
  getTimeWindow,
  type AnalyticsRange,
} from '../utils/analytics';
import { DEFAULT_REVIEW_CONFIDENCE_THRESHOLD } from '../utils/constants';
import { downloadCsv } from '../utils/csv';
import { formatDateTime, formatNumber } from '../utils/format';
import { cn } from '../utils/cn';

const comparisonLabels: Record<Exclude<AnalyticsRange, 'all'>, string> = {
  '24h': 'the previous 24 hours',
  '7d': 'the previous 7 days',
  '30d': 'the previous 30 days',
};

export function AnalyticsPage() {
  usePageTitle('Analytics');

  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [confidenceScope, setConfidenceScope] = useState<WasteClass | 'ALL'>('ALL');
  const { pushToast } = useToast();

  const {
    statistics,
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

  const reviewThreshold =
    statistics?.reviewConfidenceThreshold ?? DEFAULT_REVIEW_CONFIDENCE_THRESHOLD;
  const now = useMemo(() => new Date(), [detections]);
  const timeWindow = useMemo(() => getTimeWindow(range, now), [range, now]);
  const filtered = useMemo(
    () => filterDetectionsByWindow(detections, timeWindow),
    [detections, timeWindow],
  );
  const previousFiltered = useMemo(
    () => filterDetectionsByPreviousWindow(detections, timeWindow),
    [detections, timeWindow],
  );

  const mix = useMemo(() => buildMaterialMix(filtered), [filtered]);
  const previousMix = useMemo(() => buildMaterialMix(previousFiltered), [previousFiltered]);
  const dominant = useMemo(() => findDominantMaterial(mix), [mix]);
  const comparison = useMemo(
    () => (timeWindow.start ? buildMaterialComparison(mix, previousMix) : null),
    [mix, previousMix, timeWindow.start],
  );
  const timeline = useMemo(() => buildMaterialTimeline(filtered, timeWindow), [filtered, timeWindow]);
  const hourly = useMemo(() => buildHourlyRhythm(filtered), [filtered]);
  const overallConfidence = useMemo(
    () => buildConfidenceStatistics(filtered, reviewThreshold),
    [filtered, reviewThreshold],
  );
  const scopedConfidence = useMemo(
    () =>
      confidenceScope === 'ALL'
        ? overallConfidence
        : buildConfidenceStatistics(
            filtered.filter((detection) => detection.classPredicted === confidenceScope),
            reviewThreshold,
          ),
    [confidenceScope, filtered, overallConfidence, reviewThreshold],
  );
  const review = useMemo(() => buildReviewInsights(filtered, now), [filtered, now]);
  const sessions = useMemo(
    () => buildSessions(filtered, reviewThreshold),
    [filtered, reviewThreshold],
  );

  const peak = useMemo(() => {
    const total = timeline.points.reduce((sum, point) => sum + point.total, 0);
    if (total === 0) {
      return null;
    }
    return timeline.points.reduce((best, point) =>
      point.total > best.total ? point : best,
    );
  }, [timeline.points]);

  const refreshing = detectionsRefreshing || statisticsRefreshing;
  const error = detectionsError ?? statisticsError;
  const lastSync =
    [detectionsUpdated, statisticsUpdated]
      .filter((value): value is Date => value !== null)
      .sort((left, right) => right.getTime() - left.getTime())[0] ?? null;

  const handleRefresh = async () => {
    await Promise.allSettled([refreshDetections(), refreshStatistics()]);
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      return;
    }

    const sessionMap = buildSessionDetectionMap(sessions);
    const headers = [
      'captured_at',
      'tracking_id',
      'predicted_class',
      'confidence',
      'review_status',
      'confirmed_class',
      'correction',
      'derived_session',
      'bbox',
      'image_crop_url',
    ];
    const rows = filtered.map((detection) => [
      detection.timestamp,
      detection.trackingId,
      detection.classPredicted,
      detection.confidence,
      detection.reviewStatus,
      detection.classConfirmed,
      detection.classConfirmed !== null && detection.classConfirmed !== detection.classPredicted
        ? `${detection.classPredicted}->${detection.classConfirmed}`
        : '',
      sessionMap.get(detection.id) ?? '',
      detection.bbox,
      detection.imageCropUrl,
    ]);

    downloadCsv(
      `tribot-analytics-${range}-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
    pushToast({
      title: 'Analytics CSV exported',
      message: `${formatNumber(filtered.length)} detections from the selected time range were exported.`,
      tone: 'success',
    });
  };

  const initialLoading = detectionsLoading && detections.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analysis workspace"
        title="Turn the record into operating insight."
        description="Study material movement, activity rhythm, model confidence and human decisions using the detections actually stored by the operations API."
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
              Refresh
            </Button>
            <Button
              variant="secondary"
              icon={<Download className="h-4 w-4" aria-hidden="true" />}
              onClick={handleExport}
              disabled={filtered.length === 0}
            >
              Export CSV
            </Button>
            <Link
              to="/detections"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-3.5 text-[13px] font-semibold text-graphite transition hover:border-forest/30 hover:text-forest"
            >
              Open ledger
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {error && <InlineError message={error} onRetry={() => void handleRefresh()} />}

      <section className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Analysis time range">
          {ANALYTICS_RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRange(option.value)}
              aria-pressed={range === option.value}
              className={cn(
                'rounded-md border px-3 py-1.5 font-mono text-[10px] transition',
                range === option.value
                  ? 'border-forest bg-forest text-white'
                  : 'border-line bg-surface text-muted hover:border-forest/25 hover:text-forest',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] text-muted">
          <span>
            {formatNumber(filtered.length)} in range · {formatNumber(detections.length)} recorded
          </span>
          <span className="hidden h-3 w-px bg-line sm:block" aria-hidden="true" />
          <span>{lastSync ? `Synced ${formatDateTime(lastSync)}` : 'Waiting for first sync'}</span>
        </div>
      </section>

      {initialLoading ? (
        <div className="space-y-5" aria-label="Loading analytics">
          <Skeleton className="h-[142px] w-full rounded-lg" />
          <Skeleton className="h-[430px] w-full rounded-lg" />
          <Skeleton className="h-[420px] w-full rounded-lg" />
          <Skeleton className="h-[360px] w-full rounded-lg" />
        </div>
      ) : detections.length === 0 ? (
        <section className="panel">
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
            title="No detections recorded yet"
            description="Analytics only uses real detections. Capture or save a detection first, then return here to analyse material mix, activity, confidence and review decisions."
            action={
              <Link
                to="/"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-4 text-[13px] font-semibold text-white transition hover:bg-navy-800"
              >
                Open Live Operations
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </section>
      ) : filtered.length === 0 ? (
        <section className="panel">
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
            title="No detections in this time range"
            description={`The record contains ${formatNumber(
              detections.length,
            )} detections, but none fall inside ${timeWindow.label.toLowerCase()}. Choose a wider range to continue the analysis.`}
            action={
              <Button variant="secondary" onClick={() => setRange('all')}>
                Show all time
              </Button>
            }
          />
        </section>
      ) : (
        <>
          <AnalyticsBrief
            rangeLabel={timeWindow.label}
            total={filtered.length}
            dominant={dominant}
            peak={peak}
            bucket={timeline.bucket}
            confidence={overallConfidence}
            review={review}
            reviewThreshold={reviewThreshold}
          />

          <MaterialTrendsPanel
            mix={mix}
            dominant={dominant}
            timeline={timeline}
            comparison={comparison}
            comparisonLabel={
              timeWindow.start ? comparisonLabels[range as Exclude<AnalyticsRange, 'all'>] : null
            }
            rangeLabel={timeWindow.label}
          />

          <ActivityPanel
            timeline={timeline}
            hourly={hourly}
            rangeLabel={timeWindow.label}
          />

          <ConfidencePanel
            statistics={scopedConfidence}
            overall={overallConfidence}
            materialStatistics={overallConfidence.byMaterial}
            reviewDemand={overallConfidence.reviewDemand}
            reviewThreshold={reviewThreshold}
            scope={confidenceScope}
            onScopeChange={setConfidenceScope}
          />

          <ReviewInsightsPanel insights={review} />

          <SessionComparisonPanel sessions={sessions} reviewThreshold={reviewThreshold} />

          <section className="panel p-4" aria-label="Data quality notes">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Data quality notes
            </p>
            <div className="mt-2 grid gap-2 text-[10px] leading-relaxed text-muted md:grid-cols-2">
              <p>
                Every figure is computed from {formatNumber(filtered.length)} real detections in the
                selected range. No sample, projected or randomised values are used.
              </p>
              <p>
                Confidence is the model&apos;s score, not measured accuracy. Review coverage includes
                automatic validation because decision source is not stored.
              </p>
              <p>
                Derived sessions use a 30-minute gap between consecutive timestamps. Persist a
                session identifier to separate true operating runs.
              </p>
              <p>
                Review processing time cannot be calculated yet: detections store capture time but
                not review time. Add a review timestamp before treating waiting age as handling time.
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
