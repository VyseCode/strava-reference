import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, formatDistance, formatDuration } from "@/components/Charts";
import { MountainIcon, SearchIcon } from "@/components/Icons";
import { SegmentCreateForm } from "@/components/SegmentCreateForm";
import { connectDB } from "@/lib/db";
import { getViewer } from "@/lib/viewer";
import { getSegments } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Segments",
  description: "Local routes with leaderboards derived from matching activities.",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SegmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = first(params.q)?.trim() ?? "";
  const page = Math.min(Math.max(Number(first(params.page) ?? 1) || 1, 1), 100);
  await connectDB();
  const viewer = await getViewer();
  const result = await getSegments({ q, limit: 12, page });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Local terrain</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Segments</h1>
          <p className="mt-1 text-sm text-muted">
            A start, a finish, and a radius. Times come only from public activities that match both.
          </p>
        </div>
        {viewer && <SegmentCreateForm />}
      </header>

      <form action="/segments" method="get" className="mb-5 flex items-center gap-2 rounded-xl border border-mist bg-card p-2">
        <SearchIcon className="ml-3 h-5 w-5 text-muted" />
        <input type="search" name="q" defaultValue={q} placeholder="Find a segment" aria-label="Search segments" className="w-full bg-transparent px-2 py-2.5 text-sm outline-none" />
        <button type="submit" className="rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title={q ? "No segment by that name" : "No segments defined yet"}
          body={q ? "Try a shorter name or create a segment for this route." : "Define a start and finish to start a local leaderboard."}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {result.items.map((segment) => (
            <Link key={segment.id} href={`/segments/${segment.id}`} className="group rounded-xl border border-mist bg-card p-5 transition hover:border-pine">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-pine/10 text-pine">
                  <MountainIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink group-hover:text-pine">{segment.name}</h2>
                  <p className="num mt-1 text-xs text-muted">
                    {formatDistance(segment.distanceM)} · {segment.surface} · {segment.radiusM} m radius
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-6 border-t border-mist pt-3 text-xs text-muted">
                <span><strong className="num font-semibold text-ink">{segment.attemptCount}</strong> attempts</span>
                <span>
                  Best: <strong className="num font-semibold text-ink">
                    {segment.bestTimeS === null ? "—" : formatDuration(segment.bestTimeS)}
                  </strong>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      {result.total > 12 && <p className="num mt-5 text-sm text-muted">{result.total} segments · page {page}</p>}
    </div>
  );
}
