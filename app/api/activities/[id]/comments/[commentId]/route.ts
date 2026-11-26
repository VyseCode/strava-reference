import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Activity } from "@/models/Activity";
import { Comment } from "@/models/Comment";

const schema = z.object({
  activityId: z.string().refine((value) => Types.ObjectId.isValid(value), "Invalid activity id"),
  commentId: z.string().refine((value) => Types.ObjectId.isValid(value), "Invalid comment id"),
});

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/activities/[id]/comments/[commentId]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const params = await context.params;
    const { activityId, commentId } = schema.parse({
      activityId: params.id,
      commentId: params.commentId,
    });
    await connectDB();
    const comment = (await Comment.findById(commentId)
      .select("author activity")
      .lean()) as unknown as { author: Types.ObjectId; activity: Types.ObjectId } | null;
    if (!comment || comment.activity.toString() !== activityId) {
      return fail("Comment not found", 404);
    }
    const activity = (await Activity.findById(activityId)
      .select("owner")
      .lean()) as unknown as { owner: Types.ObjectId } | null;
    const isAuthor = comment.author.toString() === session.userId;
    const isActivityOwner = activity?.owner.toString() === session.userId;
    if (!isAuthor && !isActivityOwner) {
      return fail("You can only remove your own comment", 403);
    }
    await Comment.deleteOne({ _id: commentId });
    await Activity.updateOne(
      { _id: activityId, commentsCount: { $gt: 0 } },
      { $inc: { commentsCount: -1 } },
    );
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
