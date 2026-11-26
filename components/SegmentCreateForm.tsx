"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlusIcon } from "@/components/Icons";

export function SegmentCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      surface: String(form.get("surface") || "Road"),
      startLat: Number(form.get("startLat")),
      startLon: Number(form.get("startLon")),
      endLat: Number(form.get("endLat")),
      endLon: Number(form.get("endLon")),
      radiusM: Number(form.get("radiusM") || 250),
    };
    try {
      const response = await fetch("/api/segments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string; id?: string };
      if (!response.ok || !data.id) {
        setError(data.error ?? "Could not create the segment");
        return;
      }
      setOpen(false);
      router.push(`/segments/${data.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-pine px-4 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark"
      >
        <PlusIcon className="h-4 w-4" /> Define a segment
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-mist bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">New segment</h2>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:text-ink">Cancel</button>
      </div>
      <p className="mt-1 text-sm text-muted">
        Activities starting and ending inside the radius of these coordinates are ranked automatically.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field id="name" label="Segment name" required minLength={3} placeholder="Cedar Hill Climb" />
        <Field id="surface" label="Surface" defaultValue="Road" placeholder="Road, Trail, Gravel…" />
      </div>
      <div className="mt-3">
        <Field id="description" label="Description" placeholder="Where it starts and why it is worth a PR" />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <Field id="startLat" label="Start latitude" type="number" step="0.0001" required />
        <Field id="startLon" label="Start longitude" type="number" step="0.0001" required />
        <Field id="endLat" label="End latitude" type="number" step="0.0001" required />
        <Field id="endLon" label="End longitude" type="number" step="0.0001" required />
      </div>
      <div className="mt-3 max-w-[200px]">
        <Field id="radiusM" label="Match radius (m)" type="number" min={20} max={2000} defaultValue={250} />
      </div>
      {error && <p role="alert" className="mt-3 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}
      <button type="submit" disabled={busy} className="mt-4 rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Create segment"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  type = "text",
  step,
  min,
  max,
  required,
  minLength,
  defaultValue,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  step?: string;
  min?: number;
  max?: number;
  required?: boolean;
  minLength?: number;
  defaultValue?: string | number;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        step={step}
        min={min}
        max={max}
        required={required}
        minLength={minLength}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
      />
    </div>
  );
}
