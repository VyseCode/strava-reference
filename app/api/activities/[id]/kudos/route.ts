import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, isDuplicateKey, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { Kudos } from "@/models/Kudos";
import { getKudos, getVisibleActivityOwner, viewerKudos } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid activity id");

export async function GET(_request: Request, context: RouteContext<"/api/activities/[id]/kudos">) {
  try {
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    return ok({ kudos: await getKudos(id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(_request: Request, context: RouteContext<"/api/activities/[id]/kudos">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    await connectDB();

    const ownerId = await getVisibleActivityOwner(id, session.userId);
    if (!ownerId) return fail("Activity not found", 404);
    if (ownerId === session.userId) return fail("You cannot give yourself kudos", 400);

    const existing = await Kudos.findOne({ activity: id, user: session.userId })
      .select("_id")
      .lean();
    let liked: boolean;
    if (existing) {
      await Kudos.deleteOne({ _id: existing._id });
      await Activity.updateOne(
        { _id: id, kudosCount: { $gt: 0 } },
        { $inc: { kudosCount: -1 } },
      );
      liked = false;
    } else {
      try {
        await Kudos.create({ activity: new Types.ObjectId(id), user: new Types.ObjectId(session.userId) });
      } catch (error) {
        if (isDuplicateKey(error)) {
          const state = await viewerKudos([new Types.ObjectId(id)], session.userId);
          const count = await Activity.findById(id).select("kudosCount").lean();
          return ok({
            liked: state.has(id),
            kudosCount: (count as { kudosCount?: number } | null)?.kudosCount ?? 0,
          });
        }
        throw error;
      }
      await Activity.updateOne({ _id: id }, { $inc: { kudosCount: 1 } });
      liked = true;
    }

    const count = (await Activity.findById(id).select("kudosCount").lean()) as {
      kudosCount?: number;
    } | null;
    return ok({ liked, kudosCount: count?.kudosCount ?? 0 });
  } catch (error) {
    return handleError(error);
  }
}
