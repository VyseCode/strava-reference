import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { Comment } from "@/models/Comment";
import { commentSchema } from "@/lib/schemas";
import { getComments, getVisibleActivityOwner } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid activity id");

export async function GET(_request: Request, context: RouteContext<"/api/activities/[id]/comments">) {
  try {
    const session = await getSession();
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    if (!(await getVisibleActivityOwner(id, session?.userId ?? ""))) {
      return fail("Activity not found", 404);
    }
    return ok({ comments: await getComments(id, session?.userId ?? "") });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request, context: RouteContext<"/api/activities/[id]/comments">) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const id = idSchema.parse((await context.params).id);
    const body = commentSchema.parse(await readJson(request));
    await connectDB();
    if (!(await getVisibleActivityOwner(id, session.userId))) {
      return fail("Activity not found", 404);
    }
    const comment = await Comment.create({
      activity: new Types.ObjectId(id),
      author: new Types.ObjectId(session.userId),
      body: body.body,
    });
    await Activity.updateOne({ _id: id }, { $inc: { commentsCount: 1 } });
    return ok(
      { commentId: comment._id.toString(), comments: await getComments(id, session.userId) },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
