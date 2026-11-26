import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/AppShell";
import { EmptyState, formatDistance, formatDuration } from "@/components/Charts";
import { DeleteSegmentButton } from "@/components/DeleteSegmentButton";
import { TrophyIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { getLeaderboard, getSegment } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Segment",
  description: "A route segment and its derived leaderboard.",
};

export default async function SegmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connectDB();
  const [segment, viewer] = await Promise.all([getSegment(id), getViewer()]);
  if (!segment) notFound();
  const leaderboard = await getLeaderboard(id, 20);
  const isCreator = Boolean(viewer && viewer.id === segment.creator.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">{segment.surface} · local segment</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{segment.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {segment.description || "No description for this segment."}
          </p>
          <p className="mt-2 text-xs text-muted">
            Defined by {segment.creator.name} · {formatDistance(segment.distanceM)} between markers
          </p>
        </div>
        {isCreator && <DeleteSegmentButton id={segment.id} />}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Match radius", value: `${segment.radiusM} m` },
          { label: "Attempts", value: String(segment.attemptCount) },
          { label: "Best time", value: segment.bestTimeS === null ? "—" : formatDuration(segment.bestTimeS) },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-mist bg-card p-4">
            <p className="text-[11px] tracking-wide text-muted uppercase">{item.label}</p>
            <p className="num mt-2 text-2xl font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-mist bg-card">
        <div className="border-b border-mist px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Start and finish</h2>
          <p className="text-xs text-muted">GPS coordinates used to match public activities.</p>
        </div>
        <div className="topo grid gap-4 p-5 sm:grid-cols-[1fr_260px]">
          <svg viewBox="0 0 480 180" className="h-44 w-full" role="img" aria-label="Segment start and finish markers">
            <path d="M40 140 C140 120 180 40 280 70 S400 130 440 46" fill="none" stroke="#12624f" strokeWidth="2" strokeDasharray="5 5" />
            <circle cx="40" cy="140" r="7" fill="#12624f" />
            <circle cx="440" cy="46" r="7" fill="#bd5730" />
            <text x="22" y="165" className="fill-muted text-[11px]">START</text>
            <text x="410" y="30" className="fill-muted text-[11px]">FINISH</text>
          </svg>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-[11px] tracking-wide text-muted uppercase">Start</dt>
              <dd className="num text-ink">{segment.start.lat.toFixed(4)}, {segment.start.lon.toFixed(4)}</dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-wide text-muted uppercase">Finish</dt>
              <dd className="num text-ink">{segment.end.lat.toFixed(4)}, {segment.end.lon.toFixed(4)}</dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-wide text-muted uppercase">Matching rule</dt>
              <dd className="text-muted">Public activities whose endpoints fall within {segment.radiusM} m.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="rounded-xl border border-mist bg-card p-5">
        <div className="flex items-center gap-2">
          <TrophyIcon className="h-5 w-5 text-clay" />
          <h2 className="text-base font-semibold text-ink">Leaderboard</h2>
        </div>
        <p className="text-xs text-muted">Ties share a rank. Private and follower-only activities never appear here.</p>
        {leaderboard.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No matching activity yet"
              body="No public activity has started and finished inside this segment's radius. Log one that does and the leaderboard fills itself in."
              action={<Link href="/activities/new" className="inline-block rounded-md bg-pine px-4 py-2 text-sm font-semibold text-white">Log an activity</Link>}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] tracking-wide text-muted uppercase">
                <tr><th className="pb-2">#</th><th className="pb-2">Athlete</th><th className="pb-2">Activity</th><th className="pb-2">Date</th><th className="pb-2 text-right">Time</th></tr>
              </thead>
              <tbody className="divide-y divide-mist">
                {leaderboard.map((entry) => (
                  <tr key={`${entry.activityId}-${entry.rank}`}>
                    <td className="num py-3 font-semibold text-clay">{entry.rank}</td>
                    <td className="py-3">
                      <Link href={`/athletes/${entry.athlete.id}`} className="flex items-center gap-2 hover:text-pine">
                        <Avatar hue={entry.athlete.avatarHue} name={entry.athlete.name} size="sm" />
                        <span className="font-medium text-ink">{entry.athlete.name}</span>
                      </Link>
                    </td>
                    <td className="py-3"><Link href={`/activities/${entry.activityId}`} className="text-muted hover:text-pine">{entry.activityTitle}</Link></td>
                    <td className="py-3 text-muted">{formatDay(entry.date)}</td>
                    <td className="num py-3 text-right font-semibold text-ink">{formatDuration(entry.timeS)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
