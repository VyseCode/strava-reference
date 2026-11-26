"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlusIcon } from "@/components/Icons";

const typeOptions = [
  { value: "distance", label: "Distance (m)" },
  { value: "elevation", label: "Elevation gain (m)" },
  { value: "activities", label: "Number of activities" },
  { value: "duration", label: "Moving time (seconds)" },
];

export function ChallengeCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const type = String(form.get("type") ?? "distance");
    const payload = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      type,
      target: Number(form.get("target")),
      unit: String(form.get("unit") || "m"),
      startDate: new Date(String(form.get("startDate"))).toISOString(),
      endDate: new Date(String(form.get("endDate"))).toISOString(),
    };
    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string; id?: string };
      if (!response.ok || !data.id) {
        setError(data.error ?? "Could not create the challenge");
        return;
      }
      setOpen(false);
      router.push(`/challenges/${data.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-md bg-pine px-4 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark">
        <PlusIcon className="h-4 w-4" /> Start a challenge
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-mist bg-card p-5">
      <h2 className="text-base font-semibold text-ink">New challenge</h2>
      <p className="mt-1 text-sm text-muted">Progress is calculated from activities logged inside the date window.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field id="name" label="Name" required minLength={3} placeholder="December 100K" />
        <label className="text-xs">
          <span className="mb-1.5 block font-semibold tracking-wide text-ink uppercase">Measure</span>
          <select name="type" defaultValue="distance" className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine">
            {typeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3">
        <Field id="description" label="Description" placeholder="What are we chasing, and why?" />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field id="target" label="Target" type="number" min={1} required />
        <Field id="unit" label="Unit" defaultValue="m" required />
        <Field id="startDate" label="Starts (UTC)" type="date" required />
      </div>
      <div className="mt-3 max-w-[240px]">
        <Field id="endDate" label="Ends (UTC)" type="date" required />
      </div>
      {error && <p role="alert" className="mt-3 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}
      <div className="mt-4 flex gap-3">
        <button type="submit" disabled={busy} className="rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Create challenge"}</button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:text-ink">Cancel</button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  type = "text",
  min,
  required,
  minLength,
  defaultValue,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  min?: number;
  required?: boolean;
  minLength?: number;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        min={min}
        required={required}
        minLength={minLength}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
      />
    </div>
  );
}
