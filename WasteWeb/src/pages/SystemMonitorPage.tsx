import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  CircleDashed,
  Cpu,
  Database,
  FlaskConical,
  History,
  Network,
  RefreshCw,
  Server,
  VideoOff,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { Skeleton } from '../components/ui/Skeleton';
import { usePageTitle } from '../hooks/usePageTitle';
import { useSystemHealth } from '../hooks/useSystemHealth';
import { useWebcamProbe } from '../hooks/useWebcamProbe';
import { API_BASE_URL } from '../services/api';
import type { HealthStatus, SystemComponentHealth } from '../types/system';
import { cn } from '../utils/cn';
import { formatNumber, formatPercent, formatTime, relativeTime } from '../utils/format';

type DisplayStatus = HealthStatus | 'UNKNOWN' | 'CHECKING';

interface ComponentView {
  id: string;
  name: string;
  description: string;
  status: DisplayStatus;
  checkedAt: string | null;
  responseTimeMs: number | null;
  error: string | null;
  details: Record<string, unknown>;
}

interface Incident {
  id: string;
  at: Date;
  component: string;
  from: DisplayStatus;
  to: DisplayStatus;
}

interface Diagnostic {
  tone: 'danger' | 'warning' | 'info' | 'success';
  title: string;
  action: string;
}

const STATUS_META: Record<
  DisplayStatus,
  { label: string; color: string; softColor: string; dot: string }
> = {
  UP: {
    label: 'Operational',
    color: '#1B5B3F',
    softColor: 'rgba(47, 138, 99, 0.12)',
    dot: '#2F8A63',
  },
  DEGRADED: {
    label: 'Degraded',
    color: '#9A6413',
    softColor: 'rgba(183, 121, 31, 0.12)',
    dot: '#B7791F',
  },
  DOWN: {
    label: 'Unavailable',
    color: '#9A2A20',
    softColor: 'rgba(180, 35, 24, 0.1)',
    dot: '#B42318',
  },
  UNKNOWN: {
    label: 'Not checked',
    color: '#4C6175',
    softColor: 'rgba(76, 97, 117, 0.1)',
    dot: '#7C8B9A',
  },
  CHECKING: {
    label: 'Checking',
    color: '#9A6413',
    softColor: 'rgba(183, 121, 31, 0.1)',
    dot: '#B7791F',
  },
};

const COMPONENT_ICONS: Record<string, LucideIcon> = {
  api: Server,
  database: Database,
  inference: FlaskConical,
  model: Cpu,
  communication: Network,
  webcam: Camera,
};

const COMPONENT_DESCRIPTIONS: Record<string, string> = {
  api: 'Request handling, authorization and the OpenAPI surface.',
  database: 'Persisted detection ledger and review decisions.',
  inference: 'Image decoding and YOLO inference execution.',
  model: 'Loaded weights and inference configuration.',
  communication: 'HTTP path from Spring Boot to the Python service.',
  webcam: 'Browser capture permission and the active video device.',
};

const DETAIL_LABELS: Record<string, string> = {
  service: 'Service',
  javaVersion: 'Java',
  runtime: 'Runtime',
  database: 'Store',
  records: 'Records',
  version: 'Version',
  uptimeSeconds: 'Uptime',
  reportedStatus: 'Reported status',
  modelPath: 'Model file',
  device: 'Device',
  imageSize: 'Image size',
  minConfidence: 'Min confidence',
  classes: 'Classes',
  baseUrl: 'Base URL',
  endpoint: 'Endpoint',
  deviceLabel: 'Camera',
};

const DETAIL_KEYS: Record<string, string[]> = {
  api: ['service', 'javaVersion', 'runtime'],
  database: ['database', 'records'],
  inference: ['service', 'version', 'uptimeSeconds', 'reportedStatus'],
  model: ['modelPath', 'device', 'imageSize', 'minConfidence', 'classes'],
  communication: ['baseUrl', 'endpoint'],
  webcam: ['deviceLabel'],
};

