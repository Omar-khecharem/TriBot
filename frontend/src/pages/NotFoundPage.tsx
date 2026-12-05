import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <div className="panel relative flex min-h-[520px] flex-col items-center justify-center overflow-hidden rounded-[24px] px-6 py-16 text-center">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-paper text-muted">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-muted">Error 404</p>
        <h1 className="mt-3 font-display text-[44px] font-medium leading-none tracking-[-0.04em] text-forest">
          Off the stream.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          This route is not part of the operations center. Return to the overview to keep working.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl border border-forest bg-forest px-4 text-[13px] font-semibold text-paper transition hover:bg-[#1D4C40]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to overview
        </Link>
      </div>
    </div>
  );
}
