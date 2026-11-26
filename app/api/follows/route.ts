import { Types } from "mongoose";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Follow } from "@/models/Follow";
import { athleteMiniMap } from "@/lib/queries";
import type { AthleteMini } from "@/lib/types";

const directionSchema = z.enum(["following", "followers"]).default("following");

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const direction = directionSchema.safeParse(
      new URL(request.url).searchParams.get("direction") ?? "following",
    );
    const limit = Math.min(
      Math.max(Number(new URL(request.url).searchParams.get("limit") ?? 50) || 50, 1),
      100,
    );
    await connectDB();
    const field = direction.success && direction.data === "followers" ? "follower" : "following";
    const docs = (await Follow.find({ [field]: session.userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("follower following")
      .lean()) as unknown as Array<{ follower: Types.ObjectId; following: Types.ObjectId }>;
    const ids = docs.map((doc) => (field === "follower" ? doc.follower : doc.following));
    const map = await athleteMiniMap(ids);
    const athletes: AthleteMini[] = ids
      .map((id) => map.get(id.toString()))
      .filter((item): item is AthleteMini => Boolean(item));
    return ok({ athletes });
  } catch (error) {
    return handleError(error);
  }
}
