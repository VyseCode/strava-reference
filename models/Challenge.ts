import { Schema, model, models, type Model, type Types } from "mongoose";

export const CHALLENGE_TYPES = ["distance", "elevation", "activities", "duration"] as const;
export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

export interface IChallenge {
  _id: Types.ObjectId;
  name: string;
  description: string;
  creator: Types.ObjectId;
  type: ChallengeType;
  target: number;
  unit: string;
  startDate: Date;
  endDate: Date;
  participantsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const challengeSchema = new Schema<IChallenge>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 1200 },
    creator: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: CHALLENGE_TYPES, required: true },
    target: { type: Number, required: true, min: 1, max: 100000000 },
    unit: { type: String, required: true, maxlength: 20 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    participantsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: "challenges" },
);

challengeSchema.index({ startDate: 1, endDate: -1 });
challengeSchema.index({ participantsCount: -1, startDate: -1 });
challengeSchema.index({ name: "text", description: "text" });
challengeSchema.index({ creator: 1, createdAt: -1 });

export const Challenge: Model<IChallenge> =
  (models.Challenge as Model<IChallenge>) || model<IChallenge>("Challenge", challengeSchema);
