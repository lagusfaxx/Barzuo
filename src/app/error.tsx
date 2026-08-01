'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

/** Frontera de error de toda la aplicación. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[app] error no controlado:', error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo className="mx-auto w-[min(70vw,16rem)]" />
      <AlertTriangle className="mt-10 h-9 w-9 text-blood-500" aria-hidden />
      <h1 className="display-md mt-5">Algo se cortó</h1>
      <p className="mx-auto mt-4 max-w-md text-balance text-bone-muted">
        Tuvimos un problema al mostrar esta página. Podés reintentar; si sigue pasando, avisanos.
      </p>
      {error.digest && (
        <p className="mt-3 font-cond text-xs uppercase tracking-[0.16em] text-bone-dim">
          Referencia: {error.digest}
        </p>
      )}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="h-4 w-4" /> Reintentar
        </button>
        <Link href="/" className="btn-ghost">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
