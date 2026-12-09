import { Activity, CheckCircle2, Clock3, ShieldAlert } from 'lucide-react';
import type { CameraStatus, LiveDetectionSession } from '../../types/vision';
import { MATERIALS } from '../../utils/constants';
import { formatDuration, formatNumber, formatPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

interface StatusRowProps {
  label: string;
  value: string;
  tone: 'live' | 'warning' | 'idle';
}

function StatusRow({ label, value, tone }: StatusRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em]">
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-[1px]',
            tone === 'live' ? 'bg-success-500' : tone === 'warning' ? 'bg-amber' : 'bg-muted/40',
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            tone === 'live' ? 'text-success-700' : tone === 'warning' ? 'text-amber' : 'text-muted',
          )}
        >
          {value}
        </span>
      </dd>
    </div>
  );
}

interface SessionMetricProps {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  tone?: 'default' | 'warning' | 'success';
}

function SessionMetric({ label, value, detail, icon: Icon, tone = 'default' }: SessionMetricProps) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-muted">
          {label}
        </p>
        <Icon
          className={cn(
            'h-3.5 w-3.5',
            tone === 'warning' ? 'text-amber' : tone === 'success' ? 'text-success-600' : 'text-muted/50',
          )}
          aria-hidden="true"
        />
      </div>
      <p
        className={cn(
          'mt-2 font-mono text-[22px] font-medium leading-none tabular-nums',
          tone === 'warning' ? 'text-amber' : 'text-graphite',
        )}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[10px] leading-snug text-muted">{detail}</p>
    </div>
  );
}

interface SessionTelemetryProps {
  session: LiveDetectionSession;
  durationMs: number;
  cameraStatus: CameraStatus;
  isRunning: boolean;
  isProcessing: boolean;
  inferenceError: string | null;
  apiError: string | null;
  apiLoading: boolean;
  intervalMs: number;
}

export function SessionTelemetry({
  session,
  durationMs,
  cameraStatus,
  isRunning,
  isProcessing,
  inferenceError,
  apiError,
  apiLoading,
  intervalMs,
}: SessionTelemetryProps) {
  const materialTotal = MATERIALS.reduce(
    (sum, material) => sum + (session.materialCounts[material.value] ?? 0),
    0,
  );

  const cameraTone = cameraStatus === 'active' ? 'live' : cameraStatus === 'requesting' ? 'warning' : cameraStatus === 'error' ? 'warning' : 'idle';
  const cameraLabel =
    cameraStatus === 'active'
      ? 'Live'
      : cameraStatus === 'requesting'
        ? 'Opening'
        : cameraStatus === 'error'
          ? 'Fault'
          : 'Offline';
  const pythonTone = inferenceError ? 'warning' : isRunning ? 'live' : 'idle';
  const pythonLabel = inferenceError
    ? 'Fault'
    : isProcessing
      ? 'Analyzing'
      : isRunning
        ? 'Streaming'
        : cameraStatus === 'active'
          ? 'Paused'
          : 'Standby';
  const apiTone = apiError ? 'warning' : apiLoading ? 'idle' : 'live';
  const apiLabel = apiError ? 'Degraded' : apiLoading ? 'Checking' : 'Live';

  return (
    <section className="panel flex flex-col overflow-hidden" aria-label="Session telemetry">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="label-mono">Session telemetry</p>
          <h2 className="mt-1 text-[15px] font-semibold text-forest">Current session</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-[1px]',
              isRunning ? 'bg-success-500 animate-pulse-soft' : 'bg-muted/40',
            )}
            aria-hidden="true"
          />
          {isRunning ? 'Recording' : 'Standby'}
        </span>
      </div>

      <div className="border-b border-line px-5 py-5">
        <div className="flex items-start justify-between gap-3">
          <p className="label-mono">Session duration</p>
          <Clock3 className="h-3.5 w-3.5 text-muted/50" aria-hidden="true" />
        </div>
        <p className="mt-2 font-mono text-[36px] font-medium leading-none tracking-[-0.04em] tabular-nums text-graphite">
          {formatDuration(durationMs)}
        </p>
        <p className="mt-2 text-[10px] text-muted">
          {session.endedAt ? 'Session closed' : session.startedAt ? 'Camera session in progress' : 'Awaiting camera start'}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-px bg-line">
        <SessionMetric
          label="Objects detected"
          value={formatNumber(session.uniqueTracks)}
          detail="Unique tracks this session"
          icon={Activity}
        />
        <SessionMetric
          label="Registered"
          value={formatNumber(session.savedDetections)}
          detail="Saved to the registry"
          icon={CheckCircle2}
          tone={session.savedDetections > 0 ? 'success' : 'default'}
        />
        <SessionMetric
          label="Uncertain"
          value={formatNumber(session.uncertainTracks)}
          detail="Below threshold or unknown"
          icon={ShieldAlert}
          tone={session.uncertainTracks > 0 ? 'warning' : 'default'}
        />
        <SessionMetric
          label="Frames analyzed"
          value={formatNumber(session.frames)}
          detail={
            session.lastLatencyMs === null
              ? 'No inference yet'
              : `${formatNumber(session.lastLatencyMs)} ms last latency`
          }
          icon={Clock3}
        />
      </dl>

      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="label-mono">Material mix</p>
          <p className="font-mono text-[10px] tabular-nums text-muted">
            {formatNumber(materialTotal)} detected
          </p>
        </div>

        {materialTotal === 0 ? (
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            No detected objects yet. The session mix updates as soon as the model finds material.
          </p>
        ) : (
          <>
            <div className="mt-3 flex h-2 gap-1 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
              {MATERIALS.map((material) => {
                const count = session.materialCounts[material.value] ?? 0;
                return count > 0 ? (
                  <div
                    key={material.value}
                    className="h-full transition-[width] duration-500"
                    style={{
                      width: `${(count / materialTotal) * 100}%`,
                      backgroundColor: material.color,
                    }}
                  />
                ) : null;
              })}
            </div>
            <dl className="mt-4 space-y-2">
              {MATERIALS.map((material) => {
                const count = session.materialCounts[material.value] ?? 0;
                return (
                  <div key={material.value} className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-[11px] text-muted">
                      <span
                        className="h-1.5 w-1.5 rounded-sm"
                        style={{ backgroundColor: material.color }}
                        aria-hidden="true"
                      />
                      {material.label}
                    </dt>
                    <dd className="flex items-baseline gap-2 font-mono text-[10px] tabular-nums text-graphite">
                      <span>{formatNumber(count)}</span>
                      <span className="text-[9px] text-muted">
                        {formatPercent(materialTotal > 0 ? count / materialTotal : 0, 0)}
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </>
        )}
      </div>

      <dl className="divide-y divide-line px-5 py-1.5">
        <StatusRow label="Camera" value={cameraLabel} tone={cameraTone} />
        <StatusRow label="Python inference" value={pythonLabel} tone={pythonTone} />
        <StatusRow label="Java registry" value={apiLabel} tone={apiTone} />
        <StatusRow label="Capture interval" value={`${intervalMs / 1000}s`} tone="idle" />
        <StatusRow
          label="Inference errors"
          value={formatNumber(session.errors)}
          tone={session.errors > 0 ? 'warning' : 'idle'}
        />
      </dl>
    </section>
  );
}
