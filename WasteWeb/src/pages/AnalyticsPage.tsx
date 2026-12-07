import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useOperations } from '../context/OperationsContext';
import { useDetections } from '../hooks/useDetections';
import { usePageTitle } from '../hooks/usePageTitle';
import type { Detection, WasteClass } from '../types/detection';
import { DEFAULT_REVIEW_CONFIDENCE_THRESHOLD, MATERIALS } from '../utils/constants';
import { formatDateTime, formatNumber, formatPercent } from '../utils/format';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #DCE2E8',
  borderRadius: 6,
  boxShadow: '0 12px 32px -24px rgba(8,23,36,0.35)',
  fontSize: 11,
  color: '#111C27',
};

const RANGE_OPTIONS = [
  { value: 7, label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
] as const;

function buildVolumeData(detections: Detection[], rangeDays: number) {
  const days = Array.from({ length: rangeDays }).map((_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (rangeDays - 1 - index));
    return date;
  });

  const counts = new Map<string, number>(days.map((date) => [date.toDateString(), 0]));

  detections.forEach((detection) => {
    const date = new Date(detection.timestamp);
    if (Number.isNaN(date.getTime())) {
      return;
    }
    const key = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toDateString();
    if (counts.has(key)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  });

  return days.map((date) => ({
    label:
      rangeDays <= 7
        ? date.toLocaleDateString('en-GB', { weekday: 'short' })
        : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    fullLabel: date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
    count: counts.get(date.toDateString()) ?? 0,
  }));
}

function buildConfidenceBins(detections: Detection[]) {
  const bins = [
    { label: '0-20', min: 0, max: 0.2, count: 0 },
    { label: '20-40', min: 0.2, max: 0.4, count: 0 },
    { label: '40-60', min: 0.4, max: 0.6, count: 0 },
    { label: '60-80', min: 0.6, max: 0.8, count: 0 },
    { label: '80-100', min: 0.8, max: 1.00001, count: 0 },
  ];

  detections.forEach((detection) => {
    const bin =
      bins.find((candidate) => detection.confidence >= candidate.min && detection.confidence < candidate.max) ??
      bins[bins.length - 1];
    bin.count += 1;
  });

  return bins;
}

export function AnalyticsPage() {
  usePageTitle('Analytics');

  const [rangeDays, setRangeDays] = useState<number>(7);
  const [materialScope, setMaterialScope] = useState<WasteClass | ''>('');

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

  const reviewThreshold =
    statistics?.reviewConfidenceThreshold ?? DEFAULT_REVIEW_CONFIDENCE_THRESHOLD;
  const loading = statisticsLoading || detectionsLoading;
  const refreshing = statisticsRefreshing || detectionsRefreshing;
  const error = statisticsError ?? detectionsError;
  const lastSync =
    [statisticsUpdated, detectionsUpdated]
      .filter((value): value is Date => value !== null)
      .sort((left, right) => right.getTime() - left.getTime())[0] ?? null;

  const total = statistics?.totalDetections ?? detections.length;
  const pending = statistics?.pendingCount ?? 0;
  const validated = detections.filter((detection) => detection.reviewStatus === 'VALIDATED').length;
  const rejected = detections.filter((detection) => detection.reviewStatus === 'REJECTED').length;
  const unknown = detections.filter((detection) => detection.classPredicted === 'UNKNOWN').length;
  const reviewed = validated + rejected;
  const reviewCoverage = detections.length > 0 ? reviewed / detections.length : 0;
  const averageConfidence = detections.length
    ? detections.reduce((sum, detection) => sum + detection.confidence, 0) / detections.length
    : 0;
  const validationShare = reviewed > 0 ? validated / reviewed : 0;
  const unknownShare = detections.length > 0 ? unknown / detections.length : 0;

  const materialData = useMemo(
    () =>
      MATERIALS.filter((material) => material.value !== 'UNKNOWN').map((material) => ({
        name: material.label,
        value:
          material.value === 'PLASTIC'
            ? (statistics?.plasticCount ?? 0)
            : material.value === 'METAL'
              ? (statistics?.metalCount ?? 0)
              : (statistics?.glassCount ?? 0),
        color: material.color,
      })),
    [statistics],
  );
  const materialTotal = materialData.reduce((sum, material) => sum + material.value, 0);
  const volumeData = useMemo(() => buildVolumeData(detections, rangeDays), [detections, rangeDays]);
  const confidenceDetections = useMemo(
    () =>
      materialScope
        ? detections.filter((detection) => detection.classPredicted === materialScope)
        : detections,
    [detections, materialScope],
  );
  const confidenceBins = useMemo(
    () => buildConfidenceBins(confidenceDetections),
    [confidenceDetections],
  );

  const handleRefresh = async () => {
    await Promise.allSettled([refreshStatistics(), refreshDetections()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Material intelligence"
        title="Read the stream in patterns."
        description="Material distribution, detection volume and model confidence, drawn directly from the live operations record."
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

      <section
        className="panel grid gap-px overflow-hidden bg-line sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Key metrics"
      >
        {[
          {
            label: 'Total detections',
            value: formatNumber(total),
            detail: 'Recorded by the operations API',
            icon: BarChart3,
          },
          {
            label: 'Average confidence',
            value: detections.length ? formatPercent(averageConfidence, 0) : '-',
            detail: `${formatPercent(reviewThreshold, 0)} review threshold`,
            icon: Gauge,
          },
          {
            label: 'Review coverage',
            value: detections.length ? formatPercent(reviewCoverage, 0) : '-',
            detail: `${formatNumber(reviewed)} decisions recorded`,
            icon: ShieldCheck,
          },
          {
            label: 'Pending decisions',
            value: formatNumber(pending),
            detail: pending > 0 ? 'Waiting on an operator' : 'Queue is clear',
            icon: Activity,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="label-mono">{metric.label}</p>
                <Icon className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </div>
              <p className="mt-3 font-mono text-[28px] font-medium leading-none tabular-nums tracking-[-0.04em] text-graphite">
                {loading ? (
                  <span className="inline-block h-7 w-20 animate-pulse rounded-md bg-line/70" />
                ) : (
                  metric.value
                )}
              </p>
              <p className="mt-2 text-[10px] text-muted">{metric.detail}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-12">
        <section className="panel p-5 xl:col-span-5" aria-label="Material distribution">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label-mono">Material distribution</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Detected mix</h2>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              All time
            </span>
          </div>

          {loading ? (
            <div className="mt-8 flex items-center gap-6">
              <Skeleton className="h-44 w-44 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          ) : materialTotal === 0 ? (
            <EmptyState
              compact
              icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
              title="No classified material"
              description="Material mix appears once detections are classified by the feed."
            />
          ) : (
            <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-[188px] w-[188px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={materialData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {materialData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="font-mono text-[28px] font-medium leading-none tabular-nums text-graphite">
                    {formatNumber(materialTotal)}
                  </p>
                  <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.14em] text-muted">
                    Classified
                  </p>
                </div>
              </div>

              <div className="w-full flex-1 space-y-3">
                {materialData.map((material) => (
                  <div key={material.name} className="flex items-center gap-3">
                    <span
                      className="h-2 w-2 shrink-0 rounded-sm"
                      style={{ backgroundColor: material.color }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-[12px] font-medium text-graphite">{material.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-muted">
                      {formatNumber(material.value)}
                    </span>
                    <span className="w-10 text-right font-mono text-[10px] tabular-nums text-graphite">
                      {formatPercent(materialTotal > 0 ? material.value / materialTotal : 0, 0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="panel p-5 xl:col-span-7" aria-label="Detection volume">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-mono">Detection volume</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Intake over time</h2>
            </div>
            <div>
              <label htmlFor="volume-range" className="sr-only">
                Volume range
              </label>
              <select
                id="volume-range"
                value={rangeDays}
                onChange={(event) => setRangeDays(Number(event.target.value))}
                className="field-select h-8 w-auto min-w-[132px] py-0 text-[11px]"
              >
                {RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <Skeleton className="mt-6 h-[248px] w-full rounded-md" />
          ) : detections.length === 0 ? (
            <EmptyState
              compact
              icon={<Activity className="h-5 w-5" aria-hidden="true" />}
              title="No volume to chart"
              description="Detection intake will be plotted here as records arrive."
            />
          ) : (
            <div className="mt-4 h-[248px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    minTickGap={18}
                    tick={{ fill: '#667585', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#667585', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullLabel?.toString() ?? ''
                    }
                    formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Detections"
                    stroke="#0E2A44"
                    strokeWidth={1.75}
                    fill="#0E2A44"
                    fillOpacity={0.07}
                    activeDot={{ r: 3.5, fill: '#2F8A63', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="panel p-5 xl:col-span-7" aria-label="Confidence distribution">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-mono">Model confidence</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Distribution by score</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-sm border border-amber/25 bg-amber/[0.06] px-2 py-1 font-mono text-[9px] text-amber">
                Review &lt; {formatPercent(reviewThreshold, 0)}
              </span>
              <label htmlFor="confidence-material" className="sr-only">
                Confidence material scope
              </label>
              <select
                id="confidence-material"
                value={materialScope}
                onChange={(event) => setMaterialScope(event.target.value as WasteClass | '')}
                className="field-select h-8 w-auto min-w-[118px] py-0 text-[11px]"
              >
                <option value="">All materials</option>
                {MATERIALS.map((material) => (
                  <option key={material.value} value={material.value}>
                    {material.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <Skeleton className="mt-6 h-[220px] w-full rounded-md" />
          ) : confidenceDetections.length === 0 ? (
            <EmptyState
              compact
              icon={<Gauge className="h-5 w-5" aria-hidden="true" />}
              title="No confidence data"
              description="Score distribution will appear when matching detections are recorded."
            />
          ) : (
            <div className="mt-4 h-[236px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={confidenceBins} margin={{ top: 10, right: 8, left: -26, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#667585', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#667585', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                    formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                  />
                  <Bar dataKey="count" name="Detections" radius={[2, 2, 0, 0]} maxBarSize={40}>
                    {confidenceBins.map((bin) => (
                      <Cell
                        key={bin.label}
                        fill={bin.min < reviewThreshold ? '#B7791F' : '#2F8A63'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="panel flex flex-col p-5 xl:col-span-5" aria-label="Operational quality">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label-mono">Operational quality</p>
              <h2 className="mt-1 text-[15px] font-semibold text-forest">Decision ledger</h2>
            </div>
            <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[11px] text-muted">Review coverage</p>
                <p className="font-mono text-[12px] font-medium text-graphite">
                  {detections.length ? formatPercent(reviewCoverage, 0) : '-'}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                <div
                  className="h-full bg-forest transition-[width] duration-700"
                  style={{ width: `${reviewCoverage * 100}%` }}
                />
              </div>
            </div>

            <dl className="divide-y divide-line">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 text-[11px] text-muted">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success-600" aria-hidden="true" />
                  Validated decisions
                </dt>
                <dd className="font-mono text-[11px] text-graphite">
                  {formatNumber(validated)}
                  <span className="ml-1.5 text-[9px] text-muted">
                    {reviewed > 0 ? formatPercent(validationShare, 0) : '-'}
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Rejected decisions</dt>
                <dd className="font-mono text-[11px] text-graphite">{formatNumber(rejected)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Unknown signals</dt>
                <dd className="font-mono text-[11px] text-graphite">
                  {formatNumber(unknown)}
                  <span className="ml-1.5 text-[9px] text-muted">
                    {detections.length ? formatPercent(unknownShare, 0) : '-'}
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[11px] text-muted">Pending decisions</dt>
                <dd className="font-mono text-[11px] text-amber">{formatNumber(pending)}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-auto rounded-md border border-line bg-paper/60 p-3.5">
            <p className="text-[10px] leading-relaxed text-muted">
              Confidence below {formatPercent(reviewThreshold, 0)} or an UNKNOWN prediction automatically
              routes a detection into human review.
            </p>
          </div>
        </section>
      </div>

      <p className="px-1 text-[10px] text-muted/70">
        Charts use the current operations record{lastSync ? `, last synced ${formatDateTime(lastSync)}` : ''}.
        No sample or projected data is included.
      </p>
    </div>
  );
}
