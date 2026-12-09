import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Layers3,
  Minus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../ui/EmptyState';
import type { WasteClass } from '../../types/detection';
import {
  MATERIALS,
  type MaterialMeta,
} from '../../utils/constants';
import { formatNumber, formatPercent } from '../../utils/format';
import type {
  MaterialComparisonItem,
  MaterialMixItem,
  TimelineResult,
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

const bucketLabels = {
  hour: 'Hourly material trend',
  day: 'Daily material trend',
  week: 'Weekly material trend',
} as const;

interface MaterialTrendsPanelProps {
  mix: MaterialMixItem[];
  dominant: MaterialMixItem | null;
  timeline: TimelineResult;
  comparison: MaterialComparisonItem[] | null;
  comparisonLabel: string | null;
  rangeLabel: string;
}

function formatDeltaRatio(item: MaterialComparisonItem): string {
  if (item.deltaRatio === null) {
    return item.current > 0 ? 'new' : 'flat';
  }
  const sign = item.deltaRatio > 0 ? '+' : '';
  return `${sign}${(item.deltaRatio * 100).toFixed(0)}%`;
}

function ComparisonDelta({ item }: { item: MaterialComparisonItem }) {
  const Icon = item.delta > 0 ? ArrowUpRight : item.delta < 0 ? ArrowDownRight : Minus;
  const tone =
    item.delta > 0
      ? 'text-success-600'
      : item.delta < 0
        ? 'text-danger'
        : 'text-muted';

  return (
    <span className={cn('inline-flex items-center gap-1 font-mono text-[10px]', tone)}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {item.delta > 0 ? '+' : ''}
      {formatNumber(item.delta)}
      <span className="text-muted/80">({formatDeltaRatio(item)})</span>
    </span>
  );
}

export function MaterialTrendsPanel({
  mix,
  dominant,
  timeline,
  comparison,
  comparisonLabel,
  rangeLabel,
}: MaterialTrendsPanelProps) {
  const [hiddenMaterials, setHiddenMaterials] = useState<WasteClass[]>([]);
  const total = mix.reduce((sum, item) => sum + item.count, 0);
  const visibleMaterials = MATERIALS.filter(
    (material) => !hiddenMaterials.includes(material.value),
  );

  const toggleMaterial = (material: MaterialMeta) => {
    setHiddenMaterials((current) => {
      if (current.includes(material.value)) {
        return current.filter((value) => value !== material.value);
      }
      if (current.length >= MATERIALS.length - 1) {
        return current;
      }
      return [...current, material.value];
    });
  };

  return (
    <section className="panel p-5" aria-label="Material trends">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Material trends</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">
            What the stream is made of
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            {rangeLabel} · {formatNumber(total)} detections · UNKNOWN included.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dominant && (
            <span
              className="inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono text-[9px]"
              style={{
                borderColor: `${dominant.color}35`,
                backgroundColor: dominant.softColor,
                color: dominant.color,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: dominant.color }}
                aria-hidden="true"
              />
              {dominant.label} leads · {formatPercent(dominant.share, 0)}
            </span>
          )}
          <span className="rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
            {timeline.bucket === 'hour' ? 'Hourly' : timeline.bucket === 'week' ? 'Weekly' : 'Daily'} buckets
          </span>
        </div>
      </div>

      {total === 0 ? (
        <EmptyState
          compact
          icon={<Layers3 className="h-5 w-5" aria-hidden="true" />}
          title="No material signal"
          description="No detections fall inside the selected period. Choose a wider range to analyse material trends."
        />
      ) : (
        <>
          <div className="mt-5 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  {bucketLabels[timeline.bucket]}
                </p>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle material series">
                  {MATERIALS.map((material) => {
                    const isHidden = hiddenMaterials.includes(material.value);
                    return (
                      <button
                        key={material.value}
                        type="button"
                        onClick={() => toggleMaterial(material)}
                        aria-pressed={!isHidden}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono text-[9px] transition',
                          isHidden
                            ? 'border-line bg-paper text-muted/60 line-through'
                            : 'border-line bg-surface text-graphite hover:border-forest/30',
                        )}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: isHidden ? '#C4CDD6' : material.color }}
                          aria-hidden="true"
                        />
                        {material.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 h-[248px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={timeline.points}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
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
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.fullLabel?.toString() ?? ''
                      }
                      formatter={(value, name) => [formatNumber(Number(value)), name]}
                      cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                    />
                    {visibleMaterials.map((material, index) => (
                      <Bar
                        key={material.value}
                        dataKey={material.value}
                        name={material.label}
                        stackId="materials"
                        fill={material.color}
                        maxBarSize={26}
                        radius={
                          index === visibleMaterials.length - 1
                            ? [2, 2, 0, 0]
                            : [0, 0, 0, 0]
                        }
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-3.5">
              {mix.map((material) => (
                <div
                  key={material.value}
                  className={cn(
                    'rounded-md border p-3 transition',
                    dominant?.value === material.value
                      ? 'border-forest/20 bg-paper'
                      : 'border-line/70 bg-surface',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-sm"
                      style={{ backgroundColor: material.color }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-[12px] font-medium text-graphite">
                      {material.label}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-graphite">
                      {formatNumber(material.count)}
                    </span>
                    <span className="w-10 text-right font-mono text-[10px] tabular-nums text-muted">
                      {formatPercent(material.share, 0)}
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                    <div
                      className="h-full transition-[width] duration-700"
                      style={{
                        width: `${material.share * 100}%`,
                        backgroundColor: material.color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[9px] leading-relaxed text-muted">
                    {material.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Evolution by period
              </p>
              <p className="text-[10px] text-muted">
                {comparisonLabel
                  ? `Current period vs ${comparisonLabel}`
                  : 'All-time view · no prior comparison window'}
              </p>
            </div>
            {comparison ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {comparison.map((item) => (
                  <div
                    key={item.value}
                    className="rounded-md border border-line/70 bg-paper/50 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-medium text-graphite">{item.label}</span>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <span className="font-mono text-[16px] font-medium leading-none tabular-nums text-graphite">
                        {formatNumber(item.current)}
                      </span>
                      <ComparisonDelta item={item} />
                    </div>
                    <p className="mt-1.5 text-[9px] text-muted">
                      Previous: {formatNumber(item.previous)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Select Last 24 hours, Last 7 days or Last 30 days to compare material volume with
                the immediately preceding window.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
