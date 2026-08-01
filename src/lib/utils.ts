import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const currencyFormatter = new Intl.NumberFormat('es-UY', {
  style: 'currency',
  currency: 'UYU',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Precios en pesos uruguayos, sin decimales (uso real de carta de bar). */
export function formatMoney(value: number | string | { toString(): string } | null | undefined) {
  const n = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(n)) return currencyFormatter.format(0);
  return currencyFormatter.format(n);
}

export function toNumber(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

const dtf = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-UY', opts);

export const formatDateLong = (d: Date | string) =>
  dtf({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d));

export const formatDateShort = (d: Date | string) =>
  dtf({ day: '2-digit', month: 'short' }).format(new Date(d));

export const formatTime = (d: Date | string) =>
  dtf({ hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d));

export const formatDateTime = (d: Date | string) =>
  dtf({ day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(d),
  );

export const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const WEEKDAYS_ES_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** "hace 12 min" — usado en POS y KDS para el tiempo transcurrido. */
export function elapsedLabel(from: Date | string, now: Date = new Date()): string {
  const ms = now.getTime() - new Date(from).getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'recién';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function elapsedMinutes(from: Date | string, now: Date = new Date()): number {
  return Math.floor((now.getTime() - new Date(from).getTime()) / 60000);
}

/** Clave YYYY-MM-DD en hora local, para agrupar eventos por día. */
export function dateKey(d: Date | string): string {
  const date = new Date(d);
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${m}-${day}`;
}

/** Formato datetime-local para inputs de formulario. */
export function toDateTimeLocal(d: Date | string | null | undefined): string {
  if (!d) return '';
  const date = new Date(d);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}
