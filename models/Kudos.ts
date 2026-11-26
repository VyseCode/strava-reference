import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IKudos {
  _id: Types.ObjectId;
  activity: Types.ObjectId;
  user: Types.ObjectId;
  createdAt: Date;
}

const kudosSchema = new Schema<IKudos>(
  {
    activity: { type: Schema.Types.ObjectId, ref: "Activity", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "kudos" },
);

kudosSchema.index({ activity: 1, user: 1 }, { unique: true });
kudosSchema.index({ activity: 1, createdAt: -1 });
kudosSchema.index({ user: 1, createdAt: -1 });

export const Kudos: Model<IKudos> =
  (models.Kudos as Model<IKudos>) || model<IKudos>("Kudos", kudosSchema);
