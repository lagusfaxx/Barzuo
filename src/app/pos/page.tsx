import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { TablesFloor } from '@/components/pos/TablesFloor';

export const dynamic = 'force-dynamic';

export default async function PosHomePage() {
  const user = (await getCurrentUser())!;

  return (
    <TablesFloor
      user={{ id: user.id, name: user.name, role: user.role }}
      canManageTables={can(user.role, 'cms.tables')}
    />
  );
}
