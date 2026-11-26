import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActivityForm, type ActivityFormValues } from "@/components/ActivityForm";
import { requireViewer } from "@/lib/guards";
import { connectDB } from "@/lib/db";
import { getActivityDetail } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Edit activity",
  description: "Correct the details of one of your activities.",
};

export default async function EditActivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireViewer();
  const { id } = await params;
  await connectDB();
  const activity = await getActivityDetail(id, viewer.id);
  if (!activity || activity.athlete.id !== viewer.id) notFound();

  const toLocal = (iso: string) => new Date(iso).toISOString().slice(0, 16);
  const initial: ActivityFormValues = {
    title: activity.title,
    type: activity.type,
    privacy: activity.privacy,
    description: activity.description,
    startDate: toLocal(activity.startDate),
    distanceKm: String(Math.round(activity.distanceM) / 1000),
    durationMin: String(Math.round(activity.durationS / 60)),
    elevationM: String(Math.round(activity.elevationM)),
    startLat: "",
    startLon: "",
    endLat: "",
    endLon: "",
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-clay uppercase">Edit entry</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Correct your log</h1>
        <p className="mt-1 text-sm text-muted">
          Goals and challenge progress are recalculated when distance, time or date changes.
        </p>
      </header>
      <ActivityForm mode="edit" activityId={activity.id} initial={initial} />
    </div>
  );
}
