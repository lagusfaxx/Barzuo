'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, Search, ExternalLink } from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { ImageUploader } from './ImageUploader';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
  Switch,
  Textarea,
} from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { cn, formatDateTime, toDateTimeLocal } from '@/lib/utils';

interface EventRow {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  extraInfo: string | null;
  artist: string | null;
  imageUrl: string | null;
  startsAt: string;
  doorsAt: string | null;
  coverPrice: string | null;
  ticketUrl: string | null;
  capacity: number | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'SOLD_OUT';
  featured: boolean;
  categoryId: string | null;
  category: { id: string; name: string; color: string } | null;
}

const STATUS_META: Record<EventRow['status'], { label: string; tone: 'green' | 'neutral' | 'red' | 'gold' }> = {
  PUBLISHED: { label: 'Publicado', tone: 'green' },
  DRAFT: { label: 'Borrador', tone: 'neutral' },
  CANCELLED: { label: 'Cancelado', tone: 'red' },
  SOLD_OUT: { label: 'Agotado', tone: 'gold' },
};

const emptyForm = {
  title: '',
  subtitle: '',
  artist: '',
  description: '',
  extraInfo: '',
  imageUrl: null as string | null,
  startsAt: '',
  doorsAt: '',
  coverPrice: '',
  ticketUrl: '',
  capacity: '',
  status: 'DRAFT' as EventRow['status'],
  featured: false,
  categoryId: '',
};

type FormState = typeof emptyForm;

