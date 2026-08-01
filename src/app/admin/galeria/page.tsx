import { GalleryManager } from '@/components/admin/GalleryManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Galería' };

export default function AdminGalleryPage() {
  return <GalleryManager />;
}
