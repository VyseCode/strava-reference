import type { Metadata } from "next";
import Link from "next/link";
import { ChallengeCreateForm } from "@/components/ChallengeCreateForm";
import { EmptyState, ProgressBar } from "@/components/Charts";
import { CalendarIcon, UsersIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { challengeProgressLabel, formatDay } from "@/lib/format";
import { getChallenges } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Challenges",
  description: "Shared targets with progress drawn from real activities.",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const statusLabels: Record<string, string> = {
  all: "All",
  active: "Running",
  upcoming: "Upcoming",
  ended: "Finished",
};

export default async function ChallengesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = first(params.status);
  const status =
    requested === "active" || requested === "upcoming" || requested === "ended"
      ? requested
      : "all";
  await connectDB();
  const viewer = await getViewer();
  const result = await getChallenges(viewer?.id ?? "", { status, limit: 12 });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Shared goals</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Challenges</h1>
          <p className="mt-1 text-sm text-muted">Join one and your logged activities move the progress bar.</p>
        </div>
        {viewer && <ChallengeCreateForm />}
      </header>

      <nav aria-label="Challenge status" className="mb-5 flex flex-wrap gap-2">
        {Object.entries(statusLabels).map(([value, label]) => (
          <Link
            key={value}
            href={value === "all" ? "/challenges" : `/challenges?status=${value}`}
            aria-current={status === value ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              status === value ? "bg-pine text-white" : "border border-mist bg-card text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {result.items.length === 0 ? (
        <EmptyState title="Nothing in this window" body="Try another status, or start a challenge for the community to join." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {result.items.map((challenge) => {
            const percent = challenge.target > 0 ? Math.min(100, Math.round((challenge.myProgress / challenge.target) * 100)) : 0;
            return (
              <Link key={challenge.id} href={`/challenges/${challenge.id}`} className="flex flex-col rounded-xl border border-mist bg-card p-5 transition hover:border-pine">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${
                      challenge.status === "active" ? "bg-pine/10 text-pine" : "bg-paper text-muted"
                    }`}>{challenge.status}</span>
                    <h2 className="mt-3 text-lg font-semibold tracking-tight text-ink">{challenge.name}</h2>
                  </div>
                  <span className="flex items-center gap-1 text-xs text-muted"><UsersIcon className="h-4 w-4" /> <span className="num">{challenge.participantsCount}</span></span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{challenge.description || "No description provided."}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><CalendarIcon className="h-4 w-4" /> {formatDay(challenge.startDate)} → {formatDay(challenge.endDate)}</p>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-muted">{challenge.joined ? "Your progress" : "Target"}</span>
                    <span className="num font-semibold text-ink">
                      {challenge.joined ? `${challengeProgressLabel(challenge.type, challenge.myProgress)} / ${challengeProgressLabel(challenge.type, challenge.target)}` : challengeProgressLabel(challenge.type, challenge.target)}
                    </span>
                  </div>
                  <ProgressBar percent={challenge.joined ? percent : 0} color={challenge.completed ? "#bd5730" : "#12624f"} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
