import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { requireViewer } from "@/lib/guards";

export const metadata: Metadata = {
  title: "Settings",
  description: "Your Waypoint profile and training preferences.",
};

export default async function SettingsPage() {
  const viewer = await requireViewer();
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Your account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-muted">Signed in as {viewer.email}.</p>
      </header>
      <SettingsForm viewer={viewer} />
    </div>
  );
}
