'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { Button, Field, Input } from '@/components/ui';
import { api, ApiClientError } from '@/lib/client';

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Validación en cliente; el backend vuelve a validar de todos modos.
    if (!email.trim() || !password) {
      setError('Completá email y contraseña');
      return;
    }

    setLoading(true);
    try {
      const { redirectTo } = await api.post<{ redirectTo: string }>('/api/auth/login', {
        email,
        password,
      });
      // Sólo aceptamos rutas internas para evitar redirecciones abiertas.
      const target = nextPath?.startsWith('/') && !nextPath.startsWith('//') ? nextPath : redirectTo;
      router.replace(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFieldErrors(err.details ?? {});
      } else {
        setError('No pudimos conectar con el servidor. Revisá tu conexión.');
      }
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
      <Field label="Email" error={fieldErrors.email} required>
        <Input
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@barzuo.uy"
          autoFocus
          invalid={Boolean(fieldErrors.email)}
        />
      </Field>

      <Field label="Contraseña" error={fieldErrors.password} required>
        <Input
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          invalid={Boolean(fieldErrors.password)}
        />
      </Field>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-blood-700/60 bg-blood-900/25 px-4 py-3 text-sm text-blood-200"
        >
          {error}
        </p>
      )}

      <Button type="submit" loading={loading} className="w-full" size="lg" icon={<LogIn className="h-4 w-4" />}>
        Entrar
      </Button>
    </form>
  );
}
