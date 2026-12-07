import { Check, ShieldCheck, X } from 'lucide-react';
import type { WasteClass } from '../types/detection';
import { MATERIAL_MAP } from '../utils/constants';
import { cn } from '../utils/cn';
import { Button } from './ui/Button';

const reviewableMaterials: WasteClass[] = ['PLASTIC', 'METAL', 'GLASS'];

interface ReviewControlsProps {
  value: WasteClass | null;
  predicted: WasteClass;
  onChange: (value: WasteClass) => void;
  onValidate: () => void;
  onReject: () => void;
  busy?: boolean;
  compact?: boolean;
}

export function ReviewControls({
  value,
  predicted,
  onChange,
  onValidate,
  onReject,
  busy = false,
  compact = false,
}: ReviewControlsProps) {
  return (
    <div
      className={cn(
        'border border-line bg-paper/60',
        compact ? 'rounded-md p-4' : 'rounded-lg p-5',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-mono">Confirm material</p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            {predicted === 'UNKNOWN'
              ? 'The model could not classify this detection. Choose the correct stream.'
              : 'Confirm the predicted class or correct it before validating.'}
          </p>
        </div>
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Confirmed material">
        {reviewableMaterials.map((materialValue) => {
          const material = MATERIAL_MAP[materialValue];
          const isActive = value === materialValue;

          return (
            <button
              key={materialValue}
              type="button"
              onClick={() => onChange(materialValue)}
              aria-pressed={isActive}
              className={cn(
                'group flex flex-col items-start gap-2 rounded-md border px-3 py-3 text-left transition',
                isActive
                  ? 'bg-surface'
                  : 'border-line bg-surface text-graphite hover:border-forest/30',
              )}
              style={
                isActive
                  ? {
                      borderColor: material.color,
                      backgroundColor: material.softColor,
                      color: material.color,
                    }
                  : undefined
              }
            >
              <span className="flex w-full items-center justify-between">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: material.color }}
                  aria-hidden="true"
                />
                {isActive && <Check className="h-3 w-3" aria-hidden="true" />}
              </span>
              <span className="text-[11px] font-semibold">{material.label}</span>
            </button>
          );
        })}
      </div>

      <div className={cn('mt-4 grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
        <Button
          variant="success"
          onClick={onValidate}
          loading={busy}
          disabled={value === null || busy}
          icon={<Check className="h-4 w-4" aria-hidden="true" />}
        >
          Validate
        </Button>
        <Button
          variant="danger"
          onClick={onReject}
          disabled={busy}
          icon={<X className="h-4 w-4" aria-hidden="true" />}
        >
          Reject
        </Button>
      </div>

      {value === null && (
        <p className="mt-2.5 text-[11px] text-amber">Select a material stream to enable validation.</p>
      )}
    </div>
  );
}
