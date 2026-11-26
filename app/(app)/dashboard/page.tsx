import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/lib/guards";
import { connectDB } from "@/lib/db";
import { getActivities, getGoals, getStats } from "@/lib/queries";
import { BarChart, EmptyState, MetricTile, ProgressBar, formatDistance, formatDuration } from "@/components/Charts";
import { CalendarIcon, ElevationIcon, FlameIcon, RouteIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Training",
  description: "Your weekly and monthly training picture.",
};

const goalLabels: Record<string, string> = {
  weeklyDistance: "This week's distance",
  weeklyActivities: "Sessions this week",
  monthlyDistance: "This month's distance",
};

export default async function DashboardPage() {
  const viewer = await requireViewer();
  await connectDB();
  const [stats, goals, recent] = await Promise.all([
    getStats(viewer.id),
    getGoals(viewer.id),
    getActivities({ viewerId: viewer.id, scope: "mine", limit: 5 }),
  ]);

  const weeklyGoal = goals.find((goal) => goal.type === "weeklyDistance");

  return (
    <div>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Your training</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">The week in motion</h1>
          <p className="mt-1 text-sm text-muted">Week {stats.week.key} · updated as you log activities</p>
        </div>
        <Link href="/activities/new" className="rounded-md bg-pine px-4 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark">
          Log an activity
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="Distance" value={formatDistance(stats.week.distanceM)} hint="Current week" />
        <MetricTile label="Moving time" value={formatDuration(stats.week.durationS)} hint="Current week" />
        <MetricTile label="Elevation" value={`${Math.round(stats.week.elevationM)} m`} hint="Current week" />
        <MetricTile label="Sessions" value={String(stats.week.activities)} hint="Current week" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-mist bg-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Weekly distance</h2>
              <p className="text-xs text-muted">Last 12 weeks, in kilometres</p>
            </div>
            <RouteIcon className="h-5 w-5 text-pine" />
          </div>
          <BarChart
            values={stats.weeklySeries.map((week) => week.distanceM / 1000)}
            labels={stats.weeklySeries.map((week) => week.label)}
            unit="km"
          />
        </section>

        <section className="rounded-xl border border-mist bg-card p-5">
          <h2 className="text-base font-semibold text-ink">Goals in progress</h2>
          <p className="text-xs text-muted">They move with every activity you add or remove.</p>
          <div className="mt-5 space-y-5">
            {goals.length === 0 ? (
              <EmptyState title="No goals yet" body="Set a weekly distance or session target and it will fill up as you log." />
            ) : (
              goals.map((goal) => (
                <div key={goal.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-ink">{goalLabels[goal.type] ?? goal.type}</span>
                    <span className="num text-xs text-muted">
                      {goal.type === "weeklyActivities" ? goal.progress : formatDistance(goal.progress)} /{" "}
                      {goal.type === "weeklyActivities" ? goal.target : formatDistance(goal.target)}
                    </span>
                  </div>
                  <ProgressBar percent={goal.percent} color={goal.completed ? "#bd5730" : "#12624f"} />
                </div>
              ))
            )}
          </div>
          {weeklyGoal && (
            <p className="mt-5 border-t border-mist pt-4 text-xs text-muted">
              Weekly target: <span className="num font-semibold text-ink">{formatDistance(weeklyGoal.target)}</span>
            </p>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-mist bg-card p-5">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-pine" />
            <h2 className="text-base font-semibold text-ink">Recent activity</h2>
          </div>
          {recent.items.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Your logbook is empty"
                body="Add a manual entry or upload a GPX file. Your first session will show up here."
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-mist">
              {recent.items.map((activity) => (
                <li key={activity.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={`/activities/${activity.id}`} className="block truncate text-sm font-medium text-ink hover:text-pine">
                      {activity.title}
                    </Link>
                    <p className="text-xs text-muted">{activity.type} · {new Date(activity.startDate).toLocaleDateString("en-GB", { timeZone: "UTC" })}</p>
                  </div>
                  <span className="num shrink-0 text-sm font-semibold text-pine">{formatDistance(activity.distanceM)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-mist bg-card p-5">
          <h2 className="text-base font-semibold text-ink">Breakdown by discipline</h2>
          <p className="text-xs text-muted">Where the last six months went.</p>
          <ul className="mt-5 space-y-4">
            {stats.byType.length === 0 && (
              <li className="text-sm text-muted">No activities in this window yet.</li>
            )}
            {stats.byType.map((entry) => {
              const totalDistance = stats.byType.reduce((sum, item) => sum + item.distanceM, 0);
              const share = totalDistance > 0 ? Math.round((entry.distanceM / totalDistance) * 100) : 0;
              return (
                <li key={entry.type}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium text-ink">{entry.type}</span>
                    <span className="num text-muted">{entry.count} · {formatDistance(entry.distanceM)}</span>
                  </div>
                  <ProgressBar percent={share} color="#bd5730" />
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex gap-6 border-t border-mist pt-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><FlameIcon className="h-4 w-4 text-clay" /> <span className="num">{stats.week.calories}</span> kcal this week</span>
            <span className="flex items-center gap-1.5"><ElevationIcon className="h-4 w-4 text-pine" /> <span className="num">{Math.round(stats.month.elevationM)}</span> m this month</span>
          </div>
        </section>
      </div>
    </div>
  );
}
