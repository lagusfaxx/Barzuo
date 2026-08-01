'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Navigation, Phone, Mail, Clock, Instagram, Facebook, MessageCircle } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from './SectionHeading';
import { MapFallback } from './MapFallback';

/**
 * Mapbox pesa ~800 kB: se carga en un chunk aparte y sólo cuando la sección de
 * ubicación se acerca al viewport, para no penalizar la carga de la home.
 */
const MapboxMap = dynamic(() => import('./MapboxMap'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center bg-ink-soft">
      <div className="skeleton h-full w-full rounded-none" />
      <span className="absolute font-cond text-xs uppercase tracking-[0.24em] text-bone-dim">
        Cargando mapa…
      </span>
    </div>
  ),
});

interface LocationProps {
  address: string;
  city: string;
  phone: string;
  email: string;
  lat: string;
  lng: string;
  hours: string[];
  socials: { instagram: string; facebook: string; whatsapp: string };
  mapsLink: string;
  directionsLink: string;
  /** Token público de Mapbox; si falta, el mapa cae en la tarjeta de ubicación */
  mapboxToken: string | null;
}

export function LocationSection(props: LocationProps) {
  const mapSlotRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);

  const lat = Number(props.lat);
  const lng = Number(props.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const canRenderMap = Boolean(props.mapboxToken) && hasCoords;

  useEffect(() => {
    const node = mapSlotRef.current;
    if (!node || nearViewport) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [nearViewport]);

  return (
    <section id="ubicacion" className="relative scroll-mt-24 py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          eyebrow="Dónde estamos"
          title="Te esperamos acá"
          description="A pasos de Av. Italia, con estacionamiento en la zona y transporte público a una cuadra."
        />

        <div className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Reveal className="order-2 lg:order-1">
            <div
              ref={mapSlotRef}
              className="relative h-[380px] overflow-hidden rounded-2xl border border-ink-line sm:h-[460px]"
            >
              {canRenderMap && nearViewport ? (
                <MapboxMap
                  token={props.mapboxToken!}
                  lat={lat}
                  lng={lng}
                  address={props.address}
                  city={props.city}
                  mapsLink={props.mapsLink}
                />
              ) : (
                // Sin token configurado mostramos directamente la tarjeta, sin
                // descargar la librería del mapa.
                <MapFallback
                  address={props.address}
                  city={props.city}
                  mapsLink={props.mapsLink}
                />
              )}

              {/* Salida garantizada: aunque el mapa no cargue, se puede llegar. */}
              <a
                href={props.mapsLink}
                target="_blank"
                rel="noreferrer noopener"
                className="absolute bottom-4 right-4 z-20 rounded-full bg-ink/90 px-4 py-2 font-cond text-xs uppercase tracking-[0.16em] text-bone backdrop-blur transition-colors hover:bg-blood"
              >
                Abrir en Google Maps
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="order-1 lg:order-2">
            <div className="surface grain relative h-full overflow-hidden p-7 sm:p-9">
              <address className="not-italic">
                <p className="eyebrow">Dirección</p>
                <p className="mt-3 flex gap-3 font-display text-2xl leading-snug text-bone">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-blood-500" aria-hidden />
                  <span>
                    {props.address}
                    <span className="mt-1 block text-base text-bone-muted">{props.city}</span>
                  </span>
                </p>
              </address>

              <a
                href={props.directionsLink}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-primary mt-6 w-full"
              >
                <Navigation className="h-4 w-4" /> Cómo llegar
              </a>

              <div className="hairline my-7" />

              <p className="eyebrow">Horarios</p>
              <ul className="mt-3 space-y-2 text-sm text-bone-muted">
                {props.hours.map((h) => (
                  <li key={h} className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blood-400" aria-hidden />
                    {h}
                  </li>
                ))}
              </ul>

              <div className="hairline my-7" />

              <p className="eyebrow">Contacto</p>
              <ul className="mt-3 space-y-3 text-sm">
                <li>
                  <a
                    href={`tel:${props.phone.replace(/\s/g, '')}`}
                    className="flex items-center gap-2.5 text-bone-muted transition-colors hover:text-bone"
                  >
                    <Phone className="h-4 w-4 text-blood-400" aria-hidden />
                    {props.phone}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${props.email}`}
                    className="flex items-center gap-2.5 text-bone-muted transition-colors hover:text-bone"
                  >
                    <Mail className="h-4 w-4 text-blood-400" aria-hidden />
                    {props.email}
                  </a>
                </li>
              </ul>

              <div className="mt-7 flex gap-3">
                {[
                  { href: props.socials.instagram, Icon: Instagram, label: 'Instagram' },
                  { href: props.socials.facebook, Icon: Facebook, label: 'Facebook' },
                  { href: props.socials.whatsapp, Icon: MessageCircle, label: 'WhatsApp' },
                ].map(({ href, Icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex-1 rounded-xl border border-ink-line py-3 text-center text-bone-muted transition-all hover:border-blood-600 hover:bg-blood-900/20 hover:text-bone"
                  >
                    <Icon className="mx-auto h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
