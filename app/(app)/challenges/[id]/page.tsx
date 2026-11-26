import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/AppShell";
import { EmptyState, ProgressBar } from "@/components/Charts";
import { ChallengeCreateForm } from "@/components/ChallengeCreateForm";
import { JoinChallengeButton } from "@/components/JoinChallengeButton";
import { CalendarIcon, TrophyIcon, UsersIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { challengeProgressLabel, formatDay } from "@/lib/format";
import { getChallenge, getChallengeLeaderboard } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Challenge",
  description: "A shared target and its live leaderboard.",
};

export default async function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connectDB();
  const viewer = await getViewer();
  const challenge = await getChallenge(id, viewer?.id ?? "");
  if (!challenge) notFound();
  const leaderboard = await getChallengeLeaderboard(id, 20);
  const percent = challenge.target > 0 ? Math.min(100, Math.round((challenge.myProgress / challenge.target) * 100)) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">{challenge.status} challenge</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{challenge.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{challenge.description || "No description provided."}</p>
          <div className="mt-3 flex flex-wrap gap-5 text-xs text-muted">
            <span className="flex items-center gap-1.5"><CalendarIcon className="h-4 w-4" /> {formatDay(challenge.startDate)} → {formatDay(challenge.endDate)}</span>
            <span className="flex items-center gap-1.5"><UsersIcon className="h-4 w-4" /> <span className="num">{challenge.participantsCount}</span> joined</span>
            <span>Started by {challenge.creator.name}</span>
          </div>
        </div>
        {viewer && <JoinChallengeButton id={challenge.id} joined={challenge.joined} />}
      </div>

      <section className="rounded-xl border border-mist bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">The target</h2>
            <p className="mt-1 text-xs text-muted">Counted from your public, followers and private activities in the window.</p>
          </div>
          <p className="num text-2xl font-semibold text-pine">
            {challengeProgressLabel(challenge.type, challenge.target)}
          </p>
        </div>
        <div className="mt-5">
          {viewer ? (
            <>
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-ink">Your progress</span>
                <span className="num text-muted">
                  {challengeProgressLabel(challenge.type, challenge.myProgress)} · {percent}%
                  {challenge.completed && <span className="ml-2 font-semibold text-clay">Complete</span>}
                </span>
              </div>
              <ProgressBar percent={percent} color={challenge.completed ? "#bd5730" : "#12624f"} />
              {!challenge.joined && <p className="mt-3 text-sm text-muted">Join to have this progress tracked as you log activities.</p>}
            </>
          ) : (
            <p className="text-sm text-muted"><Link href="/login" className="font-semibold text-pine underline underline-offset-4">Sign in</Link> to join and track progress.</p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-mist bg-card p-5">
        <div className="flex items-center gap-2">
          <TrophyIcon className="h-5 w-5 text-clay" />
          <h2 className="text-base font-semibold text-ink">Participants</h2>
        </div>
        {leaderboard.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Nobody has joined yet" body="Join the challenge to be the first name on this board. Progress updates as activities are logged." />
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {leaderboard.map((entry) => (
              <div key={entry.athlete.id} className="flex items-center gap-3 rounded-md border border-mist px-4 py-3">
                <span className="num w-6 font-semibold text-clay">{entry.rank}</span>
                <Avatar hue={entry.athlete.avatarHue} name={entry.athlete.name} size="sm" />
                <Link href={`/athletes/${entry.athlete.id}`} className="text-sm font-medium text-ink hover:text-pine">{entry.athlete.name}</Link>
                {entry.completed && <span className="rounded-full bg-pine/10 px-2 py-0.5 text-[11px] font-semibold text-pine">done</span>}
                <span className="num ml-auto text-sm font-semibold text-ink">
                  {challengeProgressLabel(challenge.type, entry.progress)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {viewer && challenge.creator.id === viewer.id && (
        <details className="rounded-xl border border-mist bg-card p-5">
          <summary className="cursor-pointer text-sm font-semibold text-ink">Challenge owner tools</summary>
          <p className="mt-2 text-sm text-muted">Challenges are created locally; to start another one, use the form below.</p>
          <div className="mt-4"><ChallengeCreateForm /></div>
        </details>
      )}
    </div>
  );
}
