import { Gauge, Info, ShieldQuestion } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../ui/EmptyState';
import type { WasteClass } from '../../types/detection';
import { MATERIALS } from '../../utils/constants';
import { formatNumber, formatPercent } from '../../utils/format';
import type {
  ConfidenceStatistics,
  MaterialConfidenceItem,
  ReviewDemandItem,
} from '../../utils/analytics';
import { cn } from '../../utils/cn';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #DCE2E8',
  borderRadius: 6,
  boxShadow: '0 12px 32px -24px rgba(8,23,36,0.35)',
  fontSize: 11,
  color: '#111C27',
};

interface ConfidencePanelProps {
  statistics: ConfidenceStatistics;
  overall: ConfidenceStatistics;
  materialStatistics: MaterialConfidenceItem[];
  reviewDemand: ReviewDemandItem[];
  reviewThreshold: number;
  scope: WasteClass | 'ALL';
  onScopeChange: (scope: WasteClass | 'ALL') => void;
}

function StatCell({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="min-w-0 px-4 py-1 first:pl-0 last:pr-0">
      <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">{label}</p>
      <p className="mt-1.5 font-mono text-[22px] font-medium leading-none tabular-nums text-graphite">
        {value}
      </p>
      <p className="mt-1.5 text-[9px] leading-relaxed text-muted">{detail}</p>
    </div>
  );
}

export function ConfidencePanel({
  statistics,
  overall,
  materialStatistics,
  reviewDemand,
  reviewThreshold,
  scope,
  onScopeChange,
}: ConfidencePanelProps) {
  const visibleReviewDemand = reviewDemand.filter((item) => item.pending > 0);
  const maxPending = Math.max(...visibleReviewDemand.map((item) => item.pending), 1);
  const scopeLabel =
    scope === 'ALL'
      ? 'all materials'
      : MATERIALS.find((material) => material.value === scope)?.label ?? scope;

  return (
    <section className="panel p-5" aria-label="Model confidence analysis">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Model confidence</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">
            Certainty, not accuracy
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Scores are the model&apos;s own confidence. They do not measure real-world classification
            accuracy.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-amber/25 bg-amber/[0.06] px-2 py-1 font-mono text-[9px] text-amber">
            Review &lt; {formatPercent(reviewThreshold, 0)}
          </span>
          <label htmlFor="confidence-scope" className="sr-only">
            Confidence material scope
          </label>
          <select
            id="confidence-scope"
            value={scope}
            onChange={(event) => onScopeChange(event.target.value as WasteClass | 'ALL')}
            className="field-select h-8 w-auto min-w-[126px] py-0 text-[11px]"
          >
            <option value="ALL">All materials</option>
            {MATERIALS.map((material) => (
              <option key={material.value} value={material.value}>
                {material.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {statistics.sampleSize === 0 ? (
        <EmptyState
          compact
          icon={<Gauge className="h-5 w-5" aria-hidden="true" />}
          title="No confidence data"
          description={`No detections match ${scopeLabel} in this period. Widen the range or choose another material.`}
        />
      ) : (
        <>
          <div className="mt-5 flex divide-x divide-line rounded-md border border-line bg-paper/45">
            <StatCell
              label="Average"
              value={statistics.average === null ? '-' : formatPercent(statistics.average, 0)}
              detail={`${formatNumber(statistics.sampleSize)} scored detections`}
            />
            <StatCell
              label="Median"
              value={statistics.median === null ? '-' : formatPercent(statistics.median, 0)}
              detail="Middle score, less sensitive to outliers"
            />
            <StatCell
              label="Below review line"
              value={formatNumber(statistics.underThreshold)}
              detail={`${formatPercent(statistics.underThresholdShare, 0)} of ${scopeLabel}`}
            />
            <StatCell
              label="Lowest score"
              value={statistics.minimum === null ? '-' : formatPercent(statistics.minimum, 0)}
              detail={`Highest: ${
                statistics.maximum === null ? '-' : formatPercent(statistics.maximum, 0)
              }`}
            />
          </div>

          {statistics.sampleSize < 5 && (
            <p className="mt-3 flex items-start gap-1.5 rounded-md border border-amber/20 bg-amber/[0.04] px-3 py-2 text-[10px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" aria-hidden="true" />
              The sample contains fewer than five detections. Distribution shape and confidence
              averages may be unstable; interpret them as directional only.
            </p>
          )}

          <div className="mt-5 grid gap-6 xl:grid-cols-2">
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Score distribution · {scopeLabel}
              </p>
              <div className="mt-3 h-[236px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statistics.bins}
                    margin={{ top: 8, right: 8, left: -28, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#667585', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                      dy={8}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#667585', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                      cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                    />
                    <Bar dataKey="count" name="Detections" radius={[2, 2, 0, 0]} maxBarSize={42}>
                      {statistics.bins.map((bin) => (
                        <Cell
                          key={bin.label}
                          fill={bin.min < reviewThreshold ? '#B7791F' : '#2F8A63'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[9px] leading-relaxed text-muted">
                Amber bins begin below the {formatPercent(reviewThreshold, 0)} review threshold.
                A high-confidence prediction can still be wrong.
              </p>
            </div>

            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Confidence by material
              </p>
              <div className="mt-3 space-y-3.5">
                {materialStatistics.map((material) => (
                  <div key={material.value}>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: material.color }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-[11px] font-medium text-graphite">
                        {material.label}
                      </span>
                      <span className="font-mono text-[9px] text-muted">
                        {formatNumber(material.count)} samples
                      </span>
                      <span className="w-10 text-right font-mono text-[11px] tabular-nums text-graphite">
                        {material.average === null ? '-' : formatPercent(material.average, 0)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                      <div
                        className="h-full transition-[width] duration-700"
                        style={{
                          width: `${(material.average ?? 0) * 100}%`,
                          backgroundColor: material.color,
                        }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[9px] text-muted">
                      <span>
                        {material.count === 0
                          ? 'No samples in range'
                          : `${formatNumber(material.underThreshold)} below threshold`}
                      </span>
                      <span>{formatNumber(material.pending)} pending review</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-md border border-line bg-paper/45 p-4">
            <div className="flex items-start gap-2">
              <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-steel" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Categories generating review demand
                </p>
                {overall.reviewRequested === 0 ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    No detections are pending review in this period. Review demand appears when
                    confidence falls below {formatPercent(reviewThreshold, 0)} or the model emits
                    UNKNOWN.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    {visibleReviewDemand.map((item) => (
                      <div key={item.value} className="rounded-md border border-line/70 bg-surface px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[10px] font-medium text-graphite">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                            {item.label}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-graphite">
                            {formatNumber(item.pending)}
                          </span>
                        </div>
                        <div className="mt-2 h-1 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                          <div
                            className={cn('h-full bg-amber')}
                            style={{ width: `${(item.pending / maxPending) * 100}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[9px] text-muted">
                          {formatPercent(item.pendingRate, 0)} of {item.label.toLowerCase()} signals
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-[9px] leading-relaxed text-muted">
                  Pending counts are current review status, not a judgment of model correctness.
                  UNKNOWN predictions can be routed to review even with high confidence.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
