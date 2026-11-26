import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-xl border border-mist bg-card p-10 text-center">
      <p className="num text-5xl font-semibold text-pine">404</p>
      <h1 className="mt-3 text-2xl font-semibold text-ink">Nothing at this coordinate</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        The activity, athlete or segment you asked for is not here — or it is private.
      </p>
      <Link href="/feed" className="mt-6 inline-block rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white">
        Back to the feed
      </Link>
    </div>
  );
}
