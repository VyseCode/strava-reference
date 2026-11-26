import type { Metadata } from "next";
import { requireViewer } from "@/lib/guards";
import { connectDB } from "@/lib/db";
import { EmptyState, ProgressBar, formatDistance, formatDuration } from "@/components/Charts";
import { GoalForm } from "@/components/GoalForm";
import { CalendarIcon, CheckIcon } from "@/components/Icons";
import { getGoals, getStats } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Goals",
  description: "Weekly and monthly targets that update with your activities.",
};

const labels: Record<string, { title: string; detail: string }> = {
  weeklyDistance: { title: "Weekly distance", detail: "Every metre logged since Monday" },
  weeklyActivities: { title: "Sessions this week", detail: "Any activity counts, whatever the discipline" },
  monthlyDistance: { title: "Monthly distance", detail: "Distance logged this calendar month" },
};

function display(type: string, value: number): string {
  return type === "weeklyActivities" ? `${value} sessions` : formatDistance(value);
}

export default async function GoalsPage() {
  const viewer = await requireViewer();
  await connectDB();
  const [goals, stats] = await Promise.all([getGoals(viewer.id), getStats(viewer.id, 4, 3)]);

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Targets</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Goals</h1>
        <p className="mt-1 text-sm text-muted">Progress is atomic: add or delete an activity and these numbers follow.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          {goals.length === 0 ? (
            <EmptyState title="No goals for this period" body="Set a target on the right. It starts from activities you have already logged." />
          ) : (
            goals.map((goal) => (
              <section key={goal.id} className="rounded-xl border border-mist bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">{labels[goal.type]?.title ?? goal.type}</h2>
                    <p className="mt-1 text-xs text-muted">{labels[goal.type]?.detail ?? ""} · {goal.periodKey}</p>
                  </div>
                  {goal.completed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-clay/10 px-3 py-1 text-xs font-semibold text-clay">
                      <CheckIcon className="h-3.5 w-3.5" /> Achieved
                    </span>
                  )}
                </div>
                <p className="num mt-4 text-3xl font-semibold text-ink">
                  {display(goal.type, goal.progress)}
                  <span className="text-base font-normal text-muted"> / {display(goal.type, goal.target)}</span>
                </p>
                <div className="mt-3"><ProgressBar percent={goal.percent} color={goal.completed ? "#bd5730" : "#12624f"} /></div>
                <p className="num mt-2 text-xs text-muted">{goal.percent}% complete</p>
              </section>
            ))
          )}
        </div>
        <div className="space-y-5">
          <GoalForm goals={goals} />
          <section className="rounded-xl border border-mist bg-card p-5">
            <div className="flex items-center gap-2"><CalendarIcon className="h-5 w-5 text-pine" /><h2 className="text-base font-semibold text-ink">This week so far</h2></div>
            <p className="num mt-4 text-2xl font-semibold text-ink">{formatDistance(stats.week.distanceM)}</p>
            <p className="text-xs text-muted">{stats.week.activities} sessions · {formatDuration(stats.week.durationS)} moving · {Math.round(stats.week.elevationM)} m climbed</p>
          </section>
        </div>
      </div>
    </div>
  );
}
