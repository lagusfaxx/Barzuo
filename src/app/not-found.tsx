import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export const metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div aria-hidden className="absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood-900/25 blur-[130px]" />
        <div className="absolute inset-0 bg-grain opacity-[0.05] mix-blend-overlay" />
      </div>

      <div className="relative">
        <Logo className="mx-auto w-[min(80vw,20rem)]" />
        <p className="eyebrow mt-10">Error 404</p>
        <h1 className="display-lg mt-4">Esta noche no existe</h1>
        <p className="mx-auto mt-5 max-w-md text-balance text-bone-muted">
          La página que buscabas no está o cambió de lugar. Probá con la cartelera o volvé al
          inicio.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn-primary">
            Volver al inicio
          </Link>
          <Link href="/eventos" className="btn-ghost">
            Ver cartelera
          </Link>
        </div>
      </div>
    </div>
  );
}
