import type { Role } from '@prisma/client';

/**
 * Permisos del panel de contenidos. El sitio público no requiere ninguno:
 * todo lo que se ve sin iniciar sesión es contenido publicado.
 */
export const PERMISSIONS = [
  'admin.dashboard',
  'cms.events',
  'cms.menu',
  'cms.gallery',
  'cms.users',
  'cms.settings',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  // El editor carga contenidos, pero no toca usuarios ni la configuración.
  EDITOR: ['admin.dashboard', 'cms.events', 'cms.menu', 'cms.gallery'],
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
  EDITOR: 'Editor',
};

export const ROLE_HINTS: Record<Role, string> = {
  ADMIN: 'Acceso total: contenidos, usuarios y configuración del sitio.',
  EDITOR: 'Carga y edita cartelera, carta y galería. No gestiona usuarios.',
};

/** Pantalla a la que se envía a cada rol después del login. */
export function homeRouteForRole(_role: Role): string {
  return '/admin';
}
