'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { MapFallback } from './MapFallback';
import 'mapbox-gl/dist/mapbox-gl.css';

export interface MapboxMapProps {
  token: string;
  lat: number;
  lng: number;
  address: string;
  city: string;
  /** Enlace de respaldo mostrado si el mapa no puede cargarse */
  mapsLink: string;
  zoom?: number;
}

/**
 * Mapa de Mapbox GL con el estilo nocturno del sitio.
 *
 * Este módulo (incluida la librería, ~800 kB) se carga bajo demanda desde
 * LocationSection, sólo cuando la sección de ubicación se acerca al viewport.
 *
 * Si el token es inválido, la red falla o el navegador no soporta WebGL, se
 * muestra una tarjeta de ubicación propia: la dirección y el botón para llegar
 * nunca dependen de un servicio externo.
 */
export default function MapboxMap({
  token,
  lat,
  lng,
  address,
  city,
  mapsLink,
  zoom = 15.4,
}: MapboxMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: mapboxgl.Map | undefined;
    let cancelled = false;

    // Si el proveedor no responde, no dejamos el esqueleto girando para siempre.
    const timeout = setTimeout(() => {
      if (!cancelled) setState((s) => (s === 'loading' ? 'unavailable' : s));
    }, 12_000);

    try {
      // En navegadores sin WebGL, mapbox-gl v3 lanza al construir el mapa y lo
      // recoge el catch de abajo; esta comprobación cubre versiones que aún
      // exponen supported().
      if (typeof mapboxgl.supported === 'function' && !mapboxgl.supported()) {
        clearTimeout(timeout);
        setState('unavailable');
        return;
      }

      mapboxgl.accessToken = token;

      map = new mapboxgl.Map({
        container,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: [lng, lat],
        zoom,
        // Evita que el scroll de la página quede atrapado dentro del mapa.
        cooperativeGestures: true,
        antialias: true,
      });

      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

      // Marcador con la identidad de BARZUO en lugar del pin por defecto.
      const element = document.createElement('div');
      element.className = 'barzuo-marker';
      element.setAttribute('aria-label', `BARZUO — ${address}`);

      const pulse = document.createElement('span');
      pulse.className = 'barzuo-marker__pulse';
      const dot = document.createElement('span');
      dot.className = 'barzuo-marker__dot';
      dot.textContent = 'Z';
      element.append(pulse, dot);

      const popup = new mapboxgl.Popup({ offset: 26, closeButton: false }).setText(
        `BARZUO Restobar · ${address}, ${city}`,
      );

      new mapboxgl.Marker({ element, anchor: 'center' })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map);

      map.on('load', () => {
        if (!cancelled) setState('ready');
      });

      map.on('error', (event) => {
        console.error('[mapbox] error del mapa:', event.error ?? event);
        if (cancelled) return;
        // Sólo es fatal si el mapa nunca llegó a cargar (token inválido, cuota
        // agotada, sin red). Un tile suelto que falla después no debe tumbar
        // un mapa que ya se está mostrando.
        setState((s) => (s === 'ready' ? s : 'unavailable'));
      });
    } catch (error) {
      console.error('[mapbox] fallo al inicializar:', error);
      setState('unavailable');
    }

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      map?.remove();
    };
  }, [token, lat, lng, zoom, address, city]);

  return (
    <>
      <div
        ref={containerRef}
        aria-label={`Mapa de ubicación de BARZUO en ${address}`}
        role="application"
        className={`h-full w-full transition-opacity duration-700 ${
          state === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {state === 'loading' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink-soft">
          <div className="skeleton h-full w-full rounded-none" />
          <span className="absolute font-cond text-xs uppercase tracking-[0.24em] text-bone-dim">
            Cargando mapa…
          </span>
        </div>
      )}

      {state === 'unavailable' && <MapFallback address={address} city={city} mapsLink={mapsLink} />}
    </>
  );
}
