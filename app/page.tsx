import Link from "next/link";
import {
  ArrowRightIcon,
  ChartIcon,
  MountainIcon,
  RouteIcon,
  TrophyIcon,
} from "@/components/Icons";
import { getViewer } from "@/lib/viewer";

export default async function Home() {
  const viewer = await getViewer();
  return (
    <main className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-clay text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 18 12 5l7 13" />
              <path d="M8.5 18 12 11l3.5 7" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-[0.2em] uppercase">Waypoint</span>
        </div>
        <nav className="flex items-center gap-5 text-sm" aria-label="Main navigation">
          <Link href="/feed" className="text-muted hover:text-ink">
            Activity feed
          </Link>
          <Link href="/segments" className="text-muted hover:text-ink">
            Segments
          </Link>
          <Link
            href={viewer ? "/dashboard" : "/login"}
            className="rounded-md bg-pine px-4 py-2 font-semibold text-white hover:bg-pine-dark"
          >
            {viewer ? "Open dashboard" : "Sign in"}
          </Link>
        </nav>
      </header>

      <section className="topo overflow-hidden border-y border-mist bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="mb-5 text-xs font-semibold tracking-[0.28em] text-clay uppercase">
              Field notes for motion
            </p>
            <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-6xl">
              The work adds up.
              <br />
              <span className="text-pine">Keep the record.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-muted">
              Waypoint turns a run, ride or climb into something you can learn from: real distance
              from GPX tracks, honest elevation, segment leaderboards, and a training picture that
              makes the next week obvious.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href={viewer ? "/activities/new" : "/register"}
                className="inline-flex items-center gap-2 rounded-md bg-pine px-5 py-3 text-sm font-semibold text-white hover:bg-pine-dark"
              >
                {viewer ? "Log an activity" : "Start logging — it's free"}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/feed"
                className="inline-flex items-center gap-2 rounded-md border border-mist bg-white px-5 py-3 text-sm font-semibold text-ink hover:border-pine"
              >
                Explore the feed
              </Link>
            </div>
            <p className="num mt-6 text-xs text-muted">
              24 athletes · 132 activities · 6 segments · seeded locally
            </p>
          </div>
          <div className="relative rounded-xl border border-mist bg-paper p-5 shadow-[0_24px_60px_-45px_rgba(23,37,33,0.7)]">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Harbor loop sprint</p>
              <span className="rounded-full bg-pine/10 px-2.5 py-1 text-xs font-semibold text-pine">
                PR 26:41
              </span>
            </div>
            <svg viewBox="0 0 520 200" className="h-48 w-full" role="img" aria-label="Illustrated route with start and finish markers">
              <g stroke="#dde3dc" strokeWidth="1">
                <path d="M0 50H520M0 100H520M0 150H520M130 0V200M260 0V200M390 0V200" />
              </g>
              <path
                d="M38 158 C110 150 120 70 190 78 S300 150 358 112 S448 40 482 54"
                fill="none"
                stroke="#bd5730"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="38" cy="158" r="6" fill="#12624f" />
              <circle cx="482" cy="54" r="6" fill="#172521" />
              <text x="38" y="180" className="fill-muted text-[10px]">START</text>
              <text x="455" y="38" className="fill-muted text-[10px]">FINISH</text>
            </svg>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-mist pt-4">
              {[
                ["4.9 km", "Distance"],
                ["26:41", "Time"],
                ["228 m", "Elevation"],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="num text-lg font-semibold text-ink">{value}</p>
                  <p className="text-[11px] tracking-wide text-muted uppercase">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            {
              icon: <RouteIcon className="h-6 w-6" />,
              title: "Tracks you can trust",
              body: "Upload GPX and get distance, duration, elevation and per-kilometre splits from the actual points.",
            },
            {
              icon: <MountainIcon className="h-6 w-6" />,
              title: "Segments, ranked fairly",
              body: "Define a start and finish. Leaderboards are derived only from public activities that match both ends.",
            },
            {
              icon: <ChartIcon className="h-6 w-6" />,
              title: "Training, in context",
              body: "Weekly and monthly views, goals that update as activities change, and challenges that track real progress.",
            },
          ].map((card) => (
            <article key={card.title} className="rounded-xl border border-mist bg-card p-6">
              <span className="text-pine">{card.icon}</span>
              <h2 className="mt-4 text-base font-semibold text-ink">{card.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{card.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-10 flex items-center gap-3 rounded-xl border border-mist bg-pine-dark px-6 py-5 text-white">
          <TrophyIcon className="h-6 w-6 shrink-0" />
          <p className="text-sm">
            Join a challenge, set a weekly goal, and let the logbook do the counting.
          </p>
          <Link href="/challenges" className="ml-auto text-sm font-semibold underline underline-offset-4">
            See challenges
          </Link>
        </div>
      </section>
    </main>
  );
}
