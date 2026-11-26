import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  avatarHue: number;
  bio: string;
  location: string;
  weightKg: number;
  weeklyDistanceGoalM: number;
};

export async function getViewer(): Promise<Viewer | null> {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) return null;
  await connectDB();
  const user = (await User.findById(session.userId)
    .select("name email avatarHue bio location weightKg weeklyDistanceGoalM")
    .lean()) as unknown as {
    _id: Types.ObjectId;
    name: string;
    email: string;
    avatarHue?: number;
    bio?: string;
    location?: string;
    weightKg?: number;
    weeklyDistanceGoalM?: number;
  } | null;
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatarHue: user.avatarHue ?? 158,
    bio: user.bio ?? "",
    location: user.location ?? "",
    weightKg: user.weightKg ?? 70,
    weeklyDistanceGoalM: user.weeklyDistanceGoalM ?? 50000,
  };
}
