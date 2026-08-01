import { EventsManager } from '@/components/admin/EventsManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cartelera' };

export default function AdminEventsPage() {
  return <EventsManager />;
}
