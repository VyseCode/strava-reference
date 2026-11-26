import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { User } from "@/models/User";
import { activityUpdateSchema } from "@/lib/schemas";
import { deriveMetrics } from "@/lib/geo";
import { getActivityDetail } from "@/lib/queries";
import {
  applyUserCounters,
  contribution,
  counterValues,
  deleteActivityCascade,
  unregisterActivity,
} from "@/lib/activity-service";
import { applyActivityDelta } from "@/lib/progress";
import type { ActivityContribution } from "@/lib/progress";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid activity id");

type LeanActivity = ActivityContribution & {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  title: string;
  privacy: "public" | "followers" | "private";
  description: string;
  calories: number;
};

async function loadOwned(id: string, userId: string) {
  const activity = (await Activity.findById(id).lean()) as unknown as LeanActivity | null;
  if (!activity) return { error: fail("Activity not found", 404) };
  if (activity.owner.toString() !== userId) {
    return { error: fail("You can only change your own activities", 403) };
  }
  return { activity };
}

export async function GET(_request: Request, context: RouteContext<"/api/activities/[id]">) {
  try {
    const session = await getSession();
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const detail = await getActivityDetail(id, session?.userId ?? "");
    if (!detail) return fail("Activity not found", 404);
    return ok({ activity: detail });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext<"/api/activities/[id]">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();

    const loaded = await loadOwned(id, session.userId);
    if ("error" in loaded) return loaded.error;
    const activity = loaded.activity;
    const body = activityUpdateSchema.parse(await readJson(request));

    if (
      (body.startLat === undefined) !== (body.startLon === undefined) ||
      (body.endLat === undefined) !== (body.endLon === undefined)
    ) {
      return fail("Provide both latitude and longitude for each coordinate", 400);
    }

    const type = body.type ?? activity.type;
    const distanceM = body.distanceM ?? activity.distanceM;
    const durationS = body.durationS ?? activity.durationS;
    const elevationM = body.elevationM ?? activity.elevationM;
    const startDate = body.startDate ?? activity.startDate;
    const user = (await User.findById(session.userId)
      .select("weightKg")
      .lean()) as unknown as { weightKg?: number } | null;
    const metrics = deriveMetrics(type, distanceM, durationS, elevationM, user?.weightKg ?? 70);

    const next: ActivityContribution = {
      owner: session.userId,
      startDate,
      type,
      distanceM: metrics.distanceM,
      durationS: metrics.durationS,
      elevationM: metrics.elevationM,
    };
    const changed =
      contribution(activity).distanceM !== next.distanceM ||
      contribution(activity).durationS !== next.durationS ||
      contribution(activity).elevationM !== next.elevationM ||
      contribution(activity).type !== next.type ||
      contribution(activity).startDate.getTime() !== next.startDate.getTime();

    const set: Record<string, unknown> = {
      title: body.title ?? activity.title,
      type,
      privacy: body.privacy ?? activity.privacy,
      description: body.description ?? activity.description,
      startDate,
      ...metrics,
    };
    if (body.startLat !== undefined && body.startLon !== undefined) {
      set.startGeo = { type: "Point", coordinates: [body.startLon, body.startLat] };
    }
    if (body.endLat !== undefined && body.endLon !== undefined) {
      set.endGeo = { type: "Point", coordinates: [body.endLon, body.endLat] };
    }

    await Activity.updateOne({ _id: id, owner: session.userId }, { $set: set });
    if (changed) {
      await applyActivityDelta(contribution(activity), -1);
      await applyActivityDelta(next, 1);
      await applyUserCounters(
        session.userId,
        counterValues({ ...activity, ...metrics }),
        1,
      );
      await applyUserCounters(
        session.userId,
        counterValues({
          distanceM: activity.distanceM,
          durationS: activity.durationS,
          elevationM: activity.elevationM,
          calories: activity.calories,
        }),
        -1,
      );
    }

    const detail = await getActivityDetail(id, session.userId);
    return ok({ activity: detail });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/activities/[id]">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();

    const loaded = await loadOwned(id, session.userId);
    if ("error" in loaded) return loaded.error;
    const activity = loaded.activity;

    await unregisterActivity(session.userId, {
      owner: session.userId,
      startDate: activity.startDate,
      type: activity.type,
      distanceM: activity.distanceM,
      durationS: activity.durationS,
      elevationM: activity.elevationM,
      calories: activity.calories,
    });
    await deleteActivityCascade(id);
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
