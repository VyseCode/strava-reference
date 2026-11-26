import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { getViewer } from "@/lib/viewer";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  location: z.string().trim().max(120).optional(),
  weightKg: z.number().min(25).max(250).optional(),
  weeklyDistanceGoalM: z.number().min(0).max(1_000_000).optional(),
  avatarHue: z.number().min(0).max(360).optional(),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const viewer = await getViewer();
    if (!viewer) return fail("Session expired", 401);
    return ok({ user: viewer });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = schema.parse(await readJson(request));
    await connectDB();
    if (Object.keys(body).length === 0) return fail("Nothing to update", 400);
    await User.updateOne({ _id: session.userId }, { $set: body });
    const viewer = await getViewer();
    return ok({ user: viewer });
  } catch (error) {
    return handleError(error);
  }
}
