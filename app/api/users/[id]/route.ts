import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getAthlete } from "@/lib/queries";

const idSchema = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value), "Invalid athlete id");

export async function GET(_request: Request, context: RouteContext<"/api/users/[id]">) {
  try {
    const session = await getSession();
    const id = idSchema.parse((await context.params).id);
    await connectDB();
    const athlete = await getAthlete(id, session?.userId ?? "");
    if (!athlete) return fail("Athlete not found", 404);
    return ok({ athlete });
  } catch (error) {
    return handleError(error);
  }
}
