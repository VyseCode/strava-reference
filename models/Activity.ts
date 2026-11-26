import { Schema, model, models, type Model, type Types } from "mongoose";

export const ACTIVITY_TYPES = ["Run", "Ride", "Walk", "Hike", "Swim", "Workout"] as const;
export const PRIVACY_LEVELS = ["public", "followers", "private"] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export type Privacy = (typeof PRIVACY_LEVELS)[number];

export type GeoPoint = { type: "Point"; coordinates: [number, number] };

export interface ITrackPoint {
  lat: number;
  lon: number;
  ele: number;
  t: number;
}

export interface IActivity {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  title: string;
  type: ActivityType;
  privacy: Privacy;
  description: string;
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
  avgPaceSecPerKm: number | null;
  avgSpeedKmh: number | null;
  startDate: Date;
  source: "manual" | "gpx";
  checksum: string;
  gpxFileName: string;
  points: ITrackPoint[];
  startGeo: GeoPoint;
  endGeo: GeoPoint;
  kudosCount: number;
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const MAX_POINTS = 500;

const trackPointSchema = new Schema<ITrackPoint>(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lon: { type: Number, required: true, min: -180, max: 180 },
    ele: { type: Number, required: true, default: 0 },
    t: { type: Number, required: true, default: 0 },
  },
  { _id: false },
);

const geoPointSchema = new Schema<GeoPoint>(
  {
    type: { type: String, enum: ["Point"], default: "Point", required: true },
    coordinates: { type: [Number], default: [0, 0], required: true },
  },
  { _id: false },
);

const activitySchema = new Schema<IActivity>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    privacy: { type: String, enum: PRIVACY_LEVELS, required: true, default: "public" },
    description: { type: String, default: "", maxlength: 2000 },
    distanceM: { type: Number, required: true, min: 0, max: 10000000 },
    durationS: { type: Number, required: true, min: 1, max: 604800 },
    elevationM: { type: Number, required: true, min: 0, default: 0 },
    calories: { type: Number, required: true, min: 0, default: 0 },
    avgPaceSecPerKm: { type: Number, min: 0, default: null },
    avgSpeedKmh: { type: Number, min: 0, default: null },
    startDate: { type: Date, required: true },
    source: { type: String, enum: ["manual", "gpx"], required: true, default: "manual" },
    checksum: { type: String, required: true },
    gpxFileName: { type: String, default: "" },
    points: {
      type: [trackPointSchema],
      default: [],
      validate: {
        validator: (value: ITrackPoint[]) => value.length <= MAX_POINTS,
        message: `An activity may store at most ${MAX_POINTS} track points`,
      },
    },
    startGeo: { type: geoPointSchema, default: () => ({ type: "Point", coordinates: [0, 0] }) },
    endGeo: { type: geoPointSchema, default: () => ({ type: "Point", coordinates: [0, 0] }) },
    kudosCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: "activities" },
);

activitySchema.index({ owner: 1, checksum: 1 }, { unique: true });
activitySchema.index({ owner: 1, startDate: -1 });
activitySchema.index({ privacy: 1, startDate: -1 });
activitySchema.index({ type: 1, startDate: -1 });
activitySchema.index({ startDate: -1 });
activitySchema.index({ startGeo: "2dsphere" });
activitySchema.index({ endGeo: "2dsphere" });
activitySchema.index({ title: "text", description: "text" });

export const Activity: Model<IActivity> =
  (models.Activity as Model<IActivity>) || model<IActivity>("Activity", activitySchema);
