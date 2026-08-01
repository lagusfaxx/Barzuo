'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Plus, Pencil, Trash2, Power, Users } from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { IconAction } from './EventsManager';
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
} from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { cn, formatMoney } from '@/lib/utils';

interface TableRow {
  id: string;
  label: string;
  capacity: number;
  status: string;
  active: boolean;
  posX: number;
  posY: number;
  zone: { id: string; name: string } | null;
  waiter: { id: string; name: string } | null;
  orders: { id: string; code: string; total: number }[];
  openTotal: number;
}

const STATUS_LABEL: Record<string, { label: string; tone: 'green' | 'red' | 'gold' | 'blue' | 'neutral' }> = {
  AVAILABLE: { label: 'Disponible', tone: 'green' },
  OCCUPIED: { label: 'Ocupada', tone: 'red' },
  BILL_REQUESTED: { label: 'Pide cuenta', tone: 'gold' },
  RESERVED: { label: 'Reservada', tone: 'blue' },
  DISABLED: { label: 'Inactiva', tone: 'neutral' },
};

const emptyForm = { label: '', capacity: '4', zoneId: '', posX: '0', posY: '0', active: true };

export function TablesManager() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TableRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<TableRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [zoneName, setZoneName] = useState('');
  const [zoneOpen, setZoneOpen] = useState(false);

  const { data, error, isLoading, mutate } = useSWR<{ tables: TableRow[] }>('/api/tables', fetcher);
  const zones = useSWR<{ zones: { id: string; name: string }[] }>('/api/tables/zones', fetcher);

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; tables: TableRow[] }>();
    for (const table of data?.tables ?? []) {
      const key = table.zone?.id ?? 'sin-zona';
      const entry = map.get(key) ?? { name: table.zone?.name ?? 'Sin zona', tables: [] };
      entry.tables.push(table);
      map.set(key, entry);
    }
    return [...map.values()];
  }, [data]);

  function openForm(table?: TableRow) {
    setEditing(table ?? null);
    setForm(
      table
        ? {
            label: table.label,
            capacity: String(table.capacity),
            zoneId: table.zone?.id ?? '',
            posX: String(table.posX),
            posY: String(table.posY),
            active: table.active,
          }
        : emptyForm,
    );
    setErrors({});
    setOpen(true);
  }

  async function save() {
    setErrors({});
    if (!form.label.trim()) {
      setErrors({ label: ['El número o nombre es obligatorio'] });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        label: form.label.trim(),
        capacity: Number(form.capacity) || 4,
        zoneId: form.zoneId || null,
        posX: Number(form.posX) || 0,
        posY: Number(form.posY) || 0,
        active: form.active,
      };
      if (editing) await api.patch(`/api/tables/${editing.id}`, payload);
      else await api.post('/api/tables', payload);
      await mutate();
      toast.success(editing ? 'Mesa actualizada' : 'Mesa creada');
      setOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.details ?? {});
        toast.error('No se pudo guardar', err.message);
      } else toast.error('Error de conexión');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(table: TableRow) {
    try {
      await api.patch(`/api/tables/${table.id}`, { active: !table.active });
      await mutate();
    } catch (err) {
      toast.error('No se pudo cambiar el estado', err instanceof ApiClientError ? err.message : undefined);
    }
  }

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/api/tables/${toDelete.id}`);
      await mutate();
      toast.success('Mesa eliminada');
      setToDelete(null);
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  async function createZone() {
    if (!zoneName.trim()) return;
    try {
      await api.post('/api/tables/zones', { name: zoneName.trim(), position: zones.data?.zones.length ?? 0 });
      await zones.mutate();
      toast.success('Zona creada');
      setZoneName('');
      setZoneOpen(false);
    } catch (err) {
      toast.error('No se pudo crear la zona', err instanceof ApiClientError ? err.message : undefined);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Salón y mesas"
        description="Definí las zonas y las mesas que usa el POS durante el servicio."
        actions={
          <>
            <Button variant="ghost" onClick={() => setZoneOpen(true)} icon={<Plus className="h-4 w-4" />}>
              Zona
            </Button>
            <Button onClick={() => openForm()} icon={<Plus className="h-4 w-4" />}>
              Nueva mesa
            </Button>
          </>
        }
      />

      <div className="p-5 sm:p-8">
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="No pudimos cargar las mesas" onRetry={() => void mutate()} />
        ) : grouped.length === 0 ? (
          <EmptyState
            title="Todavía no hay mesas"
            description="Creá las mesas del salón para que los camareros puedan abrir cuentas."
            action={
              <Button className="mt-2" onClick={() => openForm()}>
                Crear la primera mesa
              </Button>
            }
          />
        ) : (
          <div className="space-y-10">
            {grouped.map((group) => (
              <section key={group.name}>
                <h2 className="font-cond text-xs uppercase tracking-[0.18em] text-bone-dim">
                  {group.name} · {group.tables.length} mesas
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {group.tables.map((table) => {
                    const meta = STATUS_LABEL[table.active ? table.status : 'DISABLED'];
                    return (
                      <li
                        key={table.id}
                        className={cn(
                          'surface flex flex-col p-4',
                          !table.active && 'opacity-55',
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <span className="font-display text-2xl text-bone">{table.label}</span>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </div>

                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-bone-dim">
                          <Users className="h-3 w-3" aria-hidden /> {table.capacity} lugares
                        </p>

                        {table.orders.length > 0 && (
                          <p className="mt-2 text-xs text-bone-muted">
                            {table.orders.length} cuenta(s) · {formatMoney(table.openTotal)}
                          </p>
                        )}

                        <div className="mt-auto flex gap-1.5 pt-4">
                          <IconAction
                            label={table.active ? 'Desactivar' : 'Activar'}
                            onClick={() => toggleActive(table)}
                          >
                            <Power className="h-4 w-4" />
                          </IconAction>
                          <IconAction label="Editar" onClick={() => openForm(table)}>
                            <Pencil className="h-4 w-4" />
                          </IconAction>
                          <IconAction label="Eliminar" danger onClick={() => setToDelete(table)}>
                            <Trash2 className="h-4 w-4" />
                          </IconAction>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Editar mesa ${editing.label}` : 'Nueva mesa'}
        size="sm"
        busy={saving}
        footer={
          <>
            <Button variant="quiet" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} loading={saving}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Número o nombre" error={errors.label} required>
            <Input
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="8, Barra 2, Terraza 1…"
              autoFocus
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Capacidad" error={errors.capacity}>
              <Input
                type="number"
                min={1}
                max={50}
                value={form.capacity}
                onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
              />
            </Field>
            <Field label="Zona">
              <Select
                value={form.zoneId}
                onChange={(e) => setForm((f) => ({ ...f, zoneId: e.target.value }))}
              >
                <option value="">Sin zona</option>
                {zones.data?.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Posición X" hint="Columna en el plano">
              <Input
                type="number"
                min={0}
                max={40}
                value={form.posX}
                onChange={(e) => setForm((f) => ({ ...f, posX: e.target.value }))}
              />
            </Field>
            <Field label="Posición Y" hint="Fila en el plano">
              <Input
                type="number"
                min={0}
                max={40}
                value={form.posY}
                onChange={(e) => setForm((f) => ({ ...f, posY: e.target.value }))}
              />
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-ink-line p-4">
            <div>
              <p className="text-sm text-bone">Mesa activa</p>
              <p className="mt-0.5 text-xs text-bone-dim">Disponible para abrir cuentas.</p>
            </div>
            <Switch
              checked={form.active}
              onChange={(v) => setForm((f) => ({ ...f, active: v }))}
              label="Mesa activa"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={zoneOpen}
        onClose={() => setZoneOpen(false)}
        title="Nueva zona"
        description="Agrupá las mesas por sector: Salón, Barra, Terraza…"
        size="sm"
        footer={
          <>
            <Button variant="quiet" onClick={() => setZoneOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={createZone}>Crear zona</Button>
          </>
        }
      >
        <Field label="Nombre de la zona" required>
          <Input
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            placeholder="Terraza"
            autoFocus
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar mesa"
        message={`¿Eliminar la mesa ${toDelete?.label}? Si tiene historial de cuentas, conviene desactivarla en lugar de borrarla.`}
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />
    </>
  );
}
