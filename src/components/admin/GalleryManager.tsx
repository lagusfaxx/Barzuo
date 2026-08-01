'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { IconAction } from './EventsManager';
import { ImageUploader } from './ImageUploader';
import { Button, EmptyState, ErrorState, Field, Input, Skeleton } from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';

interface ImageRow {
  id: string;
  url: string;
  caption: string | null;
  position: number;
  active: boolean;
}

export function GalleryManager() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<ImageRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, error, isLoading, mutate } = useSWR<{ images: ImageRow[] }>('/api/gallery', fetcher);

  async function save() {
    if (!url) {
      toast.error('Subí o pegá una imagen primero');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/gallery', {
        url,
        caption: caption.trim() || null,
        position: data?.images.length ?? 0,
      });
      await mutate();
      toast.success('Imagen agregada');
      setOpen(false);
      setUrl(null);
      setCaption('');
    } catch (err) {
      toast.error('No se pudo guardar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(image: ImageRow) {
    try {
      await api.patch(`/api/gallery/${image.id}`, { active: !image.active });
      await mutate();
    } catch {
      toast.error('No se pudo actualizar');
    }
  }

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/api/gallery/${toDelete.id}`);
      await mutate();
      toast.success('Imagen eliminada');
      setToDelete(null);
    } catch {
      toast.error('No se pudo eliminar');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Galería"
        description="Las fotos que se muestran en la sección Galería de la web pública."
        actions={
          <Button onClick={() => setOpen(true)} icon={<Plus className="h-4 w-4" />}>
            Agregar imagen
          </Button>
        }
      />

      <div className="p-5 sm:p-8">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3]" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="No pudimos cargar la galería" onRetry={() => void mutate()} />
        ) : !data || data.images.length === 0 ? (
          <EmptyState
            title="Galería vacía"
            description="Subí fotos de las noches del bar para mostrarlas en el sitio."
            action={
              <Button className="mt-2" onClick={() => setOpen(true)}>
                Agregar la primera
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.images.map((image) => (
              <li key={image.id} className="surface overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden bg-ink-raised">
                  <img src={image.url} alt={image.caption ?? ''} className="h-full w-full object-cover" />
                </div>
                <div className="flex items-center gap-2 p-3">
                  <p className="min-w-0 flex-1 truncate text-xs text-bone-muted">
                    {image.caption || 'Sin epígrafe'}
                  </p>
                  <IconAction
                    label={image.active ? 'Ocultar' : 'Mostrar'}
                    onClick={() => toggle(image)}
                  >
                    {image.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </IconAction>
                  <IconAction label="Eliminar" danger onClick={() => setToDelete(image)}>
                    <Trash2 className="h-4 w-4" />
                  </IconAction>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Agregar imagen"
        size="sm"
        busy={saving}
        footer={
          <>
            <Button variant="quiet" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} loading={saving}>
              Agregar
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <ImageUploader value={url} onChange={setUrl} label="Imagen" aspect="wide" />
          <Field label="Epígrafe" hint="Opcional: se muestra al ampliar la foto">
            <Input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={200}
              placeholder="Noche de tributo a Queen"
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar imagen"
        message="¿Eliminar esta imagen de la galería?"
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />
    </>
  );
}
