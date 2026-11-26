"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, UsersIcon } from "@/components/Icons";

export function FollowButton({
  athleteId,
  initiallyFollowing,
  signedIn,
  isSelf,
}: {
  athleteId: string;
  initiallyFollowing: boolean;
  signedIn: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initiallyFollowing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (isSelf) {
    return <span className="rounded-full border border-mist px-4 py-2 text-sm text-muted">This is you</span>;
  }

  async function toggle() {
    if (!signedIn) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/follows/${athleteId}`, { method: "POST" });
      const data = (await response.json()) as { error?: string; following?: boolean };
      if (!response.ok || data.following === undefined) {
        setError(data.error ?? "Could not update follow state");
        return;
      }
      setFollowing(data.following);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={!signedIn || busy}
        aria-pressed={following}
        className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
          following ? "border border-pine bg-pine/10 text-pine" : "bg-pine text-white hover:bg-pine-dark"
        }`}
      >
        {following ? <CheckIcon className="h-4 w-4" /> : <UsersIcon className="h-4 w-4" />}
        {following ? "Following" : "Follow"}
      </button>
      {!signedIn && <span className="text-xs text-muted">Sign in to follow</span>}
      {error && <span role="alert" className="text-xs text-clay">{error}</span>}
    </div>
  );
}
