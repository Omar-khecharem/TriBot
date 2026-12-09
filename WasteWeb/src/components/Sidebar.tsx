import { NavLink } from 'react-router-dom';
import { Activity, BarChart3, LayoutDashboard, LogOut, ScanLine, ShieldCheck, X } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useOperations } from '../context/OperationsContext';
import { formatNumber, initials } from '../utils/format';
import { cn } from '../utils/cn';

const navigation = [
  { to: '/', label: 'Live Operations', icon: LayoutDashboard, end: true },
  { to: '/detections', label: 'Detections', icon: ScanLine, end: false },
  { to: '/review', label: 'Review Center', icon: ShieldCheck, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/system', label: 'System Monitor', icon: Activity, end: false },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { username, logout } = useAuth();
  const { statistics, error } = useOperations();
  const pending = statistics?.pendingCount ?? 0;

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-navy-950/50 transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy-900 text-white transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Logo inverted />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-white/60 transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Main">
          <p className="mb-2 px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
            Workspace
          </p>
          <ul className="space-y-0.5">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isReview = item.to === '/review';

              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition',
                        isActive
                          ? 'bg-white/[0.08] text-white'
                          : 'text-white/55 hover:bg-white/[0.04] hover:text-white/85',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-lime transition-opacity',
                            isActive ? 'opacity-100' : 'opacity-0',
                          )}
                          aria-hidden="true"
                        />
                        <Icon
                          className={cn(
                            'h-[17px] w-[17px] shrink-0',
                            isActive ? 'text-lime' : 'text-white/35 group-hover:text-white/65',
                          )}
                          aria-hidden="true"
                        />
                        <span className="flex-1">{item.label}</span>
                        {isReview && pending > 0 && (
                          <span
                            className={cn(
                              'min-w-[20px] rounded-sm px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold tabular-nums',
                              isActive ? 'bg-lime text-navy-950' : 'bg-white/10 text-white/70',
                            )}
                          >
                            {formatNumber(pending)}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="mb-3 px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              Detection feed
            </p>
            <div className="px-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    error ? 'bg-amber' : 'bg-lime animate-pulse-soft',
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                  {error ? 'Feed degraded' : 'Registry live'}
                </span>
              </div>
              <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-white">
                {formatNumber(statistics?.totalDetections ?? 0)}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-white/35">
                Total detections recorded by the operations API.
              </p>
            </div>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-md px-2 py-1.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-lime/15 font-mono text-[10px] font-semibold text-lime ring-1 ring-inset ring-lime/20">
              {initials(username ?? 'OP')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-white">{username}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/35">
                Operator session
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 text-white/50 transition hover:border-white/25 hover:text-white"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
