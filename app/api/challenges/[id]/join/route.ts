import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Challenge } from "@/models/Challenge";
import { ChallengeJoin } from "@/models/ChallengeJoin";
import { syncChallengeJoinForUser } from "@/lib/progress";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid challenge id");

export async function POST(_request: Request, context: RouteContext<"/api/challenges/[id]/join">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const challenge = await Challenge.findById(id).select("endDate").lean();
    if (!challenge) return fail("Challenge not found", 404);
    if (challenge.endDate.getTime() <= Date.now()) {
      return fail("This challenge has already ended", 400);
    }

    const existing = await ChallengeJoin.exists({ challenge: id, user: session.userId });
    if (!existing) {
      try {
        await ChallengeJoin.create({ challenge: new Types.ObjectId(id), user: new Types.ObjectId(session.userId) });
        await Challenge.updateOne({ _id: id }, { $inc: { participantsCount: 1 } });
      } catch (error) {
        if (!isDuplicateKey(error)) throw error;
      }
    }
    await syncChallengeJoinForUser(session.userId, id);
    return ok({ joined: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/challenges/[id]/join">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const removed = await ChallengeJoin.deleteOne({ challenge: id, user: session.userId });
    if (removed.deletedCount > 0) {
      await Challenge.updateOne(
        { _id: id, participantsCount: { $gt: 0 } },
        { $inc: { participantsCount: -1 } },
      );
    }
    return ok({ joined: false });
  } catch (error) {
    return handleError(error);
  }
}
