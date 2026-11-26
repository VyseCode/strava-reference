"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon } from "@/components/Icons";

export function DeleteActivityButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm("Delete this activity? Your goals and challenge progress will be adjusted.")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/activities/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not delete the activity");
        return;
      }
      router.push("/feed");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Link href={`/activities/${id}/edit`} className="rounded-md border border-mist px-3 py-2 text-sm font-medium text-ink hover:border-pine">
        Edit
      </Link>
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-md border border-clay/30 px-3 py-2 text-sm font-medium text-clay hover:bg-clay/5 disabled:opacity-50"
      >
        <CloseIcon className="h-4 w-4" />
        {busy ? "Deleting…" : "Delete"}
      </button>
      {error && <span role="alert" className="text-xs text-clay">{error}</span>}
    </div>
  );
}
