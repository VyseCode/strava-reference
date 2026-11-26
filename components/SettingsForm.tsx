"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Viewer } from "@/lib/viewer";

export function SettingsForm({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const [name, setName] = useState(viewer.name);
  const [bio, setBio] = useState(viewer.bio);
  const [location, setLocation] = useState(viewer.location);
  const [weight, setWeight] = useState(String(viewer.weightKg));
  const [weeklyGoal, setWeeklyGoal] = useState(String(viewer.weeklyDistanceGoalM));
  const [hue, setHue] = useState(viewer.avatarHue);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bio,
          location,
          weightKg: Number(weight),
          weeklyDistanceGoalM: Number(weeklyGoal),
          avatarHue: hue,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save your settings");
        return;
      }
      setMessage("Profile saved. Calorie estimates now use your updated weight.");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="rounded-xl border border-mist bg-card p-5">
        <h2 className="text-base font-semibold text-ink">Public profile</h2>
        <p className="mt-1 text-sm text-muted">This is what other athletes see on your profile.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-name" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Name</label>
            <input id="setting-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} required className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine" />
          </div>
          <div>
            <label htmlFor="setting-location" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Location</label>
            <input id="setting-location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Portland, OR" className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine" />
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="setting-bio" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Bio</label>
          <textarea id="setting-bio" rows={4} maxLength={600} value={bio} onChange={(event) => setBio(event.target.value)} className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine" />
        </div>
        <div className="mt-4 max-w-xs">
          <label htmlFor="setting-hue" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Avatar colour</label>
          <input id="setting-hue" type="range" min={0} max={360} value={hue} onChange={(event) => setHue(Number(event.target.value))} className="w-full accent-[#12624f]" />
        </div>
      </section>

      <section className="rounded-xl border border-mist bg-card p-5">
        <h2 className="text-base font-semibold text-ink">Training settings</h2>
        <p className="mt-1 text-sm text-muted">Weight drives the MET calorie estimate. Goals update as activities change.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-weight" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Weight (kg)</label>
            <input id="setting-weight" type="number" min={25} max={250} value={weight} onChange={(event) => setWeight(event.target.value)} className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine" />
          </div>
          <div>
            <label htmlFor="setting-goal" className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">Weekly distance goal (m)</label>
            <input id="setting-goal" type="number" min={0} max={1000000} value={weeklyGoal} onChange={(event) => setWeeklyGoal(event.target.value)} className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine" />
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}
      {message && <p role="status" className="rounded-md bg-pine/10 px-3 py-2 text-sm text-pine">{message}</p>}
      <button type="submit" disabled={busy} className="rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
