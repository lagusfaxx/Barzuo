'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LogOut, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { LogoMark } from '@/components/brand/Logo';
import { api } from '@/lib/client';
import { cn } from '@/lib/utils';
import type { ConnectionState } from '@/hooks/useRealtime';
import { ROLE_LABELS } from '@/lib/rbac';
import type { Role } from '@prisma/client';

/** Indicador del canal en tiempo real, visible en POS, cocina y barra. */
export function ConnectionPill({ state }: { state: ConnectionState }) {
  const map = {
    online: { label: 'En vivo', className: 'border-emerald-800/60 text-emerald-300', Icon: Wifi },
    connecting: { label: 'Conectando', className: 'border-ink-line text-bone-dim', Icon: RefreshCw },
    offline: { label: 'Sin conexión', className: 'border-blood-700/70 text-blood-300', Icon: WifiOff },
  } as const;
  const { label, className, Icon } = map[state];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1',
        'font-cond text-[11px] uppercase tracking-[0.14em]',
        className,
      )}
      title={
        state === 'online'
          ? 'Los cambios de cocina, barra y salón llegan al instante'
          : 'Reintentando la conexión en tiempo real'
      }
    >
      <Icon className={cn('h-3 w-3', state === 'connecting' && 'animate-spin')} aria-hidden />
      {label}
    </span>
  );
}

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  user: { name: string; role: Role };
  connection?: ConnectionState;
  actions?: ReactNode;
  backHref?: string;
  navLinks?: { href: string; label: string; active?: boolean }[];
}

export function AppHeader({
  title,
  subtitle,
  user,
  connection,
  actions,
  backHref,
  navLinks,
}: AppHeaderProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await api.post('/api/auth/logout');
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-line bg-ink/95 backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <Link href={backHref ?? '#'} className="flex shrink-0 items-center gap-3">
          <LogoMark className="h-9 w-9" />
          <span className="hidden sm:block">
            <span className="block font-display text-lg leading-none text-bone">{title}</span>
            {subtitle && (
              <span className="mt-0.5 block font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
                {subtitle}
              </span>
            )}
          </span>
        </Link>

        {navLinks && navLinks.length > 0 && (
          <nav className="no-scrollbar order-3 -mx-1 w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
            <ul className="flex gap-1.5 px-1">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      'block whitespace-nowrap rounded-full px-3.5 py-2 font-cond text-xs uppercase tracking-[0.14em] transition-colors',
                      link.active
                        ? 'bg-blood text-bone'
                        : 'text-bone-muted hover:bg-white/5 hover:text-bone',
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-3">
          {connection && <ConnectionPill state={connection} />}
          {actions}
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium leading-tight text-bone">{user.name}</p>
            <p className="font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Cerrar sesión"
            className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
