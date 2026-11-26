import type { Metadata } from "next";
import Link from "next/link";
import { ActivityCard } from "@/components/ActivityCard";
import { Avatar } from "@/components/AppShell";
import { EmptyState, formatDistance } from "@/components/Charts";
import { SearchIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { searchAll } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Search",
  description: "Find athletes, activities and segments.",
};

const tabs = [
  { value: "all", label: "Everything" },
  { value: "athletes", label: "Athletes" },
  { value: "activities", label: "Activities" },
  { value: "segments", label: "Segments" },
] as const;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = first(params.q)?.trim() ?? "";
  const tab = tabs.find((item) => item.value === first(params.type))?.value ?? "all";
  await connectDB();
  const viewer = await getViewer();
  const results = q ? await searchAll(q, viewer?.id ?? "", 12) : null;

  const tabHref = (value: string) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (value !== "all") query.set("type", value);
    return `/search?${query.toString()}`;
  };

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Find your way</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Search Waypoint</h1>
      </header>

      <form action="/search" method="get" className="flex items-center gap-2 rounded-xl border border-mist bg-card p-2">
        <SearchIcon className="ml-3 h-5 w-5 text-muted" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Athlete, activity or segment"
          aria-label="Search query"
          className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
        />
        <button type="submit" className="rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark">
          Search
        </button>
      </form>

      <div className="mt-5 flex flex-wrap gap-2 border-b border-mist pb-3" role="tablist" aria-label="Search result types">
        {tabs.map((item) => (
          <Link
            key={item.value}
            href={tabHref(item.value)}
            role="tab"
            aria-selected={tab === item.value}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === item.value ? "bg-pine text-white" : "bg-card text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {!results ? (
        <div className="mt-6">
          <EmptyState
            title="Start with a word or a place"
            body="Search across athlete names, activity titles and segment names. Results respect the same privacy rules as the feed."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-7">
          {(tab === "all" || tab === "athletes") && (
            <section>
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Athletes</h2>
              {results.athletes.length === 0 ? (
                <p className="text-sm text-muted">No athletes matched “{q}”.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {results.athletes.map((athlete) => (
                    <li key={athlete.id}>
                      <Link href={`/athletes/${athlete.id}`} className="flex items-center gap-3 rounded-xl border border-mist bg-card p-4 hover:border-pine">
                        <Avatar hue={athlete.avatarHue} name={athlete.name} />
                        <span>
                          <span className="block text-sm font-semibold text-ink">{athlete.name}</span>
                          <span className="block text-xs text-muted">{athlete.location || "Waypoint athlete"}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {(tab === "all" || tab === "activities") && (
            <section>
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Activities</h2>
              {results.activities.length === 0 ? (
                <p className="text-sm text-muted">No visible activities matched “{q}”.</p>
              ) : (
                <div className="space-y-3">
                  {results.activities.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}
                </div>
              )}
            </section>
          )}

          {(tab === "all" || tab === "segments") && (
            <section>
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Segments</h2>
              {results.segments.length === 0 ? (
                <p className="text-sm text-muted">No segments matched “{q}”.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {results.segments.map((segment) => (
                    <li key={segment.id}>
                      <Link href={`/segments/${segment.id}`} className="block rounded-xl border border-mist bg-card p-4 hover:border-pine">
                        <span className="block text-sm font-semibold text-ink">{segment.name}</span>
                        <span className="num mt-1 block text-xs text-muted">
                          {formatDistance(segment.distanceM)} · {segment.attemptCount} attempts
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
