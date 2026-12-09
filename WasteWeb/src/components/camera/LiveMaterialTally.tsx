import type { LiveDetectionSession, LiveTrack } from '../../types/vision';
import { MATERIALS, type MaterialMeta } from '../../utils/constants';
import { MaterialGlyph } from '../ui/MaterialGlyph';
import { formatNumber, formatPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

interface LiveMaterialTallyProps {
  tracks: LiveTrack[];
  session: LiveDetectionSession;
}

interface MaterialStat {
  material: MaterialMeta;
  liveCount: number;
  sessionCount: number;
  share: number;
  averageConfidence: number | null;
}

function buildStats(tracks: LiveTrack[], session: LiveDetectionSession): MaterialStat[] {
  const totalSession = MATERIALS.reduce(
    (sum, material) => sum + (session.materialCounts[material.value] ?? 0),
    0,
  );

  return MATERIALS.map((material) => {
    const materialTracks = tracks.filter((track) => track.classPredicted === material.value);
    const sessionCount = session.materialCounts[material.value] ?? 0;
    const averageConfidence = materialTracks.length
      ? materialTracks.reduce((sum, track) => sum + track.confidence, 0) / materialTracks.length
      : null;

    return {
      material,
      liveCount: materialTracks.length,
      sessionCount,
      share: totalSession > 0 ? sessionCount / totalSession : 0,
      averageConfidence,
    };
  });
}

export function LiveMaterialTally({ tracks, session }: LiveMaterialTallyProps) {
  const stats = buildStats(tracks, session);
  const liveTotal = stats.reduce((sum, stat) => sum + stat.liveCount, 0);

  return (
    <section aria-label="Live material tally">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="label-mono">Material detection</p>
          <h2 className="mt-0.5 text-[15px] font-semibold text-forest">What the camera is seeing</h2>
        </div>
        <span className="rounded-sm border border-line bg-paper px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
          {formatNumber(liveTotal)} objects live
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ material, liveCount, sessionCount, share, averageConfidence }) => {
          const isUnknown = material.value === 'UNKNOWN';

          return (
            <article
              key={material.value}
              className={cn(
                'panel relative overflow-hidden p-4',
                liveCount > 0 && 'ring-1 ring-inset ring-forest/5',
              )}
            >
              <span
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ backgroundColor: material.color }}
                aria-hidden="true"
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MaterialGlyph value={material.value} size="sm" />
                  <div>
                    <p className="text-[13px] font-semibold text-forest">{material.label}</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      {material.shortLabel}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[24px] font-medium leading-none tabular-nums text-graphite">
                    {formatNumber(liveCount)}
                  </p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                    live now
                  </p>
                </div>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-mist" aria-hidden="true">
                <div
                  className="h-full transition-[width] duration-500"
                  style={{
                    width: `${Math.max(0, Math.min(100, share * 100))}%`,
                    backgroundColor: material.color,
                  }}
                />
              </div>

              <dl className="mt-3 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.06em] text-muted">
                <span>
                  {formatNumber(sessionCount)} session / {formatPercent(share, 0)}
                </span>
                <span className={isUnknown ? 'text-amber' : undefined}>
                  {averageConfidence === null ? '-' : `${formatPercent(averageConfidence, 0)} avg`}
                </span>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
