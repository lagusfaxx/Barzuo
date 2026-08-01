'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Plus, Pencil, Trash2, ShieldCheck, Lock, Unlock } from 'lucide-react';
import type { Role } from '@prisma/client';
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
} from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { ROLE_LABELS } from '@/lib/rbac';
import { cn, formatDateTime } from '@/lib/utils';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const ROLE_TONES: Record<Role, 'red' | 'gold' | 'blue' | 'amber' | 'violet'> = {
  ADMIN: 'red',
  MANAGER: 'gold',
  WAITER: 'blue',
  KITCHEN: 'amber',
  BAR: 'violet',
};

const ROLE_HINTS: Record<Role, string> = {
  ADMIN: 'Acceso total, incluida la gestión de usuarios.',
  MANAGER: 'Panel, contenidos y operación, sin gestión de usuarios.',
  WAITER: 'Sólo el POS del salón.',
  KITCHEN: 'Sólo las comandas de cocina.',
  BAR: 'Sólo las comandas de barra.',
};

const emptyForm = { name: '', email: '', password: '', role: 'WAITER' as Role, active: true };

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, error, isLoading, mutate } = useSWR<{ users: UserRow[] }>('/api/users', fetcher);

  function openForm(user?: UserRow) {
    setEditing(user ?? null);
    setForm(
      user
        ? { name: user.name, email: user.email, password: '', role: user.role, active: user.active }
        : emptyForm,
    );
    setErrors({});
    setOpen(true);
  }

  async function save() {
    setErrors({});
    const issues: Record<string, string[]> = {};
    if (form.name.trim().length < 2) issues.name = ['Ingresá el nombre'];
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) issues.email = ['Email inválido'];
    if (!editing && form.password.length < 8) {
      issues.password = ['Mínimo 8 caracteres, con letras y números'];
    }
    if (editing && form.password && form.password.length < 8) {
      issues.password = ['Mínimo 8 caracteres, con letras y números'];
    }
    if (Object.keys(issues).length > 0) {
      setErrors(issues);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/users/${editing.id}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          active: form.active,
          ...(form.password ? { password: form.password } : {}),
        });
        toast.success('Usuario actualizado');
      } else {
        await api.post('/api/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          active: form.active,
        });
        toast.success('Usuario creado');
      }
      await mutate();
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

  async function toggleActive(user: UserRow) {
    try {
      await api.patch(`/api/users/${user.id}`, { active: !user.active });
      await mutate();
      toast.success(user.active ? 'Usuario bloqueado' : 'Usuario habilitado');
    } catch (err) {
      toast.error('No se pudo cambiar el estado', err instanceof ApiClientError ? err.message : undefined);
    }
  }

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await api.del<{ blocked: boolean; message?: string }>(`/api/users/${toDelete.id}`);
      await mutate();
      if (res.blocked) toast.info('Usuario bloqueado', res.message);
      else toast.success('Usuario eliminado');
      setToDelete(null);
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Usuarios y permisos"
        description="Cada rol accede sólo a su parte del sistema."
        actions={
          <Button onClick={() => openForm()} icon={<Plus className="h-4 w-4" />}>
            Nuevo usuario
          </Button>
        }
      />

      <div className="p-5 sm:p-8">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="No pudimos cargar los usuarios" onRetry={() => void mutate()} />
        ) : !data || data.users.length === 0 ? (
          <EmptyState title="Sin usuarios" description="Creá el primer usuario del equipo." />
        ) : (
          <ul className="space-y-2">
            {data.users.map((user) => (
              <li
                key={user.id}
                className={cn(
                  'surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center',
                  !user.active && 'opacity-60',
                )}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blood-800/60 bg-blood-900/20 font-display text-base text-bone">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-bone">{user.name}</h3>
                    <Badge tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</Badge>
                    {!user.active && <Badge tone="neutral">Bloqueado</Badge>}
                    {user.id === currentUserId && <Badge tone="green">Vos</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-bone-dim">
                    {user.email}
                    {user.lastLoginAt
                      ? ` · último ingreso ${formatDateTime(user.lastLoginAt)}`
                      : ' · nunca ingresó'}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <IconAction
                    label={user.active ? 'Bloquear' : 'Habilitar'}
                    onClick={() => toggleActive(user)}
                  >
                    {user.active ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  </IconAction>
                  <IconAction label="Editar" onClick={() => openForm(user)}>
                    <Pencil className="h-4 w-4" />
                  </IconAction>
                  <IconAction
                    label="Eliminar"
                    danger
                    onClick={() => setToDelete(user)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconAction>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="surface mt-8 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg text-bone">
            <ShieldCheck className="h-4 w-4 text-blood-400" aria-hidden /> Qué puede hacer cada rol
          </h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(ROLE_HINTS) as Role[]).map((role) => (
              <div key={role} className="rounded-xl border border-ink-line p-4">
                <dt>
                  <Badge tone={ROLE_TONES[role]}>{ROLE_LABELS[role]}</Badge>
                </dt>
                <dd className="mt-2 text-xs leading-relaxed text-bone-muted">{ROLE_HINTS[role]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Editar usuario' : 'Nuevo usuario'}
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
          <Field label="Nombre" error={errors.name} required>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
            />
          </Field>

          <Field label="Email" error={errors.email} required>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="nombre@barzuo.uy"
            />
          </Field>

          <Field
            label={editing ? 'Nueva contraseña' : 'Contraseña'}
            error={errors.password}
            hint={
              editing
                ? 'Dejala vacía para no cambiarla. Cambiarla cierra sus sesiones abiertas.'
                : 'Mínimo 8 caracteres, con letras y números.'
            }
            required={!editing}
          >
            <Input
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </Field>

          <Field label="Rol" hint={ROLE_HINTS[form.role]} required>
            <Select
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
            >
              {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar usuario"
        message={`¿Eliminar a ${toDelete?.name}? Si atendió cuentas, se bloqueará en lugar de borrarse para conservar la trazabilidad.`}
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />
    </>
  );
}
