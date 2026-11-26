import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Segment } from "@/models/Segment";
import { getLeaderboard, getSegment } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid segment id");

export async function GET(_request: Request, context: RouteContext<"/api/segments/[id]">) {
  try {
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const segment = await getSegment(id);
    if (!segment) return fail("Segment not found", 404);
    return ok({ segment, leaderboard: await getLeaderboard(id, 20) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/segments/[id]">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const segment = await Segment.findById(id).select("creator").lean();
    if (!segment) return fail("Segment not found", 404);
    if (segment.creator.toString() !== session.userId) {
      return fail("Only the creator can remove a segment", 403);
    }
    await Segment.deleteOne({ _id: id });
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
