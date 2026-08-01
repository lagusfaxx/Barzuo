/** Esqueleto del detalle de evento. */
export default function EventLoading() {
  return (
    <div className="container-x grid gap-12 pb-20 pt-36 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
      <div className="order-2 space-y-6 lg:order-1">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton h-16 w-full max-w-lg" />
        <div className="skeleton h-5 w-64" />
        <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-20" />
          ))}
        </div>
        <div className="skeleton h-12 w-56 rounded-full" />
      </div>
      <div className="order-1 lg:order-2">
        <div className="skeleton mx-auto aspect-[3/4] w-full max-w-md lg:ml-auto lg:mr-0" />
      </div>
    </div>
  );
}
