export default function FrontendLoading() {
  return (
    <main aria-label="Loading page" aria-busy="true" className="mx-auto min-h-[60vh] max-w-7xl animate-pulse px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-3 w-32 rounded bg-emerald-100" />
      <div className="mt-4 h-9 max-w-xl rounded-lg bg-slate-200" />
      <div className="mt-3 h-4 max-w-md rounded bg-slate-100" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="overflow-hidden rounded-2xl border border-slate-100">
            <div className="aspect-[16/9] bg-slate-100" />
            <div className="space-y-3 p-4">
              <div className="h-3 w-24 rounded bg-emerald-100" />
              <div className="h-5 w-full rounded bg-slate-200" />
              <div className="h-4 w-4/5 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
