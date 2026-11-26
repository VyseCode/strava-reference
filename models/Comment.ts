import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IComment {
  _id: Types.ObjectId;
  activity: Types.ObjectId;
  author: Types.ObjectId;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    activity: { type: Schema.Types.ObjectId, ref: "Activity", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { timestamps: true, collection: "comments" },
);

commentSchema.index({ activity: 1, createdAt: -1 });
commentSchema.index({ author: 1, createdAt: -1 });

export const Comment: Model<IComment> =
  (models.Comment as Model<IComment>) || model<IComment>("Comment", commentSchema);
