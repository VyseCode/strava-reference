import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Goal } from "@/models/Goal";
import { goalUpsertSchema } from "@/lib/schemas";
import { periodKeys } from "@/lib/periods";
import { computeGoalProgress } from "@/lib/progress";
import { getGoals } from "@/lib/queries";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    await connectDB();
    return ok({ goals: await getGoals(session.userId) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = goalUpsertSchema.parse(await readJson(request));
    await connectDB();
    const periods = periodKeys();
    const periodKey = body.type === "monthlyDistance" ? periods.month : periods.week;
    const progress = await computeGoalProgress(session.userId, body.type, periodKey);
    const goal = await Goal.findOneAndUpdate(
      { user: session.userId, type: body.type, periodKey },
      {
        $set: {
          target: body.target,
          progress,
          completedAt: progress >= body.target ? new Date() : null,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    return ok({ goalId: goal?._id.toString() ?? null }, 201);
  } catch (error) {
    return handleError(error);
  }
}
