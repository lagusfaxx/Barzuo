import { TablesManager } from '@/components/admin/TablesManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Salón y mesas' };

export default function AdminTablesPage() {
  return <TablesManager />;
}
