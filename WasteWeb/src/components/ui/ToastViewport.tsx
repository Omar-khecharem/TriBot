import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastTone } from '../../context/ToastContext';
import { cn } from '../../utils/cn';

const toneStyles: Record<ToastTone, { icon: typeof CheckCircle2; className: string }> = {
  success: {
    icon: CheckCircle2,
    className: 'text-success-700 bg-success-50 border-success-500/25',
  },
  error: { icon: AlertCircle, className: 'text-danger bg-danger/[0.06] border-danger/20' },
  info: { icon: Info, className: 'text-forest bg-forest/[0.04] border-forest/15' },
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const tone = toast.tone ?? 'info';
        const { icon: Icon, className } = toneStyles[tone];

        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex w-full items-start gap-3 rounded-md border bg-surface px-4 py-3.5 shadow-soft animate-toast-in',
              className,
            )}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 rounded-sm p-1 text-muted transition hover:bg-forest/5 hover:text-forest"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
