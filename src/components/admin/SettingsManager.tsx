'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Save } from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { Button, ErrorState, Field, Input, Skeleton, Textarea } from '@/components/ui';
import { ImageUploader } from './ImageUploader';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';

const GROUPS: {
  title: string;
  description: string;
  fields: { key: string; label: string; hint?: string; type?: 'text' | 'textarea' | 'url' | 'email' }[];
}[] = [
  {
    title: 'Identidad',
    description: 'Textos que acompañan a la marca en la web pública.',
    fields: [
      { key: 'site.tagline', label: 'Bajada de marca' },
      { key: 'site.about', label: 'Sobre el bar', type: 'textarea' },
    ],
  },
  {
    title: 'Ubicación y contacto',
    description: 'Se usan en el mapa, el footer y los botones de navegación.',
    fields: [
      { key: 'site.address', label: 'Dirección' },
      { key: 'site.city', label: 'Ciudad' },
      { key: 'site.maps.lat', label: 'Latitud', hint: 'Ej: -34.8756' },
      { key: 'site.maps.lng', label: 'Longitud', hint: 'Ej: -56.1512' },
      {
        key: 'site.mapbox.token',
        label: 'Token público de Mapbox',
        hint: 'Empieza con "pk.". Si lo dejás vacío se usa la variable MAPBOX_TOKEN del servidor.',
      },
      { key: 'site.phone', label: 'Teléfono' },
      { key: 'site.email', label: 'Email', type: 'email' },
    ],
  },
  {
    title: 'Horarios',
    description: 'Se muestran en la sección de ubicación y en el pie del sitio.',
    fields: [
      { key: 'site.hours.week', label: 'Entre semana' },
      { key: 'site.hours.weekend', label: 'Fin de semana' },
      { key: 'site.hours.sunday', label: 'Domingos' },
    ],
  },
  {
    title: 'Redes sociales',
    description: 'Enlaces completos, incluyendo https://',
    fields: [
      { key: 'site.instagram', label: 'Instagram', type: 'url' },
      { key: 'site.facebook', label: 'Facebook', type: 'url' },
      { key: 'site.whatsapp', label: 'WhatsApp', type: 'url', hint: 'Ej: https://wa.me/59899000000' },
    ],
  },
];

export function SettingsManager() {
  const toast = useToast();
  const { data, error, isLoading, mutate } = useSWR<{ settings: Record<string, string> }>(
    '/api/settings',
    fetcher,
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (data?.settings) setValues(data.settings);
  }, [data]);

  function set(key: string, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    try {
      await api.put('/api/settings', values);
      await mutate();
      setDirty(false);
      toast.success('Configuración guardada', 'Los cambios ya se ven en la web pública.');
    } catch (err) {
      toast.error('No se pudo guardar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Configuración del sitio"
        description="Datos de contacto, ubicación, horarios y redes que se muestran en la web pública."
        actions={
          <Button onClick={save} loading={saving} disabled={!dirty} icon={<Save className="h-4 w-4" />}>
            Guardar cambios
          </Button>
        }
      />

      <div className="p-5 sm:p-8">
        {isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="No pudimos cargar la configuración" onRetry={() => void mutate()} />
        ) : (
          <div className="max-w-3xl space-y-6">
            <section className="surface p-5 sm:p-6">
              <h2 className="font-display text-xl text-bone">Portada</h2>
              <p className="mt-1 text-sm text-bone-muted">
                La imagen de fondo de la primera pantalla del sitio. Subí un banner apaisado
                (idealmente 1600×900 o más).
              </p>
              <div className="mt-5 max-w-md">
                <ImageUploader
                  value={values['site.hero.image'] ?? null}
                  onChange={(url) => set('site.hero.image', url ?? '')}
                  label="Banner de portada"
                  aspect="wide"
                />
              </div>
            </section>

            {GROUPS.map((group) => (
              <section key={group.title} className="surface p-5 sm:p-6">
                <h2 className="font-display text-xl text-bone">{group.title}</h2>
                <p className="mt-1 text-sm text-bone-muted">{group.description}</p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {group.fields.map((field) => (
                    <Field
                      key={field.key}
                      label={field.label}
                      hint={field.hint}
                      className={field.type === 'textarea' ? 'sm:col-span-2' : undefined}
                    >
                      {field.type === 'textarea' ? (
                        <Textarea
                          value={values[field.key] ?? ''}
                          onChange={(e) => set(field.key, e.target.value)}
                          rows={4}
                          maxLength={4000}
                        />
                      ) : (
                        <Input
                          type={field.type ?? 'text'}
                          value={values[field.key] ?? ''}
                          onChange={(e) => set(field.key, e.target.value)}
                          maxLength={4000}
                        />
                      )}
                    </Field>
                  ))}
                </div>
              </section>
            ))}

            {dirty && (
              <p className="text-sm text-amber-400">
                Tenés cambios sin guardar.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
