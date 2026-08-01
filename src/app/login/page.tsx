import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { homeRouteForRole } from '@/lib/rbac';
import { Logo } from '@/components/brand/Logo';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Acceso del personal',
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  if (user) redirect(homeRouteForRole(user.role));

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-16">
      <div className="absolute inset-0">
        <img src="/demo/hero.svg" alt="" aria-hidden className="h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/85 via-ink/92 to-ink" />
        <div aria-hidden className="absolute inset-0 bg-grain opacity-[0.05] mix-blend-overlay" />
      </div>

      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 font-cond text-xs uppercase tracking-[0.2em] text-bone-muted transition-colors hover:text-bone"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver al sitio
        </Link>

        <div className="surface p-8 shadow-card sm:p-10">
          <Logo className="mx-auto w-full max-w-[18rem]" />
          <p className="mt-8 text-center font-cond text-xs uppercase tracking-[0.28em] text-bone-dim">
            Acceso del personal
          </p>

          <LoginForm nextPath={params.next} />
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-bone-dim">
          Cada rol accede únicamente a su pantalla: salón, cocina, barra o administración.
        </p>
      </div>
    </div>
  );
}
