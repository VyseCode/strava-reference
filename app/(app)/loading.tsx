export default function Loading() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading">
      <div className="h-7 w-48 animate-pulse rounded bg-mist" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-xl border border-mist bg-card" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-mist bg-card" />
    </div>
  );
}