export function EventsManager() {
  const toast = useToast();
  const [filter, setFilter] = useState<'ALL' | EventRow['status']>('ALL');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<EventRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, error, isLoading, mutate } = useSWR<{ events: EventRow[] }>(
    '/api/events?status=ALL&take=200',
    fetcher,
  );
  const { data: catData } = useSWR<{ categories: { id: string; name: string }[] }>(
    '/api/events/categories',
    fetcher,
  );

  const events = useMemo(() => {
    let list = data?.events ?? [];
    if (filter !== 'ALL') list = list.filter((e) => e.status === filter);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) || (e.artist ?? '').toLowerCase().includes(q),
      );
    }
    return list;
  }, [data, filter, query]);

  function openCreate() {
    setForm(emptyForm);
    setErrors({});
    setEditing(null);
    setCreating(true);
  }

  function openEdit(event: EventRow) {
    setForm({
      title: event.title,
      subtitle: event.subtitle ?? '',
      artist: event.artist ?? '',
      description: event.description ?? '',
      extraInfo: event.extraInfo ?? '',
      imageUrl: event.imageUrl,
      startsAt: toDateTimeLocal(event.startsAt),
      doorsAt: toDateTimeLocal(event.doorsAt),
      coverPrice: event.coverPrice != null ? String(Number(event.coverPrice)) : '',
      ticketUrl: event.ticketUrl ?? '',
      capacity: event.capacity != null ? String(event.capacity) : '',
      status: event.status,
      featured: event.featured,
      categoryId: event.categoryId ?? '',
    });
    setErrors({});
    setEditing(event);
    setCreating(true);
  }

  async function save() {
    setErrors({});

    if (!form.title.trim()) {
      setErrors({ title: ['El título es obligatorio'] });
      return;
    }
    if (!form.startsAt) {
      setErrors({ startsAt: ['Indicá la fecha y hora del show'] });
      return;
    }

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      artist: form.artist.trim() || null,
      description: form.description.trim() || null,
      extraInfo: form.extraInfo.trim() || null,
      imageUrl: form.imageUrl,
      posterUrl: form.imageUrl,
      startsAt: new Date(form.startsAt).toISOString(),
      doorsAt: form.doorsAt ? new Date(form.doorsAt).toISOString() : null,
      coverPrice: form.coverPrice === '' ? null : Number(form.coverPrice),
      ticketUrl: form.ticketUrl.trim() || null,
      capacity: form.capacity === '' ? null : Number(form.capacity),
      status: form.status,
      featured: form.featured,
      categoryId: form.categoryId || null,
    };

    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/events/${editing.id}`, payload);
        toast.success('Evento actualizado');
      } else {
        await api.post('/api/events', payload);
        toast.success('Evento creado');
      }
      await mutate();
      setCreating(false);
      setEditing(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.details ?? {});
        toast.error('No se pudo guardar', err.message);
      } else {
        toast.error('Error de conexión');
      }
    } finally {
      setSaving(false);
    }
  }

  async function quickUpdate(event: EventRow, patch: Partial<EventRow>) {
    try {
      await api.patch(`/api/events/${event.id}`, patch);
      await mutate();
    } catch (err) {
      toast.error(
        'No se pudo actualizar',
        err instanceof ApiClientError ? err.message : undefined,
      );
    }
  }

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/api/events/${toDelete.id}`);
      await mutate();
      toast.success('Evento eliminado');
      setToDelete(null);
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <AdminPageHeader
        title="Cartelera"
        description="Creá, publicá y destacá los shows que aparecen en la web pública."
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            Nuevo evento
          </Button>
        }
      />

      <div className="p-5 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {(['ALL', 'PUBLISHED', 'DRAFT', 'SOLD_OUT', 'CANCELLED'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  'whitespace-nowrap rounded-full border px-4 py-2 font-cond text-xs uppercase tracking-[0.14em] transition-all',
                  filter === value
                    ? 'border-blood-600 bg-blood-900/40 text-bone'
                    : 'border-ink-line text-bone-muted hover:text-bone',
                )}
              >
                {value === 'ALL' ? 'Todos' : STATUS_META[value].label}
              </button>
            ))}
          </div>

          <div className="relative sm:ml-auto sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bone-dim" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar evento…"
              aria-label="Buscar evento"
              className="field py-2.5 pl-10 text-sm"
            />
          </div>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          ) : error ? (
            <ErrorState title="No pudimos cargar los eventos" onRetry={() => void mutate()} />
          ) : events.length === 0 ? (
            <EmptyState
              title={query || filter !== 'ALL' ? 'Sin resultados' : 'Todavía no hay eventos'}
              description={
                query || filter !== 'ALL'
                  ? 'Probá con otro filtro o término de búsqueda.'
                  : 'Cargá el primer show para que aparezca en la cartelera pública.'
              }
              action={
                <Button className="mt-2" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
                  Nuevo evento
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {events.map((event) => (
                  <motion.li
                    key={event.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-ink-raised">
                      {event.imageUrl ? (
                        <img src={event.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-bone-dim">
                          ◆
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg text-bone">{event.title}</h3>
                        <Badge tone={STATUS_META[event.status].tone}>
                          {STATUS_META[event.status].label}
                        </Badge>
                        {event.featured && <Badge tone="gold">Destacado</Badge>}
                        {event.category && <Badge tone="neutral">{event.category.name}</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-bone-muted">
                        {formatDateTime(event.startsAt)}
                        {event.artist ? ` · ${event.artist}` : ''}
                      </p>
                      <p className="mt-0.5 text-xs text-bone-dim">/eventos/{event.slug}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <IconAction
                        label={event.status === 'PUBLISHED' ? 'Despublicar' : 'Publicar'}
                        onClick={() =>
                          quickUpdate(event, {
                            status: event.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                          })
                        }
                      >
                        {event.status === 'PUBLISHED' ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </IconAction>
                      <IconAction
                        label={event.featured ? 'Quitar destacado' : 'Destacar'}
                        active={event.featured}
                        onClick={() => quickUpdate(event, { featured: !event.featured })}
                      >
                        <Star className="h-4 w-4" />
                      </IconAction>
                      <IconAction label="Ver en el sitio" href={`/eventos/${event.slug}`}>
                        <ExternalLink className="h-4 w-4" />
                      </IconAction>
                      <IconAction label="Editar" onClick={() => openEdit(event)}>
                        <Pencil className="h-4 w-4" />
                      </IconAction>
                      <IconAction label="Eliminar" danger onClick={() => setToDelete(event)}>
                        <Trash2 className="h-4 w-4" />
                      </IconAction>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={editing ? 'Editar evento' : 'Nuevo evento'}
        description="Los cambios se reflejan en la web pública apenas se publica."
        size="lg"
        busy={saving}
        footer={
          <>
            <Button variant="quiet" onClick={() => setCreating(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? 'Guardar cambios' : 'Crear evento'}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-4">
            <Field label="Título" error={errors.title} required>
              <Input
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="Ej: Zona de Promesas"
                maxLength={160}
                autoFocus
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Bajada / subtítulo" error={errors.subtitle}>
                <Input
                  value={form.subtitle}
                  onChange={(e) => set('subtitle', e.target.value)}
                  placeholder="Tributo a Soda Stereo"
                  maxLength={200}
                />
              </Field>
              <Field label="Artista o banda" error={errors.artist}>
                <Input
                  value={form.artist}
                  onChange={(e) => set('artist', e.target.value)}
                  maxLength={160}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fecha y hora del show" error={errors.startsAt} required>
                <Input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => set('startsAt', e.target.value)}
                />
              </Field>
              <Field label="Apertura de puertas" error={errors.doorsAt}>
                <Input
                  type="datetime-local"
                  value={form.doorsAt}
                  onChange={(e) => set('doorsAt', e.target.value)}
                />
              </Field>
            </div>

            <Field label="Descripción" error={errors.description}>
              <Textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={5}
                placeholder="Contá de qué se trata la noche…"
                maxLength={6000}
              />
            </Field>

            <Field label="Información adicional" hint="Condiciones, edad mínima, reservas…">
              <Textarea
                value={form.extraInfo}
                onChange={(e) => set('extraInfo', e.target.value)}
                rows={3}
                maxLength={4000}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Cover" hint="0 = entrada libre" error={errors.coverPrice}>
                <Input
                  type="number"
                  min={0}
                  value={form.coverPrice}
                  onChange={(e) => set('coverPrice', e.target.value)}
                  placeholder="450"
                />
              </Field>
              <Field label="Capacidad" error={errors.capacity}>
                <Input
                  type="number"
                  min={0}
                  value={form.capacity}
                  onChange={(e) => set('capacity', e.target.value)}
                />
              </Field>
              <Field label="Categoría">
                <Select
                  value={form.categoryId}
                  onChange={(e) => set('categoryId', e.target.value)}
                >
                  <option value="">Sin categoría</option>
                  {catData?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Link de venta de entradas" error={errors.ticketUrl}>
              <Input
                type="url"
                value={form.ticketUrl}
                onChange={(e) => set('ticketUrl', e.target.value)}
                placeholder="https://…"
              />
            </Field>
          </div>

          <div className="space-y-5">
            <ImageUploader
              value={form.imageUrl}
              onChange={(url) => set('imageUrl', url)}
              label="Afiche"
              aspect="poster"
              hint="Se usa como imagen principal y en redes."
            />

            <Field label="Estado">
              <Select
                value={form.status}
                onChange={(e) => set('status', e.target.value as EventRow['status'])}
              >
                <option value="DRAFT">Borrador (no visible)</option>
                <option value="PUBLISHED">Publicado</option>
                <option value="SOLD_OUT">Agotado</option>
                <option value="CANCELLED">Cancelado</option>
              </Select>
            </Field>

            <div className="flex items-center justify-between rounded-xl border border-ink-line p-4">
              <div>
                <p className="text-sm text-bone">Destacar</p>
                <p className="mt-0.5 text-xs text-bone-dim">Aparece resaltado en la home.</p>
              </div>
              <Switch
                checked={form.featured}
                onChange={(v) => set('featured', v)}
                label="Destacar evento"
              />
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar evento"
        message={`¿Seguro que querés eliminar "${toDelete?.title}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />
    </>
  );
}

export function IconAction({
  children,
  label,
  onClick,
  href,
  danger,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
  active?: boolean;
}) {
  const className = cn(
    'touch-target inline-flex items-center justify-center rounded-lg border border-ink-line px-2.5',
    'text-bone-muted transition-colors hover:border-blood-600 hover:text-bone',
    danger && 'hover:text-blood-300',
    active && 'border-gold/60 text-gold',
  );

  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer noopener" title={label} aria-label={label} className={className}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} className={className}>
      {children}
    </button>
  );
}
