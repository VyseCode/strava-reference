import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  bio: string;
  location: string;
  weightKg: number;
  weeklyDistanceGoalM: number;
  avatarHue: number;
  activitiesCount: number;
  totalDistanceM: number;
  totalDurationS: number;
  totalElevationM: number;
  totalCalories: number;
  followersCount: number;
  followingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false },
    bio: { type: String, default: "", maxlength: 600 },
    location: { type: String, default: "", maxlength: 120 },
    weightKg: { type: Number, default: 70, min: 25, max: 250 },
    weeklyDistanceGoalM: { type: Number, default: 50000, min: 0, max: 1000000 },
    avatarHue: { type: Number, default: 158, min: 0, max: 360 },
    activitiesCount: { type: Number, default: 0, min: 0 },
    totalDistanceM: { type: Number, default: 0, min: 0 },
    totalDurationS: { type: Number, default: 0, min: 0 },
    totalElevationM: { type: Number, default: 0, min: 0 },
    totalCalories: { type: Number, default: 0, min: 0 },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: "users" },
);

userSchema.index({ name: "text", bio: "text", location: "text" });
userSchema.index({ createdAt: -1 });

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", userSchema);
