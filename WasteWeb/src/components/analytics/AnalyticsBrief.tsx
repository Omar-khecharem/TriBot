import {
  Clock3,
  Gauge,
  Layers3,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { formatDuration, formatNumber, formatPercent } from '../../utils/format';
import type {
  ConfidenceStatistics,
  MaterialMixItem,
  ReviewInsights,
  TimelinePoint,
  TimelineBucket,
} from '../../utils/analytics';

interface AnalyticsBriefProps {
  rangeLabel: string;
  total: number;
  dominant: MaterialMixItem | null;
  peak: TimelinePoint | null;
  bucket: TimelineBucket;
  confidence: ConfidenceStatistics;
  review: ReviewInsights;
  reviewThreshold: number;
}

const bucketNames = {
  hour: 'hour',
  day: 'day',
  week: 'week',
} as const;

export function AnalyticsBrief({
  rangeLabel,
  total,
  dominant,
  peak,
  bucket,
  confidence,
  review,
  reviewThreshold,
}: AnalyticsBriefProps) {
  const briefs = [
    {
      index: '01',
      label: 'Dominant stream',
      icon: Layers3,
      value: dominant ? dominant.label : '-',
      detail: dominant
        ? `${formatPercent(dominant.share, 0)} of ${formatNumber(total)} detections in range.`
        : 'No classified material in this range.',
    },
    {
      index: '02',
      label: 'Peak activity',
      icon: TrendingUp,
      value: peak ? peak.label : '-',
      detail: peak
        ? `${formatNumber(peak.total)} detections in the busiest ${bucketNames[bucket]}.`
        : 'No activity in this range.',
    },
    {
      index: '03',
      label: 'Confidence risk',
      icon: Gauge,
      value: formatNumber(confidence.underThreshold),
      detail:
        confidence.sampleSize > 0
          ? `${formatPercent(confidence.underThresholdShare, 0)} scored below ${formatPercent(
              reviewThreshold,
              0,
            )}; median ${confidence.median === null ? '-' : formatPercent(confidence.median, 0)}.`
          : 'No confidence scores in this range.',
    },
    {
      index: '04',
      label: 'Review queue',
      icon: ShieldCheck,
      value: formatNumber(review.pending),
      detail:
        review.pending > 0
          ? review.pendingOldestAgeMs === null
            ? 'Pending detections need an operator decision.'
            : `Oldest pending item has waited ${formatDuration(review.pendingOldestAgeMs)}.`
          : 'Queue is clear for the selected range.',
    },
  ];

  return (
    <section
      className="overflow-hidden rounded-lg border border-forest/10 bg-forest text-white shadow-panel"
      aria-label="Analytics brief"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-sm bg-lime" aria-hidden="true" />
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
            Analyst brief · {rangeLabel}
          </p>
        </div>
        <p className="flex items-center gap-1.5 font-mono text-[9px] text-white/50">
          <Clock3 className="h-3 w-3" aria-hidden="true" />
          {formatNumber(total)} detections analysed
        </p>
      </div>
      <div className="grid gap-px bg-white/10 sm:grid-cols-2 xl:grid-cols-4">
        {briefs.map((brief) => {
          const Icon = brief.icon;
          return (
            <div key={brief.index} className="bg-forest p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50">
                  {brief.index} · {brief.label}
                </p>
                <Icon className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-[24px] font-semibold leading-none tracking-[-0.03em] text-white">
                {brief.value}
              </p>
              <p className="mt-2 text-[10px] leading-relaxed text-white/55">{brief.detail}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
