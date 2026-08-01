import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { UsersManager } from '@/components/admin/UsersManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Usuarios' };

export default async function AdminUsersPage() {
  const user = (await getCurrentUser())!;
  // Sólo el administrador gestiona usuarios; el encargado no.
  if (!can(user.role, 'cms.users')) redirect('/admin');

  return <UsersManager currentUserId={user.id} />;
}
