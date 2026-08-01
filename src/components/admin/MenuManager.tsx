'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  ChevronUp,
  ChevronDown,
  ChefHat,
  Wine,
  Search,
  EyeOff,
  Eye,
} from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { IconAction } from './EventsManager';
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
import { cn, formatMoney } from '@/lib/utils';

type Station = 'KITCHEN' | 'BAR';

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  station: Station;
  icon: string | null;
  position: number;
  active: boolean;
  _count?: { products: number };
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: string;
  imageUrl: string | null;
  categoryId: string;
  station: Station | null;
  available: boolean;
  featured: boolean;
  publicVisible: boolean;
  position: number;
  prepMinutes: number | null;
  allergens: string | null;
  category: { id: string; name: string; station: Station };
}

const emptyCategory = {
  name: '',
  description: '',
  station: 'BAR' as Station,
  icon: '',
  active: true,
};

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  imageUrl: null as string | null,
  categoryId: '',
  station: '' as '' | Station,
  available: true,
  featured: false,
  publicVisible: true,
  prepMinutes: '',
  allergens: '',
};

export function MenuManager() {
  const toast = useToast();
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const categories = useSWR<{ categories: Category[] }>('/api/menu/categories', fetcher);
  const products = useSWR<{ products: Product[] }>('/api/menu/products', fetcher);

  /* --- Categorías -------------------------------------------------------- */
  const [catForm, setCatForm] = useState(emptyCategory);
  const [catEditing, setCatEditing] = useState<Category | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [catErrors, setCatErrors] = useState<Record<string, string[]>>({});
  const [catSaving, setCatSaving] = useState(false);
  const [catDelete, setCatDelete] = useState<Category | null>(null);

  /* --- Productos --------------------------------------------------------- */
  const [prodForm, setProdForm] = useState(emptyProduct);
  const [prodEditing, setProdEditing] = useState<Product | null>(null);
  const [prodOpen, setProdOpen] = useState(false);
  const [prodErrors, setProdErrors] = useState<Record<string, string[]>>({});
  const [prodSaving, setProdSaving] = useState(false);
  const [prodDelete, setProdDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const catList = useMemo(
    () => [...(categories.data?.categories ?? [])].sort((a, b) => a.position - b.position),
    [categories.data],
  );

  const prodList = useMemo(() => {
    let list = products.data?.products ?? [];
    if (categoryFilter) list = list.filter((p) => p.categoryId === categoryFilter);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q));
    return list;
  }, [products.data, categoryFilter, query]);

  /* --- Acciones de categoría --------------------------------------------- */

  function openCategory(category?: Category) {
    setCatEditing(category ?? null);
    setCatForm(
      category
        ? {
            name: category.name,
            description: category.description ?? '',
            station: category.station,
            icon: category.icon ?? '',
            active: category.active,
          }
        : emptyCategory,
    );
    setCatErrors({});
    setCatOpen(true);
  }

  async function saveCategory() {
    setCatErrors({});
    if (catForm.name.trim().length < 2) {
      setCatErrors({ name: ['El nombre es obligatorio'] });
      return;
    }
    setCatSaving(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        description: catForm.description.trim() || null,
        station: catForm.station,
        icon: catForm.icon.trim() || null,
        active: catForm.active,
      };
      if (catEditing) await api.patch(`/api/menu/categories/${catEditing.id}`, payload);
      else await api.post('/api/menu/categories', payload);
      await Promise.all([categories.mutate(), products.mutate()]);
      toast.success(catEditing ? 'Categoría actualizada' : 'Categoría creada');
      setCatOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setCatErrors(err.details ?? {});
        toast.error('No se pudo guardar', err.message);
      } else toast.error('Error de conexión');
    } finally {
      setCatSaving(false);
    }
  }

  async function moveCategory(index: number, delta: number) {
    const next = [...catList];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    // Optimista: la lista se reordena al instante y luego se confirma en el servidor.
    void categories.mutate({ categories: next.map((c, i) => ({ ...c, position: i })) }, false);
    try {
      await api.post('/api/menu/reorder', { type: 'category', ids: next.map((c) => c.id) });
    } catch {
      toast.error('No se pudo guardar el orden');
    } finally {
      void categories.mutate();
    }
  }

  async function removeCategory() {
    if (!catDelete) return;
    setDeleting(true);
    try {
      await api.del(`/api/menu/categories/${catDelete.id}`);
      await categories.mutate();
      toast.success('Categoría eliminada');
      setCatDelete(null);
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  /* --- Acciones de producto ---------------------------------------------- */

  function openProduct(product?: Product) {
    setProdEditing(product ?? null);
    setProdForm(
      product
        ? {
            name: product.name,
            description: product.description ?? '',
            price: String(Number(product.price)),
            imageUrl: product.imageUrl,
            categoryId: product.categoryId,
            station: product.station ?? '',
            available: product.available,
            featured: product.featured,
            publicVisible: product.publicVisible,
            prepMinutes: product.prepMinutes != null ? String(product.prepMinutes) : '',
            allergens: product.allergens ?? '',
          }
        : { ...emptyProduct, categoryId: categoryFilter || catList[0]?.id || '' },
    );
    setProdErrors({});
    setProdOpen(true);
  }

  async function saveProduct() {
    setProdErrors({});
    const issues: Record<string, string[]> = {};
    if (prodForm.name.trim().length < 2) issues.name = ['El nombre es obligatorio'];
    if (!prodForm.categoryId) issues.categoryId = ['Elegí una categoría'];
    if (prodForm.price === '' || Number(prodForm.price) < 0) issues.price = ['Precio inválido'];
    if (Object.keys(issues).length > 0) {
      setProdErrors(issues);
      return;
    }

    setProdSaving(true);
    try {
      const payload = {
        name: prodForm.name.trim(),
        description: prodForm.description.trim() || null,
        price: Number(prodForm.price),
        imageUrl: prodForm.imageUrl,
        categoryId: prodForm.categoryId,
        station: prodForm.station || null,
        available: prodForm.available,
        featured: prodForm.featured,
        publicVisible: prodForm.publicVisible,
        prepMinutes: prodForm.prepMinutes === '' ? null : Number(prodForm.prepMinutes),
        allergens: prodForm.allergens.trim() || null,
      };
      if (prodEditing) await api.patch(`/api/menu/products/${prodEditing.id}`, payload);
      else await api.post('/api/menu/products', payload);
      await Promise.all([products.mutate(), categories.mutate()]);
      toast.success(prodEditing ? 'Producto actualizado' : 'Producto creado');
      setProdOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setProdErrors(err.details ?? {});
        toast.error('No se pudo guardar', err.message);
      } else toast.error('Error de conexión');
    } finally {
      setProdSaving(false);
    }
  }

  async function quickProduct(product: Product, patch: Partial<Product>) {
    try {
      await api.patch(`/api/menu/products/${product.id}`, patch);
      await products.mutate();
    } catch (err) {
      toast.error('No se pudo actualizar', err instanceof ApiClientError ? err.message : undefined);
    }
  }

  async function removeProduct() {
    if (!prodDelete) return;
    setDeleting(true);
    try {
      const res = await api.del<{ archived: boolean; message?: string }>(
        `/api/menu/products/${prodDelete.id}`,
      );
      await products.mutate();
      if (res.archived) toast.info('Producto archivado', res.message);
      else toast.success('Producto eliminado');
      setProdDelete(null);
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof ApiClientError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  const isLoading = categories.isLoading || products.isLoading;
  const error = categories.error || products.error;

  return (
    <>
      <AdminPageHeader
        title="Carta"
        description="Categorías, productos, precios y disponibilidad. Los cambios se ven al instante en la web y en el POS."
        actions={
          <>
            <Button variant="ghost" onClick={() => openCategory()} icon={<Plus className="h-4 w-4" />}>
              Categoría
            </Button>
            <Button
              onClick={() => openProduct()}
              disabled={catList.length === 0}
              icon={<Plus className="h-4 w-4" />}
            >
              Producto
            </Button>
          </>
        }
      />

      <div className="p-5 sm:p-8">
        <div className="flex gap-2">
          {(['products', 'categories'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={cn(
                'rounded-full border px-5 py-2 font-cond text-xs uppercase tracking-[0.14em] transition-all',
                tab === value
                  ? 'border-blood-600 bg-blood-900/40 text-bone'
                  : 'border-ink-line text-bone-muted hover:text-bone',
              )}
            >
              {value === 'products' ? `Productos (${products.data?.products.length ?? 0})` : `Categorías (${catList.length})`}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            className="mt-6"
            title="No pudimos cargar la carta"
            onRetry={() => {
              void categories.mutate();
              void products.mutate();
            }}
          />
        ) : tab === 'categories' ? (
          <div className="mt-6">
            {catList.length === 0 ? (
              <EmptyState
                title="Sin categorías"
                description="Creá la primera categoría (Cervezas, Cócteles, Comida…) para empezar a cargar productos."
                action={
                  <Button className="mt-2" onClick={() => openCategory()}>
                    Crear categoría
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-2">
                {catList.map((category, index) => (
                  <li key={category.id} className="surface flex items-center gap-4 p-4">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => moveCategory(index, -1)}
                        disabled={index === 0}
                        aria-label="Subir"
                        className="rounded p-1 text-bone-dim hover:text-bone disabled:opacity-25"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(index, 1)}
                        disabled={index === catList.length - 1}
                        aria-label="Bajar"
                        className="rounded p-1 text-bone-dim hover:text-bone disabled:opacity-25"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>

                    <span className="text-2xl" aria-hidden>
                      {category.icon || '◆'}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg text-bone">{category.name}</h3>
                        <Badge tone={category.station === 'KITCHEN' ? 'amber' : 'blue'}>
                          {category.station === 'KITCHEN' ? (
                            <ChefHat className="h-3 w-3" />
                          ) : (
                            <Wine className="h-3 w-3" />
                          )}
                          {category.station === 'KITCHEN' ? 'Cocina' : 'Barra'}
                        </Badge>
                        {!category.active && <Badge tone="neutral">Oculta</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-bone-dim">
                        {category._count?.products ?? 0} productos
                        {category.description ? ` · ${category.description}` : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <IconAction label="Editar" onClick={() => openCategory(category)}>
                        <Pencil className="h-4 w-4" />
                      </IconAction>
                      <IconAction label="Eliminar" danger onClick={() => setCatDelete(category)}>
                        <Trash2 className="h-4 w-4" />
                      </IconAction>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="sm:w-64"
                aria-label="Filtrar por categoría"
              >
                <option value="">Todas las categorías</option>
                {catList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bone-dim" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar producto…"
                  aria-label="Buscar producto"
                  className="field py-2.5 pl-10 text-sm"
                />
              </div>
            </div>

            {prodList.length === 0 ? (
              <EmptyState
                className="mt-6"
                title={query || categoryFilter ? 'Sin resultados' : 'Sin productos'}
                description={
                  catList.length === 0
                    ? 'Creá primero una categoría.'
                    : 'Cargá el primer producto de la carta.'
                }
                action={
                  catList.length > 0 ? (
                    <Button className="mt-2" onClick={() => openProduct()}>
                      Nuevo producto
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="mt-5 space-y-2">
                <AnimatePresence initial={false}>
                  {prodList.map((product) => (
                    <motion.li
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className={cn(
                        'surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center',
                        !product.available && 'opacity-60',
                      )}
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-ink-raised">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-bone-dim">
                            ◆
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-medium text-bone">{product.name}</h3>
                          {product.featured && <Badge tone="gold">Destacado</Badge>}
                          {!product.available && <Badge tone="neutral">Sin stock</Badge>}
                          {!product.publicVisible && <Badge tone="neutral">Sólo interno</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-bone-dim">
                          {product.category.name} ·{' '}
                          {(product.station ?? product.category.station) === 'KITCHEN'
                            ? 'Cocina'
                            : 'Barra'}
                          {product.description ? ` · ${product.description.slice(0, 60)}` : ''}
                        </p>
                      </div>

                      <span className="shrink-0 font-display text-xl text-blood-400">
                        {formatMoney(product.price)}
                      </span>

                      <div className="flex shrink-0 gap-2">
                        <IconAction
                          label={product.available ? 'Marcar sin stock' : 'Marcar disponible'}
                          onClick={() => quickProduct(product, { available: !product.available })}
                        >
                          {product.available ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </IconAction>
                        <IconAction
                          label={product.featured ? 'Quitar destacado' : 'Destacar'}
                          active={product.featured}
                          onClick={() => quickProduct(product, { featured: !product.featured })}
                        >
                          <Star className="h-4 w-4" />
                        </IconAction>
                        <IconAction label="Editar" onClick={() => openProduct(product)}>
                          <Pencil className="h-4 w-4" />
                        </IconAction>
                        <IconAction label="Eliminar" danger onClick={() => setProdDelete(product)}>
                          <Trash2 className="h-4 w-4" />
                        </IconAction>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        )}
      </div>

      {/* --- Modal categoría ------------------------------------------------ */}
      <Modal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        title={catEditing ? 'Editar categoría' : 'Nueva categoría'}
        size="sm"
        busy={catSaving}
        footer={
          <>
            <Button variant="quiet" onClick={() => setCatOpen(false)} disabled={catSaving}>
              Cancelar
            </Button>
            <Button onClick={saveCategory} loading={catSaving}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nombre" error={catErrors.name} required>
            <Input
              value={catForm.name}
              onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Cervezas"
              autoFocus
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Ícono" hint="Un emoji">
              <Input
                value={catForm.icon}
                onChange={(e) => setCatForm((f) => ({ ...f, icon: e.target.value }))}
                placeholder="🍺"
                maxLength={4}
              />
            </Field>
            <Field label="Estación" hint="A dónde va la comanda">
              <Select
                value={catForm.station}
                onChange={(e) =>
                  setCatForm((f) => ({ ...f, station: e.target.value as Station }))
                }
              >
                <option value="BAR">Barra</option>
                <option value="KITCHEN">Cocina</option>
              </Select>
            </Field>
          </div>

          <Field label="Descripción">
            <Textarea
              value={catForm.description}
              onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              maxLength={400}
            />
          </Field>

          <div className="flex items-center justify-between rounded-xl border border-ink-line p-4">
            <div>
              <p className="text-sm text-bone">Visible</p>
              <p className="mt-0.5 text-xs text-bone-dim">Se muestra en la carta pública.</p>
            </div>
            <Switch
              checked={catForm.active}
              onChange={(v) => setCatForm((f) => ({ ...f, active: v }))}
              label="Categoría visible"
            />
          </div>
        </div>
      </Modal>

      {/* --- Modal producto ------------------------------------------------- */}
      <Modal
        open={prodOpen}
        onClose={() => setProdOpen(false)}
        title={prodEditing ? 'Editar producto' : 'Nuevo producto'}
        size="lg"
        busy={prodSaving}
        footer={
          <>
            <Button variant="quiet" onClick={() => setProdOpen(false)} disabled={prodSaving}>
              Cancelar
            </Button>
            <Button onClick={saveProduct} loading={prodSaving}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="space-y-4">
            <Field label="Nombre" error={prodErrors.name} required>
              <Input
                value={prodForm.name}
                onChange={(e) => setProdForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Hamburguesa BARZUO"
                autoFocus
              />
            </Field>

            <Field label="Descripción" error={prodErrors.description}>
              <Textarea
                value={prodForm.description}
                onChange={(e) => setProdForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
                maxLength={1200}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Precio" error={prodErrors.price} required>
                <Input
                  type="number"
                  min={0}
                  value={prodForm.price}
                  onChange={(e) => setProdForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="590"
                />
              </Field>
              <Field label="Categoría" error={prodErrors.categoryId} required>
                <Select
                  value={prodForm.categoryId}
                  onChange={(e) => setProdForm((f) => ({ ...f, categoryId: e.target.value }))}
                >
                  <option value="">Elegí…</option>
                  {catList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Estación" hint="Por defecto usa la de la categoría">
                <Select
                  value={prodForm.station}
                  onChange={(e) =>
                    setProdForm((f) => ({ ...f, station: e.target.value as '' | Station }))
                  }
                >
                  <option value="">Heredar</option>
                  <option value="KITCHEN">Cocina</option>
                  <option value="BAR">Barra</option>
                </Select>
              </Field>
              <Field label="Prep. (min)" hint="Referencia para el KDS">
                <Input
                  type="number"
                  min={0}
                  value={prodForm.prepMinutes}
                  onChange={(e) => setProdForm((f) => ({ ...f, prepMinutes: e.target.value }))}
                />
              </Field>
              <Field label="Alérgenos">
                <Input
                  value={prodForm.allergens}
                  onChange={(e) => setProdForm((f) => ({ ...f, allergens: e.target.value }))}
                  placeholder="Gluten, lactosa"
                />
              </Field>
            </div>
          </div>

          <div className="space-y-4">
            <ImageUploader
              value={prodForm.imageUrl}
              onChange={(url) => setProdForm((f) => ({ ...f, imageUrl: url }))}
              label="Foto"
              aspect="square"
            />

            {[
              { key: 'available' as const, label: 'Disponible', hint: 'Se puede vender ahora' },
              { key: 'featured' as const, label: 'Destacado', hint: 'Aparece en la home' },
              { key: 'publicVisible' as const, label: 'Visible en la web', hint: 'Mostrar en la carta pública' },
            ].map(({ key, label, hint }) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 rounded-xl border border-ink-line p-3.5"
              >
                <div>
                  <p className="text-sm text-bone">{label}</p>
                  <p className="mt-0.5 text-[11px] text-bone-dim">{hint}</p>
                </div>
                <Switch
                  checked={prodForm[key]}
                  onChange={(v) => setProdForm((f) => ({ ...f, [key]: v }))}
                  label={label}
                />
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(catDelete)}
        title="Eliminar categoría"
        message={`¿Eliminar "${catDelete?.name}"? Sólo se puede si no tiene productos asociados.`}
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setCatDelete(null)}
        onConfirm={removeCategory}
      />

      <ConfirmDialog
        open={Boolean(prodDelete)}
        title="Eliminar producto"
        message={`¿Eliminar "${prodDelete?.name}"? Si ya se vendió, se archivará en lugar de borrarse para conservar el histórico.`}
        confirmLabel="Eliminar"
        destructive
        loading={deleting}
        onCancel={() => setProdDelete(null)}
        onConfirm={removeProduct}
      />
    </>
  );
}
