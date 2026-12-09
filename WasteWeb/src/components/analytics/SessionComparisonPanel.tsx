import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  Database,
  Layers3,
} from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';
import { MATERIALS } from '../../utils/constants';
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPercent,
  formatTime,
} from '../../utils/format';
import type { DerivedSession } from '../../utils/analytics';
import { cn } from '../../utils/cn';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #DCE2E8',
  borderRadius: 6,
  boxShadow: '0 12px 32px -24px rgba(8,23,36,0.35)',
  fontSize: 11,
  color: '#111C27',
};

const sessionColors = ['#0E2A44', '#2F8A63', '#B7791F'];

function formatSessionPeriod(session: DerivedSession): string {
  const sameDay = session.start.toDateString() === session.end.toDateString();
  return sameDay
    ? `${formatDateTime(session.start)} · ${formatTime(session.end)}`
    : `${formatDateTime(session.start)} → ${formatDateTime(session.end)}`;
}

interface SessionComparisonPanelProps {
  sessions: DerivedSession[];
  reviewThreshold: number;
}

export function SessionComparisonPanel({
  sessions,
  reviewThreshold,
}: SessionComparisonPanelProps) {
  const ordered = useMemo(() => [...sessions].reverse(), [sessions]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    setSelectedKeys((current) => {
      const valid = current.filter((key) => sessions.some((session) => session.key === key));
      if (valid.length > 0) {
        return valid.slice(0, 3);
      }
      return ordered.slice(0, 2).map((session) => session.key);
    });
  }, [ordered, sessions]);

  const selectedSessions = selectedKeys
    .map((key) => ordered.find((session) => session.key === key) ?? null)
    .filter((session): session is DerivedSession => session !== null);

  const toggleSession = (key: string) => {
    setSelectedKeys((current) => {
      if (current.includes(key)) {
        return current.filter((value) => value !== key);
      }
      if (current.length >= 3) {
        return current;
      }
      return [...current, key];
    });
  };

  const chartData = MATERIALS.map((material) => {
    const row: Record<string, string | number> = { material: material.shortLabel };
    selectedSessions.forEach((session, index) => {
      row[`series${index}`] = session.counts[material.value];
    });
    return row;
  });

  return (
    <section className="panel p-5" aria-label="Session comparison">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Session comparison</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">
            Compare operating runs
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Sessions are derived from real detection timestamps using a 30-minute activity gap. No
            session identifier is persisted yet.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] text-muted">
          <Layers3 className="h-3 w-3" aria-hidden="true" />
          {formatNumber(sessions.length)} derived
        </span>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          compact
          icon={<Layers3 className="h-5 w-5" aria-hidden="true" />}
          title="No sessions in range"
          description="A session needs at least one timestamped detection. Widen the range or record new detections."
        />
      ) : (
        <>
          <div className="mt-5 grid gap-5 xl:grid-cols-[0.95fr_1.4fr]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Select up to 3 sessions
                </p>
                <span className="font-mono text-[9px] text-muted">
                  {selectedSessions.length}/3
                </span>
              </div>
              <div className="mt-2 max-h-[286px] space-y-1.5 overflow-y-auto pr-1">
                {ordered.map((session) => {
                  const selected = selectedKeys.includes(session.key);
                  const disabled = !selected && selectedKeys.length >= 3;
                  return (
                    <label
                      key={session.key}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition',
                        selected
                          ? 'border-forest/25 bg-paper'
                          : 'border-line/70 bg-surface hover:border-forest/20',
                        disabled && 'cursor-not-allowed opacity-45',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() => toggleSession(session.key)}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border',
                          selected
                            ? 'border-forest bg-forest text-white'
                            : 'border-line bg-surface text-transparent',
                        )}
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-medium text-graphite">
                            Session {session.index}
                          </p>
                          <p className="font-mono text-[9px] text-muted">
                            {formatNumber(session.total)} objects
                          </p>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[9px] text-muted">
                          {formatSessionPeriod(session)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-[9px] text-graphite">
                          {session.averageConfidence === null
                            ? '-'
                            : formatPercent(session.averageConfidence, 0)}
                        </p>
                        <p className="font-mono text-[8px] text-muted">
                          {formatDuration(session.durationMs)}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[9px] leading-relaxed text-muted">
                <Database className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                For true session comparison, persist <code>session_id</code>,{' '}
                <code>started_at</code> and <code>ended_at</code> at capture time.
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Material mix of selected sessions
                </p>
                <span className="text-[9px] text-muted">
                  Uncertain = below {formatPercent(reviewThreshold, 0)} or UNKNOWN
                </span>
              </div>

              {selectedSessions.length === 0 ? (
                <p className="mt-8 rounded-md border border-dashed border-line px-4 py-6 text-center text-[11px] text-muted">
                  Select at least one session to draw the comparison.
                </p>
              ) : (
                <>
                  <div className="mt-3 h-[224px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        margin={{ top: 8, right: 8, left: -28, bottom: 0 }}
                      >
                        <CartesianGrid stroke="#E2E8EE" strokeDasharray="2 4" vertical={false} />
                        <XAxis
                          dataKey="material"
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
                          formatter={(value, name) => [formatNumber(Number(value)), name]}
                          cursor={{ fill: 'rgba(14,42,68,0.035)' }}
                        />
                        {selectedSessions.map((session, index) => (
                          <Bar
                            key={session.key}
                            dataKey={`series${index}`}
                            name={`S${session.index}`}
                            fill={sessionColors[index]}
                            radius={[2, 2, 0, 0]}
                            maxBarSize={26}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {selectedSessions.map((session, index) => (
                      <span
                        key={session.key}
                        className="inline-flex items-center gap-1.5 font-mono text-[9px] text-muted"
                      >
                        <span
                          className="h-2 w-2 rounded-sm"
                          style={{ backgroundColor: sessionColors[index] }}
                          aria-hidden="true"
                        />
                        S{session.index}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[620px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-line font-mono text-[8px] uppercase tracking-[0.1em] text-muted">
                          <th className="py-2 pr-3 font-medium">Session</th>
                          <th className="py-2 pr-3 font-medium">Objects</th>
                          <th className="py-2 pr-3 font-medium">Plastic</th>
                          <th className="py-2 pr-3 font-medium">Metal</th>
                          <th className="py-2 pr-3 font-medium">Glass</th>
                          <th className="py-2 pr-3 font-medium">Unknown</th>
                          <th className="py-2 pr-3 font-medium">Avg conf.</th>
                          <th className="py-2 pr-3 font-medium">Uncertain</th>
                          <th className="py-2 pr-3 font-medium">Duration</th>
                          <th className="py-2 font-medium">Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedSessions.map((session, index) => (
                          <tr key={session.key} className="border-b border-line/60 last:border-0">
                            <td className="py-2.5 pr-3">
                              <span className="flex items-center gap-1.5 font-mono text-[10px] text-graphite">
                                <span
                                  className="h-2 w-2 rounded-sm"
                                  style={{ backgroundColor: sessionColors[index] }}
                                  aria-hidden="true"
                                />
                                S{session.index}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.total)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.counts.PLASTIC)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.counts.METAL)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.counts.GLASS)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.counts.UNKNOWN)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {session.averageConfidence === null
                                ? '-'
                                : formatPercent(session.averageConfidence, 0)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-amber">
                              {formatNumber(session.uncertainCount)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[10px] tabular-nums text-graphite">
                              {formatDuration(session.durationMs)}
                            </td>
                            <td className="py-2.5 font-mono text-[10px] tabular-nums text-graphite">
                              {formatNumber(session.pendingCount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>

          {sessions.length === 1 && (
            <p className="mt-4 rounded-md border border-amber/20 bg-amber/[0.04] px-3 py-2 text-[10px] leading-relaxed text-muted">
              Only one continuous activity block exists in this range. At least two derived sessions
              are required for a true comparison; widen the range or persist explicit session
              boundaries at capture.
            </p>
          )}
        </>
      )}
    </section>
  );
}
