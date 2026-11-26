import { Types } from "mongoose";
import { z } from "zod";
import { handleError, limitPublic, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getChallengeLeaderboard } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid challenge id");

export async function GET(request: Request, context: RouteContext<"/api/challenges/[id]/leaderboard">) {
  const limited = limitPublic(request, "challenge-leaderboard-read", 180, 60_000);
  if (limited) return limited;
  try {
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    return ok({ leaderboard: await getChallengeLeaderboard(id, 20) });
  } catch (error) {
    return handleError(error);
  }
}
