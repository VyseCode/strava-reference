import Link from "next/link";
import { Avatar } from "@/components/AppShell";
import { formatDistance, formatDuration, formatPace } from "@/components/Charts";
import { ClockIcon, CommentIcon, ElevationIcon, KudosIcon, LockIcon, RouteIcon } from "@/components/Icons";
import { formatDay } from "@/lib/format";
import type { ActivitySummary } from "@/lib/types";

export function ActivityCard({ activity }: { activity: ActivitySummary }) {
  return (
    <article className="overflow-hidden rounded-xl border border-mist bg-card transition hover:border-pine/40">
      <div className="flex items-center gap-3 border-b border-mist px-5 py-3">
        <Avatar hue={activity.athlete.avatarHue} name={activity.athlete.name} size="sm" />
        <div className="min-w-0">
          <Link href={`/athletes/${activity.athlete.id}`} className="block truncate text-sm font-semibold text-ink hover:text-pine">
            {activity.athlete.name}
          </Link>
          <p className="text-xs text-muted">
            {formatDay(activity.startDate)} · {activity.type}
          </p>
        </div>
        {activity.privacy !== "public" && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-paper px-2 py-1 text-[11px] text-muted" title={activity.privacy}>
            <LockIcon className="h-3.5 w-3.5" />
            {activity.privacy}
          </span>
        )}
      </div>
      <div className="px-5 py-4">
        <Link href={`/activities/${activity.id}`} className="text-lg font-semibold tracking-tight text-ink hover:text-pine">
          {activity.title}
        </Link>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Metric icon={<RouteIcon className="h-4 w-4" />} label="Distance" value={formatDistance(activity.distanceM)} />
          <Metric icon={<ClockIcon className="h-4 w-4" />} label="Time" value={formatDuration(activity.durationS)} />
          <Metric icon={<ElevationIcon className="h-4 w-4" />} label="Elevation" value={`${Math.round(activity.elevationM)} m`} />
          <Metric label="Pace" value={formatPace(activity.avgPaceSecPerKm)} />
        </div>
        <div className="mt-4 flex items-center gap-5 border-t border-mist pt-3 text-xs text-muted">
          <span className="flex items-center gap-1.5"><KudosIcon className="h-4 w-4 text-clay" /> <span className="num">{activity.kudosCount}</span></span>
          <span className="flex items-center gap-1.5"><CommentIcon className="h-4 w-4 text-pine" /> <span className="num">{activity.commentsCount}</span></span>
          {activity.source === "gpx" && <span className="rounded bg-paper px-2 py-0.5">GPX track</span>}
          <Link href={`/activities/${activity.id}`} className="ml-auto font-semibold text-pine">
            View record →
          </Link>
        </div>
      </div>
    </article>
  );
}

function Metric({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] tracking-wide text-muted uppercase">
        {icon}
        {label}
      </p>
      <p className="num mt-1 text-base font-semibold text-ink">{value}</p>
    </div>
  );
}
