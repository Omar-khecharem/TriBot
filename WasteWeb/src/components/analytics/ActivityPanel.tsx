import {
  Activity,
  Clock3,
  Flame,
  TrendingUp,
} from 'lucide-react';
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
import type {
  HourRhythmPoint,
  TimelinePoint,
  TimelineResult,
} from '../../utils/analytics';
import { formatNumber, formatPercent } from '../../utils/format';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #DCE2E8',
  borderRadius: 6,
  boxShadow: '0 12px 32px -24px rgba(8,23,36,0.35)',
  fontSize: 11,
  color: '#111C27',
};

const bucketDescriptions = {
  hour: 'Each point is one real clock hour in the selected 24-hour window.',
  day: 'Each point is one real calendar day. Zero-volume days remain visible.',
  week: 'The all-time span exceeds 60 days, so buckets are grouped by week.',
} as const;

interface ActivityPanelProps {
  timeline: TimelineResult;
  hourly: HourRhythmPoint[];
  rangeLabel: string;
}

function findPeak(points: TimelinePoint[]): TimelinePoint | null {
  const total = points.reduce((sum, point) => sum + point.total, 0);
  if (total === 0) {
    return null;
  }
  return points.reduce((peak, point) => (point.total > peak.total ? point : peak));
}

function findPeakHour(hourly: HourRhythmPoint[]): HourRhythmPoint | null {
  const total = hourly.reduce((sum, point) => sum + point.count, 0);
  if (total === 0) {
    return null;
  }
  return hourly.reduce((peak, point) => (point.count > peak.count ? point : peak));
}

export function ActivityPanel({ timeline, hourly, rangeLabel }: ActivityPanelProps) {
  const peak = findPeak(timeline.points);
  const peakHour = findPeakHour(hourly);
  const total = timeline.points.reduce((sum, point) => sum + point.total, 0);
  const highActivity = [...timeline.points]
    .filter((point) => point.total > 0)
    .sort((left, right) => right.total - left.total)
    .slice(0, 3);
  const peakShare = peak && total > 0 ? peak.total / total : 0;

  return (
    <section className="panel p-5" aria-label="Detection activity">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Detection activity</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">
            When the line is working
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            {rangeLabel} · timestamps are shown in the operator&apos;s local time.
          </p>
        </div>
        {peak && (
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber/25 bg-amber/[0.06] px-2 py-1 font-mono text-[9px] text-amber">
            <Flame className="h-3 w-3" aria-hidden="true" />
            Peak {peak.label} · {formatNumber(peak.total)}
          </span>
        )}
      </div>

      {total === 0 ? (
        <EmptyState
          compact
          icon={<Activity className="h-5 w-5" aria-hidden="true" />}
          title="No activity to chart"
          description="Detection timestamps will build the activity timeline as records arrive."
        />
      ) : (
        <>
          <div className="mt-5 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Intake timeline · {timeline.bucket === 'hour' ? 'hourly' : timeline.bucket === 'week' ? 'weekly' : 'daily'}
                </p>
                <span className="font-mono text-[9px] text-muted">
                  {formatNumber(total)} total
                </span>
              </div>
              <div className="mt-3 h-[226px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={timeline.points}
                    margin={{ top: 8, right: 8, left: -26, bottom: 0 }}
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
                      formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                      cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                    />
                    <Bar dataKey="total" name="Detections" radius={[2, 2, 0, 0]} maxBarSize={30}>
                      {timeline.points.map((point) => (
                        <Cell
                          key={point.key}
                          fill={point.key === peak?.key ? '#B7791F' : '#0E2A44'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[9px] leading-relaxed text-muted">
                {bucketDescriptions[timeline.bucket]} The highlighted bar is the peak bucket.
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Hourly rhythm · hour of day
                </p>
                {peakHour && (
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] text-muted">
                    <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    Peak {peakHour.label}:00
                  </span>
                )}
              </div>
              <div className="mt-3 h-[226px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={hourly}
                    margin={{ top: 8, right: 4, left: -30, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      interval={2}
                      tick={{ fill: '#667585', fontSize: 8, fontFamily: 'IBM Plex Mono' }}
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
                      formatter={(value) => [formatNumber(Number(value)), 'Detections']}
                      cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                    />
                    <Bar dataKey="count" name="Detections" radius={[2, 2, 0, 0]} maxBarSize={18}>
                      {hourly.map((point) => (
                        <Cell
                          key={point.hour}
                          fill={point.hour === peakHour?.hour ? '#2F8A63' : '#4C6175'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[9px] leading-relaxed text-muted">
                <Clock3 className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                All days in the selected range are combined by local hour. Use it to find shift
                patterns, not to compare individual days.
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                High-activity periods
              </p>
              <p className="text-[10px] text-muted">
                {formatPercent(peakShare, 0)} of range volume in the peak bucket
              </p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {highActivity.map((point, index) => (
                <div
                  key={point.key}
                  className="flex items-center gap-3 rounded-md border border-line/70 bg-paper/50 px-3 py-2.5"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-forest font-mono text-[9px] text-white">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-graphite">{point.fullLabel}</p>
                    <p className="mt-0.5 font-mono text-[9px] text-muted">
                      {formatNumber(point.total)} detections
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
