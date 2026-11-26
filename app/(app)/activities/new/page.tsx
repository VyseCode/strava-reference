import type { Metadata } from "next";
import { ActivityForm } from "@/components/ActivityForm";

export const metadata: Metadata = {
  title: "Log an activity",
  description: "Add a manual activity or import a GPX track.",
};

export default function NewActivityPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">New entry</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Log an activity</h1>
        <p className="mt-1 text-sm text-muted">
          Enter the numbers yourself, or upload a GPX file and let the track do the talking.
        </p>
      </header>
      <ActivityForm mode="create" />
    </div>
  );
}
