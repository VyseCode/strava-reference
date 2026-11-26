import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clampPagination, fail, handleError, limitPublic, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { User } from "@/models/User";
import { activityCreateSchema } from "@/lib/schemas";
import { getActivities, getActivityDetail } from "@/lib/queries";
import { deriveMetrics } from "@/lib/geo";
import { registerActivity } from "@/lib/activity-service";
import { randomUUID } from "node:crypto";

const listSchema = z.enum(["feed", "mine", "public", "following"]).default("feed");
const sortSchema = z.enum(["newest", "distance", "duration"]).default("newest");

export async function GET(request: Request) {
  const limited = limitPublic(request, "activities-read", 180, 60_000);
  if (limited) return limited;
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    const parsedScope = listSchema.safeParse(searchParams.get("scope") ?? "feed");
    const parsedSort = sortSchema.safeParse(searchParams.get("sort") ?? "newest");
    const { limit, cursor } = clampPagination(
      searchParams.get("limit"),
      searchParams.get("cursor"),
    );
    const page = Number(searchParams.get("page") ?? 1);
    await connectDB();
    const result = await getActivities({
      viewerId: session?.userId ?? "",
      scope: parsedScope.success ? parsedScope.data : "feed",
      athleteId: searchParams.get("athleteId") ?? undefined,
      type: z.enum(["Run", "Ride", "Walk", "Hike", "Swim", "Workout"]).safeParse(
        searchParams.get("type"),
      ).data,
      q: searchParams.get("q") ?? undefined,
      sort: parsedSort.success ? parsedSort.data : "newest",
      limit,
      cursor,
      page: Number.isFinite(page) ? page : 1,
    });
    return ok(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);

    const body = activityCreateSchema.parse(await readJson(request));
    await connectDB();
    const user = (await User.findById(session.userId)
      .select("weightKg")
      .lean()) as unknown as { weightKg?: number } | null;
    if (!user) return fail("Session expired", 401);

    if (
      (body.startLat === undefined) !== (body.startLon === undefined) ||
      (body.endLat === undefined) !== (body.endLon === undefined)
    ) {
      return fail("Provide both latitude and longitude for each coordinate", 400);
    }

    const metrics = deriveMetrics(
      body.type,
      body.distanceM,
      body.durationS,
      body.elevationM,
      user.weightKg ?? 70,
    );
    const geoPoint = (lat?: number, lon?: number) => ({
      type: "Point" as const,
      coordinates: [lon ?? 0, lat ?? 0] as [number, number],
    });

    const activity = await Activity.create({
      owner: new Types.ObjectId(session.userId),
      title: body.title,
      type: body.type,
      privacy: body.privacy,
      description: body.description,
      ...metrics,
      startDate: body.startDate,
      source: "manual",
      checksum: randomUUID(),
      points: [],
      startGeo: geoPoint(body.startLat, body.startLon),
      endGeo: geoPoint(body.endLat, body.endLon),
    });

    await registerActivity(session.userId, {
      owner: session.userId,
      startDate: body.startDate,
      type: body.type,
      ...metrics,
    });

    const detail = await getActivityDetail(activity._id.toString(), session.userId);
    return ok({ activity: detail }, 201);
  } catch (error) {
    return handleError(error);
  }
}
