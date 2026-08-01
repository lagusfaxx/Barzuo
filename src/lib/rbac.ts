import type { Role } from '@prisma/client';

/**
 * Permisos atómicos del sistema. Cada rol recibe exactamente lo que necesita:
 * un camarero nunca puede tocar el CMS, y cocina/barra sólo ven su estación.
 */
export const PERMISSIONS = [
  'admin.dashboard',
  'cms.events',
  'cms.menu',
  'cms.gallery',
  'cms.tables',
  'cms.users',
  'cms.settings',
  'pos.use',
  'pos.close_order',
  'pos.discount',
  'pos.reopen_order',
  'pos.move_items',
  'kds.kitchen',
  'kds.bar',
  'reports.view',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  MANAGER: [
    'admin.dashboard',
    'cms.events',
    'cms.menu',
    'cms.gallery',
    'cms.tables',
    'pos.use',
    'pos.close_order',
    'pos.discount',
    'pos.reopen_order',
    'pos.move_items',
    'kds.kitchen',
    'kds.bar',
    'reports.view',
  ],
  WAITER: ['pos.use', 'pos.close_order', 'pos.move_items'],
  KITCHEN: ['kds.kitchen'],
  BAR: ['kds.bar'],
};

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAny(role: Role | undefined | null, permissions: Permission[]): boolean {
  return permissions.some((p) => can(role, p));
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  MANAGER: 'Encargado',
  WAITER: 'Camarero',
  KITCHEN: 'Cocina',
  BAR: 'Barra',
};

/** Pantalla a la que se envía a cada rol después del login. */
export function homeRouteForRole(role: Role): string {
  switch (role) {
    case 'ADMIN':
    case 'MANAGER':
      return '/admin';
    case 'WAITER':
      return '/pos';
    case 'KITCHEN':
      return '/kds/cocina';
    case 'BAR':
      return '/kds/barra';
  }
}
