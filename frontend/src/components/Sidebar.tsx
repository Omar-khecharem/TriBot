import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  ScanLine,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useOperations } from '../context/OperationsContext';
import { formatNumber, initials } from '../utils/format';
import { cn } from '../utils/cn';

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/detections', label: 'Detections', icon: ScanLine, end: false },
  { to: '/review', label: 'Review Center', icon: ShieldCheck, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { username, logout } = useAuth();
  const { statistics } = useOperations();
  const pending = statistics?.pendingCount ?? 0;

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-forest/40 backdrop-blur-[2px] transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col overflow-hidden bg-forest text-paper transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Primary navigation"
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border border-lime/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-10 top-10 h-40 w-40 rounded-full border border-lime/[0.06]"
          aria-hidden="true"
        />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden="true" />

        <div className="relative flex items-center justify-between px-6 pb-8 pt-6">
          <Logo inverted />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-paper/60 transition hover:text-paper lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative px-6">
          <div className="hairline opacity-40" />
        </div>

        <nav className="relative mt-6 flex-1 px-3" aria-label="Main">
          <p className="label-mono mb-3 px-3 text-paper/35">Operations</p>
          <ul className="space-y-1">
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
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition',
                        isActive
                          ? 'bg-lime text-forest shadow-[0_10px_30px_-18px_rgba(185,217,108,0.8)]'
                          : 'text-paper/62 hover:bg-white/[0.06] hover:text-paper',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'h-[17px] w-[17px] shrink-0',
                            isActive ? 'text-forest' : 'text-paper/40 group-hover:text-paper/70',
                          )}
                          aria-hidden="true"
                        />
                        <span className="flex-1">{item.label}</span>
                        {isReview && pending > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                              isActive ? 'bg-forest text-lime' : 'bg-lime/15 text-lime',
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

          <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-paper/35">
                Detection feed
              </p>
              <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-[30px] font-medium leading-none tabular-nums text-paper">
              {formatNumber(statistics?.totalDetections ?? 0)}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-paper/40">
              Total detections recorded by the operations API.
            </p>
          </div>
        </nav>

        <div className="relative m-3 mt-6 rounded-2xl border border-white/[0.09] bg-white/[0.04] p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime font-mono text-[11px] font-semibold text-forest">
              {initials(username ?? 'OP')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-paper">{username}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/35">
                Operator session
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-paper/50 transition hover:border-white/20 hover:text-paper"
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
