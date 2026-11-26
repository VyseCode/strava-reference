"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { GoalDTO } from "@/lib/types";

export function GoalForm({ goals }: { goals: GoalDTO[] }) {
  const router = useRouter();
  const [type, setType] = useState<GoalDTO["type"]>("weeklyDistance");
  const [target, setTarget] = useState("50000");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, target: Number(target) }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "Could not save the goal");
        return;
      }
      setMessage("Goal saved. Progress was recalculated from your logged activities.");
      router.refresh();
    } catch {
      setMessage("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const current = goals.find((goal) => goal.type === type);

  return (
    <form onSubmit={submit} className="rounded-xl border border-mist bg-card p-5">
      <h2 className="text-base font-semibold text-ink">Set or adjust a goal</h2>
      <p className="mt-1 text-sm text-muted">Goals apply to the current week or month and update as activities change.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs">
          <span className="mb-1.5 block font-semibold tracking-wide text-ink uppercase">Goal</span>
          <select
            value={type}
            onChange={(event) => {
              const next = event.target.value as GoalDTO["type"];
              setType(next);
              const found = goals.find((goal) => goal.type === next);
              setTarget(found ? String(found.target) : next === "weeklyActivities" ? "3" : "50000");
            }}
            className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
          >
            <option value="weeklyDistance">Weekly distance (m)</option>
            <option value="weeklyActivities">Sessions this week</option>
            <option value="monthlyDistance">Monthly distance (m)</option>
          </select>
        </label>
        <div>
          <label htmlFor="goal-target" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Target</label>
          <input
            id="goal-target"
            type="number"
            min={0}
            required
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
          />
        </div>
      </div>
      {current && <p className="mt-2 text-xs text-muted">Current target: {current.target} · {current.percent}% complete</p>}
      {message && <p role="status" className="mt-3 rounded-md bg-pine/10 px-3 py-2 text-sm text-pine">{message}</p>}
      <button type="submit" disabled={busy} className="mt-4 rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Save goal"}
      </button>
    </form>
  );
}
