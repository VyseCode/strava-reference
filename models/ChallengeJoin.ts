import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IChallengeJoin {
  _id: Types.ObjectId;
  challenge: Types.ObjectId;
  user: Types.ObjectId;
  progress: number;
  completedAt: Date | null;
  joinedAt: Date;
  updatedAt: Date;
}

const challengeJoinSchema = new Schema<IChallengeJoin>(
  {
    challenge: { type: Schema.Types.ObjectId, ref: "Challenge", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    progress: { type: Number, default: 0, min: 0 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: true }, collection: "challengejoins" },
);

challengeJoinSchema.index({ challenge: 1, user: 1 }, { unique: true });
challengeJoinSchema.index({ user: 1, joinedAt: -1 });
challengeJoinSchema.index({ challenge: 1, progress: -1 });

export const ChallengeJoin: Model<IChallengeJoin> =
  (models.ChallengeJoin as Model<IChallengeJoin>) ||
  model<IChallengeJoin>("ChallengeJoin", challengeJoinSchema);