function formatUptime(value: unknown): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '-';
  }
  const seconds = Math.max(0, Math.floor(value));
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m ${seconds % 60}s`;
}

function formatDetail(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  if (key === 'records') {
    return formatNumber(Number(value));
  }
  if (key === 'uptimeSeconds') {
    return formatUptime(value);
  }
  if (key === 'imageSize') {
    return `${value}px`;
  }
  if (key === 'minConfidence') {
    return formatPercent(Number(value), 0);
  }
  if (key === 'modelLoaded') {
    return value ? 'Loaded' : 'Not loaded';
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  return String(value);
}

function webcamDisplayStatus(status: 'idle' | 'checking' | 'up' | 'down'): DisplayStatus {
  switch (status) {
    case 'up':
      return 'UP';
    case 'down':
      return 'DOWN';
    case 'checking':
      return 'CHECKING';
    default:
      return 'UNKNOWN';
  }
}

function incidentStatus(status: DisplayStatus): DisplayStatus {
  return status === 'CHECKING' ? 'UNKNOWN' : status;
}

function deriveOverallStatus(
  healthStatus: HealthStatus | undefined,
  hasHealthError: boolean,
  webcamStatus: DisplayStatus,
): DisplayStatus {
  if (hasHealthError) {
    return 'DOWN';
  }
  if (!healthStatus) {
    return 'UNKNOWN';
  }
  if (healthStatus === 'DOWN' || webcamStatus === 'DOWN') {
    return 'DOWN';
  }
  if (healthStatus === 'DEGRADED') {
    return 'DEGRADED';
  }
  if (webcamStatus === 'UNKNOWN' || webcamStatus === 'CHECKING') {
    return 'UNKNOWN';
  }
  return 'UP';
}

function StatusPill({ status, className }: { status: DisplayStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold',
        className,
      )}
      style={{
        borderColor: `${meta.dot}33`,
        backgroundColor: meta.softColor,
        color: meta.color,
      }}
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full', status === 'CHECKING' && 'animate-pulse-soft')}
        style={{ backgroundColor: meta.dot }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

function ComponentCard({
  component,
  onProbeCamera,
}: {
  component: ComponentView;
  onProbeCamera: () => void;
}) {
  const Icon = COMPONENT_ICONS[component.id] ?? Activity;
  const detailKeys = DETAIL_KEYS[component.id] ?? [];
  const rows = detailKeys
    .map((key) => ({ key, value: component.details[key] }))
    .filter((row) => row.value !== null && row.value !== undefined && row.value !== '');

  return (
    <article className="panel flex min-h-[248px] flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-line bg-paper text-forest">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-[13px] font-semibold text-graphite">{component.name}</h3>
            <p className="mt-0.5 text-[10px] text-muted">
              {component.checkedAt ? `Checked ${relativeTime(component.checkedAt)}` : 'Not checked'}
            </p>
          </div>
        </div>
        <StatusPill status={component.status} />
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted">{component.description}</p>

      <dl className="mt-4 space-y-2 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <dt className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
            {component.id === 'webcam' ? 'Probe time' : 'Response'}
          </dt>
          <dd className="font-mono text-[10px] tabular-nums text-graphite">
            {component.responseTimeMs === null ? '-' : `${formatNumber(component.responseTimeMs)} ms`}
          </dd>
        </div>
        {rows.map((row) => (
          <div key={row.key} className="flex items-start justify-between gap-3">
            <dt className="shrink-0 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              {DETAIL_LABELS[row.key] ?? row.key}
            </dt>
            <dd
              className="max-w-[62%] truncate text-right font-mono text-[10px] text-graphite"
              title={formatDetail(row.key, row.value)}
            >
              {formatDetail(row.key, row.value)}
            </dd>
          </div>
        ))}
      </dl>

      {component.error && (
        <div className="mt-4 rounded-md border border-danger/20 bg-danger/[0.04] px-3 py-2 text-[10px] leading-relaxed text-danger">
          {component.error}
        </div>
      )}

      {component.id === 'webcam' && (
        <Button
          variant={component.status === 'DOWN' ? 'danger' : 'secondary'}
          size="sm"
          className="mt-auto self-start"
          onClick={onProbeCamera}
          loading={component.status === 'CHECKING'}
          icon={
            component.status === 'DOWN' ? (
              <VideoOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        >
          {component.status === 'UNKNOWN' ? 'Test camera' : 'Run camera test'}
        </Button>
      )}
    </article>
  );
}

export function SystemMonitorPage() {
  usePageTitle('System Monitor');

  const { data, loading, refreshing, error, lastUpdated, refresh } = useSystemHealth();
  const { probe, runProbe } = useWebcamProbe();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const previousStatuses = useRef<Record<string, DisplayStatus>>({});

  const webcamStatus = webcamDisplayStatus(probe.status);
  const overallStatus = deriveOverallStatus(data?.status, Boolean(error), webcamStatus);

  const webcamComponent = useMemo<ComponentView>(
    () => ({
      id: 'webcam',
      name: 'Browser camera',
      description: COMPONENT_DESCRIPTIONS.webcam,
      status: webcamStatus,
      checkedAt: probe.checkedAt ? probe.checkedAt.toISOString() : null,
      responseTimeMs: probe.latencyMs,
      error: probe.error,
      details: probe.deviceLabel ? { deviceLabel: probe.deviceLabel } : {},
    }),
    [probe.checkedAt, probe.deviceLabel, probe.error, probe.latencyMs, webcamStatus],
  );

  const components = useMemo<ComponentView[]>(() => {
    const backendComponents = (data?.components ?? []).map((component: SystemComponentHealth) => ({
      ...component,
      description: COMPONENT_DESCRIPTIONS[component.id] ?? 'Reported by the operations API.',
    }));
    return [...backendComponents, webcamComponent];
  }, [data, webcamComponent]);

  useEffect(() => {
    const nextStatuses: Record<string, DisplayStatus> = {};
    const changes: Incident[] = [];
    const observedAt = new Date();

    for (const component of components) {
      const current = incidentStatus(component.status);
      nextStatuses[component.id] = current;
      const previous = previousStatuses.current[component.id];
      if (previous && previous !== current) {
        changes.push({
          id: `${component.id}-${observedAt.getTime()}`,
          at: observedAt,
          component: component.name,
          from: previous,
          to: current,
        });
      }
    }

    previousStatuses.current = nextStatuses;
    if (changes.length > 0) {
      setIncidents((current) => [...changes, ...current].slice(0, 12));
    }
  }, [components]);

  const diagnostics = useMemo<Diagnostic[]>(() => {
    const results: Diagnostic[] = [];

    if (error) {
      results.push({
        tone: 'danger',
        title: 'System telemetry is unreachable',
        action: `Confirm Spring Boot is running and reachable at ${API_BASE_URL}.`,
      });
    }

    const findComponent = (id: string) => components.find((component) => component.id === id);
    const database = findComponent('database');
    const inference = findComponent('inference');
    const model = findComponent('model');
    const communication = findComponent('communication');

    if (database?.status === 'DOWN') {
      results.push({
        tone: 'danger',
        title: 'The detection store is unavailable',
        action: 'Check the H2 data directory, file permissions and backend logs.',
      });
    }

    if (inference?.status === 'DOWN') {
      results.push({
        tone: 'danger',
        title: 'FastAPI inference is unreachable',
        action: 'Start the Python service with uvicorn inference_service:app --port 8000.',
      });
    } else if (inference?.status === 'DEGRADED') {
      results.push({
        tone: 'warning',
        title: 'FastAPI reports a degraded state',
        action: 'Inspect the Python service logs and its /health payload.',
      });
    }

    if (model?.status === 'DOWN') {
      results.push({
        tone: 'danger',
        title: 'The YOLOv8 model is not loaded',
        action: 'Verify YOLO_MODEL_PATH points to a readable best.pt file and restart the service.',
      });
    }

    if (communication?.status === 'DOWN' && inference?.status !== 'DOWN') {
      results.push({
        tone: 'danger',
        title: 'The backend to Python link failed',
        action: 'Check TRIBOT_VISION_BASE_URL, network access and the configured health path.',
      });
    }

    if (probe.status === 'down') {
      results.push({
        tone: 'danger',
        title: 'The browser camera is unavailable',
        action: probe.error ?? 'Allow camera access and run the camera test again.',
      });
    } else if (probe.status === 'idle') {
      results.push({
        tone: 'info',
        title: 'The camera has not been tested',
        action: 'Run the camera test to verify permission and device availability.',
      });
    }

    if (results.length === 0) {
      results.push({
        tone: 'success',
        title: 'No corrective action is required',
        action: 'All monitored services and the camera responded successfully.',
      });
    }

    return results.slice(0, 5);
  }, [API_BASE_URL, components, error, probe.error, probe.status]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([refresh(), runProbe()]);
  }, [refresh, runProbe]);

  const summary = useMemo(() => {
    if (loading && !data) {
      return {
        title: 'Checking monitored services',
        message: 'Waiting for the first health response from the Spring Boot API.',
      };
    }

    if (error && !data) {
      return {
        title: 'System telemetry is unavailable',
        message: 'The browser cannot read the health endpoint. Use diagnostics to restore the API.',
      };
    }

    switch (overallStatus) {
      case 'DOWN':
        return {
          title: 'Attention required',
          message: 'At least one critical component is unavailable. Review the diagnostics below.',
        };
      case 'DEGRADED':
        return {
          title: 'Reduced capability',
          message: 'The stack is responding, but one or more services report degradation.',
        };
      case 'UNKNOWN':
        return {
          title: 'Backend services checked',
          message: 'The camera has not confirmed capture readiness yet. Run the camera test.',
        };
      default:
        return {
          title: 'All monitored services are operational',
          message: 'Backend, inference, model, link and camera probes all responded successfully.',
        };
    }
  }, [data, error, loading, overallStatus]);

  const lastChecked = lastUpdated ?? probe.checkedAt;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Runtime observability"
        title="Know what is actually running."
        description="This space checks real service endpoints and the browser camera. It does not infer health from the fact that this page loaded."
        actions={
          <>
            <Button
              variant="secondary"
              icon={
                <Camera className="h-4 w-4" aria-hidden="true" />
              }
              onClick={() => void runProbe()}
              loading={probe.status === 'checking'}
            >
              Test camera
            </Button>
            <Button
              variant="primary"
              icon={
                <RefreshCw
                  className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                  aria-hidden="true"
                />
              }
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
            >
              Refresh all
            </Button>
          </>
        }
      />

      {error && <InlineError message={error} onRetry={() => void handleRefreshAll()} />}

      <section className="panel overflow-hidden" aria-label="Overall system status">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border"
              style={{
                borderColor: `${STATUS_META[overallStatus].dot}33`,
                backgroundColor: STATUS_META[overallStatus].softColor,
                color: STATUS_META[overallStatus].color,
              }}
            >
              {overallStatus === 'UP' ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : overallStatus === 'DOWN' ? (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              ) : (
                <CircleDashed className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-forest">
                  {summary.title}
                </h2>
                <StatusPill status={overallStatus} />
              </div>
              <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
                {summary.message}
              </p>
            </div>
          </div>
          <div className="shrink-0 border-t border-line pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Last observation
            </p>
            <p className="mt-1 font-mono text-[12px] tabular-nums text-graphite">
              {lastChecked ? formatTime(lastChecked) : '-'}
            </p>
            <p className="mt-1 text-[10px] text-muted">
              Backend probes refresh every 15 seconds.
            </p>
          </div>
        </div>
      </section>

      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="panel p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10" />
                <div className="flex-1">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="mt-2 h-2.5 w-24" />
                </div>
              </div>
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
              <Skeleton className="mt-5 h-20 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {components.map((component) => (
            <ComponentCard
              key={component.id}
              component={component}
              onProbeCamera={() => void runProbe()}
            />
          ))}
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="panel overflow-hidden" aria-label="Diagnostics">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted" aria-hidden="true" />
              <h2 className="text-[12px] font-semibold text-graphite">Diagnostics</h2>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              Action oriented
            </span>
          </div>
          <div className="divide-y divide-line">
            {diagnostics.map((diagnostic) => (
              <div key={diagnostic.title} className="flex items-start gap-3 px-5 py-3.5">
                <span
                  className={cn(
                    'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                    diagnostic.tone === 'danger' && 'bg-danger',
                    diagnostic.tone === 'warning' && 'bg-amber',
                    diagnostic.tone === 'success' && 'bg-success-500',
                    diagnostic.tone === 'info' && 'bg-steel',
                  )}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[11px] font-semibold text-graphite">{diagnostic.title}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                    {diagnostic.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel overflow-hidden" aria-label="Incident timeline">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-muted" aria-hidden="true" />
              <h2 className="text-[12px] font-semibold text-graphite">Status changes</h2>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              This session
            </span>
          </div>

          {incidents.length === 0 ? (
            <p className="px-5 py-8 text-center text-[11px] leading-relaxed text-muted">
              No status changes have been observed since this page opened. This timeline only
              records real transitions captured during the current session.
            </p>
          ) : (
            <ol className="divide-y divide-line">
              {incidents.map((incident) => (
                <li key={incident.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span
                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_META[incident.to].dot }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-[11px] font-semibold text-graphite">
                        {incident.component}
                      </p>
                      <span className="shrink-0 font-mono text-[9px] text-muted">
                        {formatTime(incident.at)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-muted">
                      {STATUS_META[incident.from].label} to {STATUS_META[incident.to].label}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
