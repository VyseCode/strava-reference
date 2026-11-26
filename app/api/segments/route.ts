import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { clampPagination, fail, handleError, limitPublic, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Segment } from "@/models/Segment";
import { segmentCreateSchema } from "@/lib/schemas";
import { haversineMeters } from "@/lib/geo";
import { getSegments } from "@/lib/queries";

export async function GET(request: Request) {
  const limited = limitPublic(request, "segments-read", 180, 60_000);
  if (limited) return limited;
  try {
    const { searchParams } = new URL(request.url);
    const { limit } = clampPagination(searchParams.get("limit"));
    const page = Number(searchParams.get("page") ?? 1);
    await connectDB();
    const result = await getSegments({
      q: searchParams.get("q") ?? undefined,
      limit,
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
    const body = segmentCreateSchema.parse(await readJson(request));
    await connectDB();
    const distanceM = haversineMeters(body.startLat, body.startLon, body.endLat, body.endLon);
    const segment = await Segment.create({
      name: body.name,
      description: body.description,
      creator: new Types.ObjectId(session.userId),
      start: { lat: body.startLat, lon: body.startLon },
      end: { lat: body.endLat, lon: body.endLon },
      startGeo: { type: "Point", coordinates: [body.startLon, body.startLat] },
      endGeo: { type: "Point", coordinates: [body.endLon, body.endLat] },
      radiusM: body.radiusM,
      distanceM,
      surface: body.surface,
    });
    return ok({ id: segment._id.toString() }, 201);
  } catch (error) {
    return handleError(error);
  }
}
