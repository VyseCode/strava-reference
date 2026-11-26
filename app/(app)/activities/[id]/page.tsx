import type { Metadata } from "next";
import { Types } from "mongoose";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/AppShell";
import { AreaChart, EmptyState, formatDistance, formatDuration, formatPace } from "@/components/Charts";
import { ClockIcon, ElevationIcon, FlameIcon, KudosIcon, CommentIcon, PaceIcon } from "@/components/Icons";
import { DeleteActivityButton } from "@/components/DeleteActivityButton";
import { EngagementPanel } from "@/components/EngagementPanel";
import { getMapAdapter } from "@/lib/adapters/map";
import { connectDB } from "@/lib/db";
import { formatDay, formatClock } from "@/lib/format";
import { getViewer } from "@/lib/viewer";
import { getActivityDetail, getComments, getKudos, viewerKudos } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Activity",
  description: "The full record of a training session.",
};

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connectDB();
  const viewer = await getViewer();
  const activity = await getActivityDetail(id, viewer?.id ?? "");
  if (!activity) notFound();
  const [kudos, comments, liked] = await Promise.all([
    getKudos(id),
    getComments(id, viewer?.id ?? ""),
    viewerKudos([new Types.ObjectId(id)], viewer?.id ?? ""),
  ]);

  const isOwner = Boolean(viewer && viewer.id === activity.athlete.id);
  const route = getMapAdapter().renderRoute(
    activity.points.map((point) => ({ lat: point.lat, lon: point.lon })),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">
            {activity.type} · {activity.privacy}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {activity.title}
          </h1>
          <div className="mt-3 flex items-center gap-3">
            <Link href={`/athletes/${activity.athlete.id}`} className="flex items-center gap-2 text-sm hover:text-pine">
              <Avatar hue={activity.athlete.avatarHue} name={activity.athlete.name} size="sm" />
              <span className="font-medium text-ink">{activity.athlete.name}</span>
            </Link>
            <span className="text-sm text-muted">
              {formatDay(activity.startDate)} · {formatClock(activity.startDate)} UTC
            </span>
          </div>
        </div>
        {isOwner && <DeleteActivityButton id={activity.id} />}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {[
          { icon: <ClockIcon className="h-5 w-5" />, label: "Time", value: formatDuration(activity.durationS) },
          { icon: <ElevationIcon className="h-5 w-5" />, label: "Elevation", value: `${Math.round(activity.elevationM)} m` },
          { icon: <PaceIcon className="h-5 w-5" />, label: "Avg pace", value: formatPace(activity.avgPaceSecPerKm) },
          { icon: <FlameIcon className="h-5 w-5" />, label: "Calories", value: `${activity.calories} kcal` },
          { icon: <KudosIcon className="h-5 w-5" />, label: "Kudos", value: `${activity.kudosCount} · ${activity.commentsCount} notes` },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-mist bg-card p-4">
            <span className="text-pine">{item.icon}</span>
            <p className="num mt-2 text-xl font-semibold text-ink">{item.value}</p>
            <p className="text-[11px] tracking-wide text-muted uppercase">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-mist bg-card">
          <div className="flex items-center justify-between border-b border-mist px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">The route</h2>
              <p className="text-xs text-muted">
                {route.hasRoute ? `${activity.points.length} recorded track points` : "Manually entered activity"}
              </p>
            </div>
            <span className="num text-2xl font-semibold text-pine">{formatDistance(activity.distanceM)}</span>
          </div>
          {route.hasRoute ? (
            <div className="topo p-4">
              <svg viewBox={route.viewBox} className="h-64 w-full" role="img" aria-label="Route traced from GPX track points">
                <path d={route.path} fill="none" stroke="#bd5730" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                {route.start && <circle cx={route.start.x} cy={route.start.y} r="6" fill="#12624f" stroke="white" strokeWidth="2" />}
                {route.end && <circle cx={route.end.x} cy={route.end.y} r="6" fill="#172521" stroke="white" strokeWidth="2" />}
              </svg>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No GPS track for this entry"
                body="Manual entries can still include route endpoints. Upload a GPX file to get a full route, splits and an elevation profile."
                action={<Link href="/activities/new" className="inline-block rounded-md bg-pine px-4 py-2 text-sm font-semibold text-white">Import a GPX file</Link>}
              />
            </div>
          )}
          {activity.elevation.length > 0 && (
            <div className="border-t border-mist px-5 py-4">
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Elevation profile</p>
              <AreaChart values={activity.elevation} />
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className="rounded-xl border border-mist bg-card p-5">
            <h2 className="text-base font-semibold text-ink">Notes</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {activity.description || "No notes were added to this activity."}
            </p>
            <div className="mt-5 flex gap-5 border-t border-mist pt-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><KudosIcon className="h-4 w-4 text-clay" /> <span className="num">{activity.kudosCount}</span> kudos</span>
              <span className="flex items-center gap-1.5"><CommentIcon className="h-4 w-4 text-pine" /> <span className="num">{activity.commentsCount}</span> comments</span>
            </div>
          </section>

          <section className="rounded-xl border border-mist bg-card p-5">
            <h2 className="text-base font-semibold text-ink">Kilometre splits</h2>
            {activity.splits.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Splits appear when a GPX track is attached.</p>
            ) : (
              <div className="mt-3 max-h-72 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card text-left text-[11px] tracking-wide text-muted uppercase">
                    <tr><th className="pb-2">Km</th><th className="pb-2">Split</th><th className="pb-2">Pace</th><th className="pb-2 text-right">Gain</th></tr>
                  </thead>
                  <tbody className="divide-y divide-mist">
                    {activity.splits.map((split) => (
                      <tr key={split.km}>
                        <td className="num py-2 font-semibold text-ink">{split.km}</td>
                        <td className="num py-2 text-ink">{formatDuration(split.seconds)}</td>
                        <td className="num py-2 text-muted">{formatPace(split.pace)}</td>
                        <td className="num py-2 text-right text-muted">{Math.round(split.gainM)} m</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>

      <EngagementPanel
        activityId={activity.id}
        signedIn={Boolean(viewer)}
        viewerId={viewer?.id ?? ""}
        initialKudos={kudos}
        initialComments={comments}
        initialLiked={liked.has(id)}
        initialKudosCount={activity.kudosCount}
      />
    </div>
  );
}
