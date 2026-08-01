import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { SettingsManager } from '@/components/admin/SettingsManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Configuración' };

export default async function AdminSettingsPage() {
  const user = (await getCurrentUser())!;
  if (!can(user.role, 'cms.settings')) redirect('/admin');

  return <SettingsManager />;
}
