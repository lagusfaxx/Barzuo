import type { Metadata, Viewport } from 'next';
import { fontVariables } from '@/lib/fonts';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'BARZUO · Restobar, tributos y música en vivo',
    template: '%s · BARZUO',
  },
  description:
    'BARZUO Restobar en Montevideo: cartelera de tributos, bandas en vivo y DJ sets, cocina de bar y coctelería de autor. Av. Presidente José Batlle y Ordóñez 3714.',
  keywords: ['BARZUO', 'restobar', 'Montevideo', 'tributos', 'música en vivo', 'bar', 'eventos'],
  openGraph: {
    type: 'website',
    locale: 'es_UY',
    siteName: 'BARZUO',
    title: 'BARZUO · Restobar, tributos y música en vivo',
    description:
      'Cartelera de tributos y shows en vivo, cocina de bar y coctelería de autor en Montevideo.',
    images: [{ url: '/demo/hero.svg', width: 1200, height: 800, alt: 'BARZUO Restobar' }],
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/icon.svg',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#070707',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-UY" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh bg-ink text-bone">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
