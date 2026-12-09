import { AlertTriangle, Check } from 'lucide-react';
import type { LiveInferenceFrame } from '../../types/vision';
import { parseBoundingBox } from '../../services/vision';
import { useReviewThreshold } from '../../hooks/useReviewThreshold';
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
  const reviewThreshold = useReviewThreshold();

  if (frame.imageWidth <= 0 || frame.imageHeight <= 0) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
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
        const isLowConfidence = detection.confidence < reviewThreshold;
        const labelAbove = top > 7;
        const anchorRight = left + width > 70;

        return (
          <div
            key={`${frame.frameId}-${detection.trackingId}-${index}`}
            className={cn(
              'absolute rounded-[3px] border-2 transition-[left,top,width,height] duration-200 ease-out',
              isUnknown && 'border-dashed',
            )}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              height: `${height}%`,
              borderColor: isUnknown ? '#B7791F' : material.color,
              boxShadow: `0 0 0 1px rgba(8, 23, 36, 0.45), 0 0 22px ${material.softColor}`,
              zIndex: 10 + index,
            }}
          >
            <span
              className="absolute flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-white/10 bg-navy-950/95 px-2 py-1 font-mono text-[10px] leading-none text-paper shadow-lg backdrop-blur-sm"
              style={{
                ...(anchorRight ? { right: 0 } : { left: 0 }),
                ...(labelAbove
                  ? { top: 0, transform: 'translateY(-100%)' }
                  : { top: 0 }),
              }}
            >
              {isUnknown ? (
                <AlertTriangle className="h-3 w-3 text-amber" aria-hidden="true" />
              ) : (
                <span
                  className="h-2 w-2 rounded-full ring-1 ring-white/20"
                  style={{ backgroundColor: material.color }}
                />
              )}
              <span className="text-[11px] font-semibold tracking-[0.01em] text-white">
                {material.label}
              </span>
              <span className="text-paper/60">{detection.trackingId}</span>
              <span className={isLowConfidence ? 'text-amber' : 'text-lime'}>
                {formatPercent(detection.confidence, 0)}
              </span>
              {detection.saved && <Check className="h-2.5 w-2.5 text-lime" aria-hidden="true" />}
            </span>
          </div>
        );
      })}
    </div>
  );
}
