/** Esqueleto de la carta mientras se consulta la base. */
export default function MenuLoading() {
  return (
    <>
      <header className="border-b border-ink-line pb-14 pt-36 sm:pt-44">
        <div className="container-x flex flex-col items-center gap-5">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-16 w-80" />
          <div className="skeleton h-4 w-full max-w-xl" />
        </div>
      </header>

      <div className="border-b border-ink-line py-4">
        <div className="container-x flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-9 w-28 rounded-full" />
          ))}
        </div>
      </div>

      <div className="container-x py-16">
        <div className="skeleton h-10 w-56" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex gap-4 rounded-2xl border border-ink-line p-4">
              <div className="skeleton h-24 w-24 shrink-0 sm:h-28 sm:w-28" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="skeleton h-5 w-2/3" />
                <div className="skeleton h-3.5 w-full" />
                <div className="skeleton h-3.5 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
