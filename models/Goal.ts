import { Schema, model, models, type Model, type Types } from "mongoose";

export const GOAL_TYPES = ["weeklyDistance", "weeklyActivities", "monthlyDistance"] as const;
export type GoalType = (typeof GOAL_TYPES)[number];

export interface IGoal {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: GoalType;
  periodKey: string;
  target: number;
  progress: number;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: GOAL_TYPES, required: true },
    periodKey: { type: String, required: true, trim: true },
    target: { type: Number, required: true, min: 0, max: 100000000 },
    progress: { type: Number, default: 0, min: 0 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "goals" },
);

goalSchema.index({ user: 1, type: 1, periodKey: 1 }, { unique: true });
goalSchema.index({ user: 1, periodKey: -1 });

export const Goal: Model<IGoal> =
  (models.Goal as Model<IGoal>) || model<IGoal>("Goal", goalSchema);
