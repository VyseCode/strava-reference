"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { UploadIcon } from "@/components/Icons";

export type ActivityFormValues = {
  title: string;
  type: "Run" | "Ride" | "Walk" | "Hike" | "Swim" | "Workout";
  privacy: "public" | "followers" | "private";
  description: string;
  startDate: string;
  distanceKm: string;
  durationMin: string;
  elevationM: string;
  startLat: string;
  startLon: string;
  endLat: string;
  endLon: string;
};

const types = ["Run", "Ride", "Walk", "Hike", "Swim", "Workout"] as const;
const privacyOptions = [
  { value: "public", label: "Public — anyone can see it" },
  { value: "followers", label: "Followers — people you follow and vice versa" },
  { value: "private", label: "Private — only you" },
] as const;

export function ActivityForm({
  mode,
  activityId,
  initial,
}: {
  mode: "create" | "edit";
  activityId?: string;
  initial?: ActivityFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<ActivityFormValues>(
    initial ?? {
      title: "",
      type: "Run",
      privacy: "public",
      description: "",
      startDate: new Date().toISOString().slice(0, 16),
      distanceKm: "",
      durationMin: "",
      elevationM: "0",
      startLat: "",
      startLon: "",
      endLat: "",
      endLon: "",
    },
  );
  const [tab, setTab] = useState<"manual" | "gpx">("manual");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(key: keyof ActivityFormValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (tab === "gpx" && mode === "create") {
        if (!file) {
          setError("Choose a .gpx file first");
          return;
        }
        const gpx = await file.text();
        const payload = {
          gpx,
          title: values.title || undefined,
          type: values.type,
          privacy: values.privacy,
          description: values.description,
        };
        const response = await fetch("/api/activities/gpx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await response.json()) as { error?: string; activity?: { id: string } };
        if (!response.ok || !data.activity) {
          setError(data.error ?? "Could not import that GPX file");
          return;
        }
        router.push(`/activities/${data.activity.id}`);
        router.refresh();
        return;
      }

      const optionalNumber = (value: string) =>
        value.trim() === "" ? undefined : Number(value);
      const payload = {
        title: values.title,
        type: values.type,
        privacy: values.privacy,
        description: values.description,
        startDate: new Date(values.startDate).toISOString(),
        distanceM: Number(values.distanceKm) * 1000,
        durationS: Number(values.durationMin) * 60,
        elevationM: Number(values.elevationM || 0),
        startLat: optionalNumber(values.startLat),
        startLon: optionalNumber(values.startLon),
        endLat: optionalNumber(values.endLat),
        endLon: optionalNumber(values.endLon),
      };
      const response = await fetch(
        mode === "create" ? "/api/activities" : `/api/activities/${activityId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as { error?: string; activity?: { id: string } };
      if (!response.ok || !data.activity) {
        setError(data.error ?? "Could not save the activity");
        return;
      }
      router.push(`/activities/${data.activity.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === "create" && (
        <div className="flex gap-1 rounded-md border border-mist bg-card p-1" role="tablist" aria-label="Activity entry method">
          {(["manual", "gpx"] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={tab === option}
              onClick={() => setTab(option)}
              className={`flex flex-1 items-center justify-center gap-2 rounded px-3 py-2 text-sm font-medium ${
                tab === option ? "bg-pine text-white" : "text-muted hover:text-ink"
              }`}
            >
              {option === "gpx" && <UploadIcon className="h-4 w-4" />}
              {option === "manual" ? "Enter manually" : "Upload GPX"}
            </button>
          ))}
        </div>
      )}

      {tab === "gpx" && mode === "create" ? (
        <div className="rounded-xl border border-mist bg-card p-6">
          <h2 className="text-base font-semibold text-ink">Import a GPS track</h2>
          <p className="mt-1 text-sm text-muted">
            Distance, duration, elevation and splits are calculated from the track points on the
            server. Files are stored locally — nothing is sent to an external service.
          </p>
          <label
            htmlFor="gpx-file"
            className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-pine/40 bg-paper px-6 py-10 text-center hover:border-pine"
          >
            <UploadIcon className="h-7 w-7 text-pine" />
            <span className="text-sm font-semibold text-ink">
              {file ? file.name : "Choose a .gpx file"}
            </span>
            <span className="text-xs text-muted">Up to 1 MB · GPX 1.0 / 1.1 track points</span>
            <input
              id="gpx-file"
              type="file"
              accept=".gpx,application/gpx+xml,text/xml"
              className="sr-only"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <p className="mt-3 text-xs text-muted">Duplicate tracks are rejected by checksum.</p>
        </div>
      ) : null}

      <div
        className={`grid gap-5 rounded-xl border border-mist bg-card p-6 ${
          tab === "gpx" && mode === "create" ? "opacity-60" : ""
        }`}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" id="title" value={values.title} onChange={(v) => set("title", v)} placeholder="Morning loop by the river" />
          <div>
            <label htmlFor="type" className="mb-1.5 block text-xs font-semibold tracking-wide uppercase text-ink">Discipline</label>
            <select
              id="type"
              value={values.type}
              onChange={(event) => set("type", event.target.value)}
              className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
            >
              {types.map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
        </div>

        {(tab === "manual" || mode === "edit") && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date & time (UTC)" id="startDate" type="datetime-local" value={values.startDate} onChange={(v) => set("startDate", v)} />
              <Field label="Distance (km)" id="distanceKm" type="number" step="0.01" min="0" value={values.distanceKm} onChange={(v) => set("distanceKm", v)} placeholder="5.20" />
              <Field label="Duration (min)" id="durationMin" type="number" step="1" min="1" value={values.durationMin} onChange={(v) => set("durationMin", v)} placeholder="28" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Elevation gain (m)" id="elevationM" type="number" step="1" min="0" value={values.elevationM} onChange={(v) => set("elevationM", v)} />
              <div>
                <label htmlFor="privacy" className="mb-1.5 block text-xs font-semibold tracking-wide uppercase text-ink">Visibility</label>
                <select
                  id="privacy"
                  value={values.privacy}
                  onChange={(event) => set("privacy", event.target.value)}
                  className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
                >
                  {privacyOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="description" className="mb-1.5 block text-xs font-semibold tracking-wide uppercase text-ink">Notes</label>
              <textarea
                id="description"
                rows={3}
                maxLength={2000}
                value={values.description}
                onChange={(event) => set("description", event.target.value)}
                placeholder="How did it feel? Anything worth remembering?"
                className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
              />
            </div>
            <details className="rounded-md border border-mist bg-paper px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-ink">Route endpoints (for segment matching)</summary>
              <p className="mt-2 text-xs text-muted">Optional. Activities begin and end near these coordinates can appear on a segment leaderboard.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <Field label="Start lat" id="startLat" type="number" step="0.0001" value={values.startLat} onChange={(v) => set("startLat", v)} />
                <Field label="Start lon" id="startLon" type="number" step="0.0001" value={values.startLon} onChange={(v) => set("startLon", v)} />
                <Field label="End lat" id="endLat" type="number" step="0.0001" value={values.endLat} onChange={(v) => set("endLat", v)} />
                <Field label="End lon" id="endLon" type="number" step="0.0001" value={values.endLon} onChange={(v) => set("endLon", v)} />
              </div>
            </details>
          </>
        )}

        {tab === "gpx" && mode === "create" && (
          <div>
            <label htmlFor="gpx-privacy" className="mb-1.5 block text-xs font-semibold tracking-wide uppercase text-ink">Visibility</label>
            <select
              id="gpx-privacy"
              value={values.privacy}
              onChange={(event) => set("privacy", event.target.value)}
              className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
            >
              {privacyOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        )}
      </div>

      {error && <p role="alert" className="rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-pine px-5 py-3 text-sm font-semibold text-white hover:bg-pine-dark disabled:opacity-60"
        >
          {loading ? "Saving…" : mode === "create" ? "Save activity" : "Save changes"}
        </button>
        <Link href={mode === "edit" ? `/activities/${activityId}` : "/feed"} className="text-sm text-muted hover:text-ink">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  type = "text",
  step,
  min,
  placeholder,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  step?: string;
  min?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">{label}</label>
      <input
        id={id}
        type={type}
        step={step}
        min={min}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
      />
    </div>
  );
}
