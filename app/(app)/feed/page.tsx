import type { Metadata } from "next";
import Link from "next/link";
import { ActivityCard } from "@/components/ActivityCard";
import { EmptyState } from "@/components/Charts";
import { FeedFilters } from "@/components/FeedFilters";
import { connectDB } from "@/lib/db";
import { getActivities } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import type { ActivityType } from "@/models/Activity";

export const metadata: Metadata = {
  title: "Activity feed",
  description: "Recent runs, rides and climbs from the Waypoint community.",
};

const types: ActivityType[] = ["Run", "Ride", "Walk", "Hike", "Swim", "Workout"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await connectDB();
  const viewer = await getViewer();
  const requestedScope = first(params.scope);
  const scope =
    viewer && (requestedScope === "mine" || requestedScope === "following")
      ? requestedScope
      : "feed";
  const typeParam = first(params.type);
  const sortParam = first(params.sort);
  const page = Math.min(Math.max(Number(first(params.page) ?? 1) || 1, 1), 100);
  const limit = 10;

  const result = await getActivities({
    viewerId: viewer?.id ?? "",
    scope,
    type: types.find((item) => item === typeParam),
    q: first(params.q),
    sort: sortParam === "distance" || sortParam === "duration" ? sortParam : "newest",
    limit,
    page,
  });

  const pages = Math.max(1, Math.ceil(result.total / limit));
  const pageLink = (next: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const single = first(value);
      if (single && key !== "page") query.set(key, single);
    }
    query.set("page", String(next));
    return `/feed?${query.toString()}`;
  };

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">The logbook</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Activity feed</h1>
        <p className="mt-1 text-sm text-muted">
          Public sessions, plus follower-only entries from athletes you follow.
        </p>
      </header>

      <FeedFilters signedIn={Boolean(viewer)} />

      {!viewer && (
        <p className="mt-4 rounded-md border border-mist bg-card px-4 py-3 text-sm text-muted">
          <Link href="/login" className="font-semibold text-pine underline underline-offset-4">Sign in</Link>{" "}
          to see follower-only activities and add your own.
        </p>
      )}

      <div className="mt-5 space-y-4">
        {result.items.length === 0 ? (
          <EmptyState
            title="No activities match these filters"
            body="Try a different discipline or clear the search. If you just started logging, your first entry will appear here."
            action={
              <Link href={viewer ? "/activities/new" : "/feed"} className="inline-block rounded-md bg-pine px-4 py-2 text-sm font-semibold text-white">
                {viewer ? "Log the first one" : "Show all activities"}
              </Link>
            }
          />
        ) : (
          result.items.map((activity) => <ActivityCard key={activity.id} activity={activity} />)
        )}
      </div>

      {result.total > limit && (
        <nav aria-label="Feed pagination" className="mt-6 flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={pageLink(page - 1)} className="rounded-md border border-mist bg-card px-4 py-2 text-sm font-medium text-ink hover:border-pine">
              ← Previous
            </Link>
          ) : (
            <span className="rounded-md border border-mist px-4 py-2 text-sm text-muted opacity-50">← Previous</span>
          )}
          <span className="num text-sm text-muted">Page {page} of {pages} · {result.total} activities</span>
          {page < pages ? (
            <Link href={pageLink(page + 1)} className="rounded-md border border-mist bg-card px-4 py-2 text-sm font-medium text-ink hover:border-pine">
              Next →
            </Link>
          ) : (
            <span className="rounded-md border border-mist px-4 py-2 text-sm text-muted opacity-50">Next →</span>
          )}
        </nav>
      )}
    </div>
  );
}
