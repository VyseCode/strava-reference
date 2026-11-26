"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-xl border border-mist bg-card p-10 text-center" role="alert">
      <p className="text-xs font-semibold tracking-[0.2em] text-clay uppercase">Something went wrong</p>
      <h1 className="mt-3 text-2xl font-semibold text-ink">We couldn&apos;t load this view</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        The request did not complete. Try again, or head back to the activity feed.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-md bg-pine px-4 py-2 text-sm font-semibold text-white">
          Try again
        </button>
        <Link href="/feed" className="rounded-md border border-mist px-4 py-2 text-sm font-semibold text-ink">
          Back to feed
        </Link>
      </div>
    </div>
  );
}
