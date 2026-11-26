import { Types } from "mongoose";
import { z } from "zod";
import { handleError, limitPublic, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getLeaderboard } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid segment id");

export async function GET(request: Request, context: RouteContext<"/api/segments/[id]/leaderboard">) {
  const limited = limitPublic(request, "leaderboard-read", 180, 60_000);
  if (limited) return limited;
  try {
    const id = idSchema.parse((await context.params).id);
    const limit = Math.min(Math.max(Number(new URL(request.url).searchParams.get("limit") ?? 20) || 20, 1), 100);
    await connectDB();
    return ok({ leaderboard: await getLeaderboard(id, limit) });
  } catch (error) {
    return handleError(error);
  }
}
