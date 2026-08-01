'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  UtensilsCrossed,
  Grid3x3,
  Users,
  Images,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ChefHat,
  Wine,
  ClipboardList,
} from 'lucide-react';
import type { Role } from '@prisma/client';
import { Logo } from '@/components/brand/Logo';
import { api } from '@/lib/client';
import { cn } from '@/lib/utils';
import { ROLE_LABELS, can, type Permission } from '@/lib/rbac';

const NAV: { href: string; label: string; Icon: typeof LayoutDashboard; permission: Permission }[] = [
  { href: '/admin', label: 'Panel', Icon: LayoutDashboard, permission: 'admin.dashboard' },
  { href: '/admin/eventos', label: 'Cartelera', Icon: CalendarDays, permission: 'cms.events' },
  { href: '/admin/menu', label: 'Carta', Icon: UtensilsCrossed, permission: 'cms.menu' },
  { href: '/admin/mesas', label: 'Salón y mesas', Icon: Grid3x3, permission: 'cms.tables' },
  { href: '/admin/galeria', label: 'Galería', Icon: Images, permission: 'cms.gallery' },
  { href: '/admin/usuarios', label: 'Usuarios', Icon: Users, permission: 'cms.users' },
  { href: '/admin/ajustes', label: 'Configuración', Icon: Settings, permission: 'cms.settings' },
];

const OPERATION: { href: string; label: string; Icon: typeof ChefHat; permission: Permission }[] = [
  { href: '/pos', label: 'POS del salón', Icon: ClipboardList, permission: 'pos.use' },
  { href: '/kds/cocina', label: 'Comandas cocina', Icon: ChefHat, permission: 'kds.kitchen' },
  { href: '/kds/barra', label: 'Comandas barra', Icon: Wine, permission: 'kds.bar' },
];

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: Role };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const items = NAV.filter((n) => can(user.role, n.permission));
  const ops = OPERATION.filter((n) => can(user.role, n.permission));

  async function logout() {
    await api.post('/api/auth/logout').catch(() => null);
    router.replace('/login');
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-6 py-7">
        <Link href="/admin" onClick={() => setOpen(false)}>
          <Logo className="w-full max-w-[13rem]" />
        </Link>
        <p className="mt-4 font-cond text-[11px] uppercase tracking-[0.24em] text-bone-dim">
          Panel de gestión
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Secciones del panel">
        <ul className="space-y-1">
          {items.map(({ href, label, Icon }) => {
            const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition-colors',
                    active
                      ? 'bg-blood-900/40 text-bone shadow-[inset_2px_0_0_0_#b31226]'
                      : 'text-bone-muted hover:bg-white/5 hover:text-bone',
                  )}
                >
                  <Icon className={cn('h-4 w-4', active && 'text-blood-400')} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        {ops.length > 0 && (
          <>
            <p className="mt-8 px-3.5 font-cond text-[11px] uppercase tracking-[0.2em] text-bone-dim">
              Operación
            </p>
            <ul className="mt-2 space-y-1">
              {ops.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm text-bone-muted transition-colors hover:bg-white/5 hover:text-bone"
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-8 px-3.5">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim transition-colors hover:text-bone"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Ver sitio público
          </Link>
        </div>
      </nav>

      <div className="border-t border-ink-line p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blood-800 bg-blood-900/30 font-display text-sm text-bone">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-bone">{user.name}</p>
            <p className="font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Cerrar sesión"
            className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-ink">
      <aside className="hidden w-72 shrink-0 border-r border-ink-line bg-ink-soft lg:block">
        <div className="sticky top-0 h-dvh">{sidebar}</div>
      </aside>

      {/* Barra móvil */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-ink-line bg-ink/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/admin">
          <Logo variant="wordmark" className="h-7" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          className="touch-target rounded-full border border-ink-line p-2.5 text-bone"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-xs border-r border-ink-line bg-ink-soft pt-14">
            {sidebar}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 pt-14 lg:pt-0">{children}</main>
    </div>
  );
}

/** Encabezado estándar de cada sección del CMS. */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-ink-line px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7">
      <div>
        <h1 className="font-display text-3xl text-bone">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-bone-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
