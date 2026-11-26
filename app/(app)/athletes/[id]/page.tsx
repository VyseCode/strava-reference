import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/AppShell";
import { EmptyState, formatDistance, formatDuration } from "@/components/Charts";
import { FollowButton } from "@/components/FollowButton";
import { CalendarIcon, ElevationIcon, FlameIcon, RouteIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { getActivities, getAthlete } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Athlete",
  description: "An athlete's Waypoint profile and training totals.",
};

export default async function AthletePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connectDB();
  const viewer = await getViewer();
  const athlete = await getAthlete(id, viewer?.id ?? "");
  if (!athlete) notFound();
  const activities = await getActivities({
    viewerId: viewer?.id ?? "",
    scope: "feed",
    athleteId: athlete.id,
    limit: 12,
  });

  return (
    <div className="space-y-5">
      <section className="topo overflow-hidden rounded-xl border border-mist bg-card">
        <div className="border-b border-mist px-6 py-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar hue={athlete.avatarHue} name={athlete.name} size="lg" />
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{athlete.name}</h1>
              <p className="mt-1 text-sm text-muted">
                {athlete.location || "Somewhere on the map"} · joined {formatDay(athlete.joinedAt)}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-5 text-sm">
              <span><strong className="num font-semibold text-ink">{athlete.stats.followers}</strong> <span className="text-muted">followers</span></span>
              <span><strong className="num font-semibold text-ink">{athlete.stats.following}</strong> <span className="text-muted">following</span></span>
              <FollowButton
                athleteId={athlete.id}
                initiallyFollowing={athlete.isFollowing}
                signedIn={Boolean(viewer)}
                isSelf={viewer?.id === athlete.id}
              />
            </div>
          </div>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-muted">
            {athlete.bio || "This athlete has not written a bio yet."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-px bg-mist sm:grid-cols-4">
          {[
            { icon: <RouteIcon className="h-4 w-4" />, label: "Activities", value: String(athlete.stats.activities) },
            { icon: <CalendarIcon className="h-4 w-4" />, label: "Distance", value: formatDistance(athlete.stats.distanceM) },
            { icon: <ElevationIcon className="h-4 w-4" />, label: "Elevation", value: `${Math.round(athlete.stats.elevationM)} m` },
            { icon: <FlameIcon className="h-4 w-4" />, label: "Moving time", value: formatDuration(athlete.stats.durationS) },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 bg-card px-5 py-4">
              <span className="text-pine">{item.icon}</span>
              <div>
                <p className="num text-lg font-semibold text-ink">{item.value}</p>
                <p className="text-[11px] tracking-wide text-muted uppercase">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-mist bg-card p-5">
        <h2 className="text-base font-semibold text-ink">Visible activities</h2>
        <p className="text-xs text-muted">Private entries stay hidden from everyone but their owner.</p>
        {activities.items.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No visible activities" body="When this athlete shares a session, it will appear here." />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-mist">
            {activities.items.map((activity) => (
              <li key={activity.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <Link href={`/activities/${activity.id}`} className="block truncate text-sm font-medium text-ink hover:text-pine">
                    {activity.title}
                  </Link>
                  <p className="text-xs text-muted">
                    {activity.type} · {formatDay(activity.startDate)} · {activity.privacy}
                  </p>
                </div>
                <span className="num shrink-0 text-sm font-semibold text-pine">{formatDistance(activity.distanceM)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
