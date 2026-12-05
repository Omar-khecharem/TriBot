import { useLocation } from 'react-router-dom';
import { CalendarDays, Menu } from 'lucide-react';
import { ConnectionBadge } from './ui/ConnectionBadge';
import { useAuth } from '../context/AuthContext';
import { useOperations } from '../context/OperationsContext';
import { formatDate, initials } from '../utils/format';

const pageNames: Record<string, string> = {
  '/': 'Overview',
  '/detections': 'Detections',
  '/review': 'Review Center',
  '/analytics': 'Analytics',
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
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/80 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="icon-button h-9 w-9 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-2.5 text-[11px] sm:flex">
          <span className="font-mono uppercase tracking-[0.12em] text-muted/70">Operations</span>
          <span className="text-muted/40" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-graphite">{pageName}</span>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 border-r border-line pr-3 lg:flex">
            <CalendarDays className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              {formatDate(new Date())}
            </span>
          </div>
          <ConnectionBadge error={error} loading={loading} lastUpdated={lastUpdated} />
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface font-mono text-[10px] font-semibold text-forest"
            title={username ?? 'Operator'}
            aria-label={`Signed in as ${username ?? 'operator'}`}
          >
            {initials(username ?? 'OP')}
          </div>
        </div>
      </div>
    </header>
  );
}
