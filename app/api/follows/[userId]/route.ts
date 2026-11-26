import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { isFollowing } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid athlete id");

export async function POST(_request: Request, context: RouteContext<"/api/follows/[userId]">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).userId);
    if (id === session.userId) return fail("You cannot follow yourself", 400);
    await connectDB();
    if (!(await User.exists({ _id: id }))) return fail("Athlete not found", 404);

    const existing = await Follow.findOne({ follower: session.userId, following: id })
      .select("_id")
      .lean();
    let following: boolean;
    if (existing) {
      await Follow.deleteOne({ _id: existing._id });
      await User.updateOne(
        { _id: id, followersCount: { $gt: 0 } },
        { $inc: { followersCount: -1 } },
      );
      await User.updateOne(
        { _id: session.userId, followingCount: { $gt: 0 } },
        { $inc: { followingCount: -1 } },
      );
      following = false;
    } else {
      try {
        await Follow.create({
          follower: new Types.ObjectId(session.userId),
          following: new Types.ObjectId(id),
        });
      } catch (error) {
        if (isDuplicateKey(error)) return ok({ following: true });
        throw error;
      }
      await User.updateOne({ _id: id }, { $inc: { followersCount: 1 } });
      await User.updateOne({ _id: session.userId }, { $inc: { followingCount: 1 } });
      following = true;
    }
    return ok({ following });
  } catch (error) {
    return handleError(error);
  }
}

export async function GET(_request: Request, context: RouteContext<"/api/follows/[userId]">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).userId);
    await connectDB();
    return ok({ following: await isFollowing(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}
