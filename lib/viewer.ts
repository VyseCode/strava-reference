import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  avatarHue: number;
};

export async function getViewer(): Promise<Viewer | null> {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) return null;
  await connectDB();
  const user = (await User.findById(session.userId)
    .select("name email avatarHue")
    .lean()) as unknown as {
    _id: Types.ObjectId;
    name: string;
    email: string;
    avatarHue?: number;
  } | null;
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatarHue: user.avatarHue ?? 158,
  };
}
