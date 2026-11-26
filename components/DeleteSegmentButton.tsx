"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon } from "@/components/Icons";

export function DeleteSegmentButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm("Remove this segment? Leaderboards are derived from activities, so nothing else is changed.")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/segments/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not remove the segment");
        return;
      }
      router.push("/segments");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={remove} disabled={busy} className="inline-flex items-center gap-1.5 rounded-md border border-clay/30 px-3 py-2 text-sm font-medium text-clay hover:bg-clay/5 disabled:opacity-50">
        <CloseIcon className="h-4 w-4" /> {busy ? "Removing…" : "Remove"}
      </button>
      {error && <span role="alert" className="text-xs text-clay">{error}</span>}
    </div>
  );
}
