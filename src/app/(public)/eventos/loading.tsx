import { EventCardSkeleton } from '@/components/public/EventCard';

/** Esqueleto de la cartelera mientras se consulta la base. */
export default function EventsLoading() {
  return (
    <>
      <header className="border-b border-ink-line pb-16 pt-36 sm:pt-44">
        <div className="container-x flex flex-col items-center gap-5">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-16 w-72" />
          <div className="skeleton h-4 w-full max-w-xl" />
        </div>
      </header>

      <section className="py-16 sm:py-20">
        <div className="container-x grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="skeleton h-[430px]" />
          <div className="skeleton h-[430px]" />
        </div>
      </section>

      <section className="border-t border-ink-line py-20">
        <div className="container-x">
          <div className="skeleton h-10 w-64" />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
