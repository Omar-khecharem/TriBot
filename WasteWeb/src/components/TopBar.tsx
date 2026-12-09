import { useLocation } from 'react-router-dom';
import { CalendarDays, Menu } from 'lucide-react';
import { ConnectionBadge } from './ui/ConnectionBadge';
import { useAuth } from '../context/AuthContext';
import { useOperations } from '../context/OperationsContext';
import { formatDate, initials } from '../utils/format';

const pageNames: Record<string, string> = {
  '/': 'Live Operations',
  '/detections': 'Detections',
  '/review': 'Review Center',
  '/analytics': 'Analytics',
  '/system': 'System Monitor',
};

interface TopBarProps {
  onOpenMenu: () => void;
}

export function TopBar({ onOpenMenu }: TopBarProps) {
  const location = useLocation();
  const { username } = useAuth();
  const { error, loading, lastUpdated } = useOperations();
  const pageName = pageNames[location.pathname] ?? 'Operations';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="icon-button h-9 w-9 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted sm:inline">
            Operations
          </span>
          <span className="hidden text-muted/50 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate text-[13px] font-semibold text-graphite">{pageName}</span>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 lg:flex">
            <CalendarDays className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              {formatDate(new Date())}
            </span>
          </div>

          <div className="hidden h-5 w-px bg-line lg:block" aria-hidden="true" />

          <ConnectionBadge error={error} loading={loading} lastUpdated={lastUpdated} />

          <div className="flex items-center gap-2 border-l border-line pl-2 sm:pl-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-md bg-forest font-mono text-[10px] font-semibold text-white"
              title={username ?? 'Operator'}
              aria-label={`Signed in as ${username ?? 'operator'}`}
            >
              {initials(username ?? 'OP')}
            </div>
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-[140px] truncate text-[12px] font-semibold leading-tight text-graphite">
                {username ?? 'Operator'}
              </p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">Operator</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
