import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getChallenge } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid challenge id");

export async function GET(request: Request, context: RouteContext<"/api/challenges/[id]">) {
  try {
    const session = await getSession();
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const challenge = await getChallenge(id, session?.userId ?? "");
    if (!challenge) return fail("Challenge not found", 404);
    return ok({ challenge });
  } catch (error) {
    return handleError(error);
  }
}
