import { AlertTriangle } from 'lucide-react';
import type { LiveInferenceFrame } from '../../types/vision';
import { parseBoundingBox } from '../../services/vision';
import { MATERIAL_MAP } from '../../utils/constants';
import { formatPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

interface DetectionOverlayProps {
  frame: LiveInferenceFrame;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function DetectionOverlay({ frame }: DetectionOverlayProps) {
  if (frame.imageWidth <= 0 || frame.imageHeight <= 0) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {frame.predictions.map((detection, index) => {
        const bbox = parseBoundingBox(detection.bbox);
        if (!bbox) {
          return null;
        }

        const left = clampPercent((bbox.x1 / frame.imageWidth) * 100);
        const top = clampPercent((bbox.y1 / frame.imageHeight) * 100);
        const right = clampPercent((bbox.x2 / frame.imageWidth) * 100);
        const bottom = clampPercent((bbox.y2 / frame.imageHeight) * 100);
        const width = right - left;
        const height = bottom - top;

        if (width <= 0 || height <= 0) {
          return null;
        }

        const material = MATERIAL_MAP[detection.classPredicted];
        const isUnknown = detection.classPredicted === 'UNKNOWN';

        return (
          <div
            key={`${frame.frameId}-${index}`}
            className={cn(
              'absolute rounded-sm border-2 transition-[left,top,width,height] duration-200 ease-out',
              isUnknown && 'border-dashed',
            )}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              height: `${height}%`,
              borderColor: isUnknown ? '#B7791F' : material.color,
              boxShadow: `0 0 0 1px rgba(8, 23, 36, 0.4), 0 0 24px ${material.softColor}`,
            }}
          >
            <span
              className="absolute left-0 top-0 flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-br-md px-2 py-1 font-mono text-[10px] font-medium text-paper"
              style={{ backgroundColor: 'rgba(8, 23, 36, 0.92)' }}
            >
              {isUnknown ? (
                <AlertTriangle className="h-3 w-3 text-amber" aria-hidden="true" />
              ) : (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: material.color }}
                />
              )}
              {material.label}
              <span className="text-paper/60">{formatPercent(detection.confidence, 0)}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

