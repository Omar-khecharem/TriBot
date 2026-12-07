import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <div className="panel relative flex min-h-[520px] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-line bg-paper text-muted">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Error 404</p>
        <h1 className="mt-3 font-display text-[38px] font-semibold leading-none tracking-[-0.04em] text-forest">
          Off the stream.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
          This route is not part of the operations center. Return to the overview to keep working.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-3.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to overview
        </Link>
      </div>
    </div>
  );
}
