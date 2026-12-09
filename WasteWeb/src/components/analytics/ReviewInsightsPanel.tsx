import {
  CheckCircle2,
  Clock3,
  GitCompareArrows,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';
import { MATERIAL_MAP } from '../../utils/constants';
import { formatDuration, formatNumber, formatPercent } from '../../utils/format';
import type { ReviewInsights } from '../../utils/analytics';

interface ReviewInsightsPanelProps {
  insights: ReviewInsights;
}

export function ReviewInsightsPanel({ insights }: ReviewInsightsPanelProps) {
  const total = Math.max(1, insights.total);
  const validatedShare = insights.validated / total;
  const rejectedShare = insights.rejected / total;
  const pendingShare = insights.pending / total;

  return (
    <section className="panel p-5" aria-label="Human review insights">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Human review insights</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">
            Decisions after the model
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Review status and confirmed-class corrections from the filtered record.
          </p>
        </div>
        <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
      </div>

      <div className="mt-5 grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex h-3 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
            <div
              className="h-full bg-success-600 transition-[width] duration-700"
              style={{ width: `${validatedShare * 100}%` }}
            />
            <div
              className="h-full bg-danger transition-[width] duration-700"
              style={{ width: `${rejectedShare * 100}%` }}
            />
            <div
              className="h-full bg-amber transition-[width] duration-700"
              style={{ width: `${pendingShare * 100}%` }}
            />
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <div className="rounded-md border border-line/70 bg-paper/50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[9px] text-muted">
                <CheckCircle2 className="h-3 w-3 text-success-600" aria-hidden="true" />
                Validated
              </p>
              <p className="mt-1.5 font-mono text-[18px] leading-none tabular-nums text-graphite">
                {formatNumber(insights.validated)}
              </p>
              <p className="mt-1 font-mono text-[9px] text-muted">
                {formatPercent(validatedShare, 0)} of range
              </p>
            </div>
            <div className="rounded-md border border-line/70 bg-paper/50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[9px] text-muted">
                <XCircle className="h-3 w-3 text-danger" aria-hidden="true" />
                Rejected
              </p>
              <p className="mt-1.5 font-mono text-[18px] leading-none tabular-nums text-graphite">
                {formatNumber(insights.rejected)}
              </p>
              <p className="mt-1 font-mono text-[9px] text-muted">
                {formatPercent(rejectedShare, 0)} of range
              </p>
            </div>
            <div className="rounded-md border border-line/70 bg-paper/50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[9px] text-muted">
                <Clock3 className="h-3 w-3 text-amber" aria-hidden="true" />
                Pending
              </p>
              <p className="mt-1.5 font-mono text-[18px] leading-none tabular-nums text-graphite">
                {formatNumber(insights.pending)}
              </p>
              <p className="mt-1 font-mono text-[9px] text-muted">
                {formatPercent(pendingShare, 0)} of range
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[11px] text-muted">Decision coverage</p>
              <p className="font-mono text-[12px] font-medium text-graphite">
                {formatPercent(insights.coverage, 0)}
              </p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
              <div
                className="h-full bg-forest transition-[width] duration-700"
                style={{ width: `${insights.coverage * 100}%` }}
              />
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-muted">
              Coverage counts every non-pending detection. It includes automatic validation
              because the record does not store whether a decision was automatic or human.
            </p>
          </div>

          <div className="mt-4 rounded-md border border-line bg-paper/50 p-3.5">
            <div className="flex items-start gap-2">
              <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-medium text-graphite">
                  Processing time is not measurable yet
                </p>
                <p className="mt-1 text-[9px] leading-relaxed text-muted">
                  Detections only store the capture timestamp. Add <code>reviewed_at</code> and{' '}
                  <code>reviewed_by</code> to calculate handling time. Waiting age below is derived
                  from capture time, not review duration.
                </p>
                {insights.pending > 0 && insights.pendingMedianAgeMs !== null ? (
                  <p className="mt-2 font-mono text-[9px] text-amber">
                    Pending age · median {formatDuration(insights.pendingMedianAgeMs)} · oldest{' '}
                    {insights.pendingOldestAgeMs === null
                      ? '-'
                      : formatDuration(insights.pendingOldestAgeMs)}
                  </p>
                ) : (
                  <p className="mt-2 font-mono text-[9px] text-muted">No pending detections.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Classification corrections
            </p>
            <span className="font-mono text-[9px] text-muted">
              {formatNumber(insights.correctionTotal)} total
            </span>
          </div>

          {insights.corrections.length === 0 ? (
            <EmptyState
              compact
              icon={<GitCompareArrows className="h-5 w-5" aria-hidden="true" />}
              title="No class corrections"
              description="A correction appears when a reviewer confirms a class different from the model prediction. None exist in this period."
            />
          ) : (
            <div className="mt-3 space-y-2">
              {insights.corrections.map((correction) => {
                const from = MATERIAL_MAP[correction.from];
                const to = MATERIAL_MAP[correction.to];
                return (
                  <div
                    key={correction.key}
                    className="flex items-center gap-3 rounded-md border border-line/70 bg-paper/50 px-3 py-2.5"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: from.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-medium text-graphite">{from.label}</span>
                    <GitCompareArrows className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: to.color }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-[11px] font-medium text-graphite">{to.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-graphite">
                      {formatNumber(correction.count)}
                    </span>
                  </div>
                );
              })}
              <p className="pt-1 text-[9px] leading-relaxed text-muted">
                {formatPercent(insights.correctionShare, 0)} of decided detections were corrected to
                a different class. Rejected detections do not carry a confirmed class.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
