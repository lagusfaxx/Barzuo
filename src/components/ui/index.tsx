'use client';

import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, AlertTriangle, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Botón                                                                      */
/* -------------------------------------------------------------------------- */

type ButtonVariant = 'primary' | 'ghost' | 'quiet' | 'danger' | 'gold';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-blood text-bone hover:bg-blood-500 shadow-glow-sm hover:shadow-glow',
  ghost: 'border border-ink-line text-bone hover:border-blood-600 hover:bg-blood-900/20',
  quiet: 'text-bone-muted hover:text-bone hover:bg-white/5',
  danger: 'bg-blood-800 text-bone hover:bg-blood-700',
  gold: 'bg-gold text-ink hover:bg-gold/90 font-semibold',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, icon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex touch-target select-none items-center justify-center gap-2 rounded-full',
        'font-cond uppercase tracking-[0.16em] transition-all duration-200 active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

/* -------------------------------------------------------------------------- */
/* Campos de formulario                                                       */
/* -------------------------------------------------------------------------- */

interface FieldWrapProps {
  label?: string;
  error?: string | string[] | null;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, required, className, children }: FieldWrapProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <label className={cn('block', className)}>
      {label && (
        <span className="field-label">
          {label}
          {required && <span className="ml-1 text-blood-400">*</span>}
        </span>
      )}
      {children}
      {hint && !message && <span className="mt-1.5 block text-xs text-bone-dim">{hint}</span>}
      {message && (
        <span className="field-error" role="alert">
          {message}
        </span>
      )}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn('field', invalid && 'border-blood-600', className)}
        {...props}
      />
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn('field min-h-[110px] resize-y', className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn('field appearance-none pr-10', className)} {...props}>
        {children}
      </select>
    );
  },
);

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-40',
        checked ? 'border-blood-600 bg-blood' : 'border-ink-line bg-ink-raised',
      )}
    >
      <span
        className={cn(
          'ml-0.5 h-4.5 w-4.5 rounded-full bg-bone transition-transform duration-200',
          'h-[18px] w-[18px]',
          checked ? 'translate-x-[20px]' : 'translate-x-0',
        )}
      />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Indicadores                                                                */
/* -------------------------------------------------------------------------- */

type BadgeTone = 'neutral' | 'red' | 'green' | 'amber' | 'blue' | 'gold' | 'violet';

const TONES: Record<BadgeTone, string> = {
  neutral: 'border-ink-line bg-white/5 text-bone-muted',
  red: 'border-blood-700/60 bg-blood-900/40 text-blood-200',
  green: 'border-emerald-800/60 bg-emerald-950/50 text-emerald-300',
  amber: 'border-amber-800/60 bg-amber-950/50 text-amber-300',
  blue: 'border-sky-800/60 bg-sky-950/50 text-sky-300',
  gold: 'border-gold/40 bg-gold/10 text-gold',
  violet: 'border-violet-800/60 bg-violet-950/50 text-violet-300',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
  pulse,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5',
        'font-cond text-[11px] uppercase tracking-[0.14em]',
        TONES[tone],
        pulse && 'animate-pulse-ring',
        className,
      )}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Estados: carga, vacío, error                                               */
/* -------------------------------------------------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed',
        'border-ink-line px-6 py-14 text-center',
        className,
      )}
    >
      <div className="text-bone-dim">{icon ?? <Inbox className="h-8 w-8" aria-hidden />}</div>
      <p className="font-display text-xl text-bone">{title}</p>
      {description && <p className="max-w-sm text-sm text-bone-muted">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'Algo salió mal',
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-blood-800/50',
        'bg-blood-900/10 px-6 py-12 text-center',
        className,
      )}
    >
      <AlertTriangle className="h-8 w-8 text-blood-400" aria-hidden />
      <p className="font-display text-xl text-bone">{title}</p>
      {description && <p className="max-w-md text-sm text-bone-muted">{description}</p>}
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2 className={cn('h-5 w-5 animate-spin text-blood-400', className)} aria-label="Cargando" />
  );
}
