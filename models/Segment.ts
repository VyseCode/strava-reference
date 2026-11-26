import { Schema, model, models, type Model, type Types } from "mongoose";
import type { GeoPoint } from "./Activity";

export interface ISegment {
  _id: Types.ObjectId;
  name: string;
  description: string;
  creator: Types.ObjectId;
  start: { lat: number; lon: number };
  end: { lat: number; lon: number };
  startGeo: GeoPoint;
  endGeo: GeoPoint;
  radiusM: number;
  distanceM: number;
  surface: string;
  createdAt: Date;
  updatedAt: Date;
}

const geoPointSchema = new Schema<GeoPoint>(
  {
    type: { type: String, enum: ["Point"], default: "Point", required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

const segmentSchema = new Schema<ISegment>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 800 },
    creator: { type: Schema.Types.ObjectId, ref: "User", required: true },
    start: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lon: { type: Number, required: true, min: -180, max: 180 },
    },
    end: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lon: { type: Number, required: true, min: -180, max: 180 },
    },
    startGeo: { type: geoPointSchema, required: true },
    endGeo: { type: geoPointSchema, required: true },
    radiusM: { type: Number, required: true, min: 20, max: 2000, default: 250 },
    distanceM: { type: Number, default: 0, min: 0 },
    surface: { type: String, default: "Mixed", maxlength: 40 },
  },
  { timestamps: true, collection: "segments" },
);

segmentSchema.index({ startGeo: "2dsphere" });
segmentSchema.index({ endGeo: "2dsphere" });
segmentSchema.index({ name: "text", description: "text" });
segmentSchema.index({ creator: 1, createdAt: -1 });
segmentSchema.index({ createdAt: -1 });

export const Segment: Model<ISegment> =
  (models.Segment as Model<ISegment>) || model<ISegment>("Segment", segmentSchema);
