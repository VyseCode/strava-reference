import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clampPagination, fail, handleError, limitPublic, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Challenge } from "@/models/Challenge";
import { challengeCreateSchema } from "@/lib/schemas";
import { getChallenges } from "@/lib/queries";

const statusSchema = z.enum(["all", "active", "upcoming", "ended"]).default("all");

export async function GET(request: Request) {
  const limited = limitPublic(request, "challenges-read", 180, 60_000);
  if (limited) return limited;
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    const status = statusSchema.safeParse(searchParams.get("status") ?? "all");
    const { limit } = clampPagination(searchParams.get("limit"));
    const page = Number(searchParams.get("page") ?? 1);
    await connectDB();
    const result = await getChallenges(session?.userId ?? "", {
      status: status.success ? status.data : "all",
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
    const body = challengeCreateSchema.parse(await readJson(request));
    if (body.endDate <= body.startDate) {
      return fail("The end date must be after the start date", 400);
    }
    const days = (body.endDate.getTime() - body.startDate.getTime()) / 86400000;
    if (days > 366) return fail("Challenges may run for at most a year", 400);
    await connectDB();
    const challenge = await Challenge.create({
      ...body,
      creator: new Types.ObjectId(session.userId),
    });
    return ok({ id: challenge._id.toString() }, 201);
  } catch (error) {
    return handleError(error);
  }
}
