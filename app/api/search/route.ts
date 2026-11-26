import { z } from "zod";
import { getSession } from "@/lib/auth";
import { handleError, limitPublic, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { searchAll } from "@/lib/queries";

const typeSchema = z.enum(["all", "athletes", "activities", "segments"]).default("all");

export async function GET(request: Request) {
  const limited = limitPublic(request, "search", 120, 60_000);
  if (limited) return limited;
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 8) || 8, 1), 20);
    await connectDB();
    const all = await searchAll(q, session?.userId ?? "", limit);
    const type = typeSchema.parse(searchParams.get("type") ?? "all");
    return ok(
      type === "all"
        ? all
        : {
            athletes: type === "athletes" ? all.athletes : [],
            activities: type === "activities" ? all.activities : [],
            segments: type === "segments" ? all.segments : [],
          },
    );
  } catch (error) {
    return handleError(error);
  }
}
