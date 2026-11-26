import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, limitPublic, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { User } from "@/models/User";
import { gpxUploadSchema } from "@/lib/schemas";
import {
  computeFromPoints,
  deriveMetrics,
  GpxError,
  gpxChecksum,
  parseGpx,
  subsample,
} from "@/lib/geo";
import { getActivityDetail } from "@/lib/queries";
import { registerActivity } from "@/lib/activity-service";

export async function POST(request: Request) {
  const limited = limitPublic(request, "gpx-upload", 30, 60_000);
  if (limited) return limited;
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);

    const contentType = request.headers.get("content-type") ?? "";
    const rawXml = contentType.includes("xml");
    const raw = await request.text();
    if (raw.length > 1024 * 1024) return fail("GPX file must be smaller than 1 MB", 413);

    let gpx: string;
    let title: string | undefined;
    let type: "Run" | "Ride" | "Walk" | "Hike" | "Swim" | "Workout" = "Run";
    let privacy: "public" | "followers" | "private" = "public";
    let description = "";

    if (rawXml) {
      gpx = raw;
      const { searchParams } = new URL(request.url);
      title = searchParams.get("title") ?? undefined;
      const parsedType = z
        .enum(["Run", "Ride", "Walk", "Hike", "Swim", "Workout"])
        .safeParse(searchParams.get("type"));
      if (parsedType.success) type = parsedType.data;
      const parsedPrivacy = z
        .enum(["public", "followers", "private"])
        .safeParse(searchParams.get("privacy"));
      if (parsedPrivacy.success) privacy = parsedPrivacy.data;
      description = searchParams.get("description") ?? "";
    } else {
      let payload: unknown;
      try {
        payload = JSON.parse(raw);
      } catch {
        return fail("Invalid JSON body", 400);
      }
      const body = gpxUploadSchema.parse(payload);
      gpx = body.gpx;
      title = body.title;
      type = body.type;
      privacy = body.privacy;
      description = body.description;
    }

    let points;
    try {
      points = parseGpx(gpx);
    } catch (error) {
      if (error instanceof GpxError) return fail(error.message, 400);
      throw error;
    }

    const measured = computeFromPoints(points);
    await connectDB();
    const checksum = gpxChecksum(gpx);
    if (await Activity.exists({ owner: session.userId, checksum })) {
      return fail("This GPX file has already been imported", 409);
    }

    const user = (await User.findById(session.userId)
      .select("weightKg")
      .lean()) as unknown as { weightKg?: number } | null;
    if (!user) return fail("Session expired", 401);

    const startDate = new Date(points[0].t);
    if (
      startDate.getUTCFullYear() < 2000 ||
      startDate.getTime() > Date.now() + 86400000
    ) {
      return fail("The track timestamps are outside a valid range", 400);
    }

    const metrics = deriveMetrics(
      type,
      measured.distanceM,
      measured.durationS,
      measured.elevationM,
      user.weightKg ?? 70,
    );
    const stored = subsample(points);

    let activity;
    try {
      activity = await Activity.create({
        owner: new Types.ObjectId(session.userId),
        title: title || `GPS track — ${startDate.toISOString().slice(0, 10)}`,
        type,
        privacy,
        description: description || "Imported from a GPX track.",
        ...metrics,
        startDate,
        source: "gpx",
        checksum,
        gpxFileName: "uploaded.gpx",
        points: stored,
        startGeo: { type: "Point", coordinates: [stored[0].lon, stored[0].lat] },
        endGeo: {
          type: "Point",
          coordinates: [stored[stored.length - 1].lon, stored[stored.length - 1].lat],
        },
      });
    } catch (error) {
      if (isDuplicateKey(error)) {
        return fail("This GPX file has already been imported", 409);
      }
      throw error;
    }

    await registerActivity(session.userId, {
      owner: session.userId,
      startDate,
      type,
      ...metrics,
    });
    const detail = await getActivityDetail(activity._id.toString(), session.userId);
    return ok({ activity: detail }, 201);
  } catch (error) {
    return handleError(error);
  }
}
