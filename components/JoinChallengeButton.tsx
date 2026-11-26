"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon } from "@/components/Icons";

export function JoinChallengeButton({ id, joined }: { id: string; joined: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/challenges/${id}/join`, {
        method: joined ? "DELETE" : "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update your participation");
        return;
      }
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
        disabled={busy}
        aria-pressed={joined}
        className={`inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${
          joined ? "border border-pine bg-pine/10 text-pine" : "bg-pine text-white hover:bg-pine-dark"
        }`}
      >
        {joined && <CheckIcon className="h-4 w-4" />}
        {busy ? "Working…" : joined ? "Joined — leave" : "Join challenge"}
      </button>
      {error && <span role="alert" className="text-xs text-clay">{error}</span>}
    </div>
  );
}
