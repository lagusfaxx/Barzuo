import { MapPin } from 'lucide-react';

/**
 * Tarjeta de ubicación que reemplaza al mapa cuando no hay token configurado,
 * el proveedor no responde o el navegador no soporta WebGL.
 *
 * Vive en su propio archivo a propósito: si se exportara desde MapboxMap.tsx,
 * importarla arrastraría toda la librería de Mapbox al bundle inicial.
 */
export function MapFallback({
  address,
  city,
  mapsLink,
}: {
  address: string;
  city: string;
  mapsLink: string;
}) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-ink-raised via-ink-soft to-blood-900/30 px-8 text-center">
      <MapPin className="h-9 w-9 text-blood-500" aria-hidden />
      <p className="font-display text-2xl text-bone">{address}</p>
      <p className="text-sm text-bone-muted">{city}</p>
      <a href={mapsLink} target="_blank" rel="noreferrer noopener" className="btn-ghost mt-2">
        Ver en el mapa
      </a>
    </div>
  );
}
