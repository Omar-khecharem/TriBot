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
    <div className={cn('border border-line/80 bg-paper/70', compact ? 'rounded-xl p-4' : 'rounded-2xl p-5')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-mono">Confirm material</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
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
                'group flex flex-col items-start gap-2 rounded-xl border px-3 py-3 text-left transition',
                isActive
                  ? 'border-forest bg-forest text-paper shadow-soft'
                  : 'border-line bg-surface text-graphite hover:border-forest/25',
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: isActive ? material.color : material.color,
                }}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold">{material.label}</span>
            </button>
          );
        })}
      </div>

      <div className={cn('mt-4 grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
        <Button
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
