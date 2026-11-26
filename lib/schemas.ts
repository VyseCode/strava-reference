import { z } from "zod";
import { ACTIVITY_TYPES, PRIVACY_LEVELS } from "@/models/Activity";

const coordinates = {
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
};

export const activityCreateSchema = z.object({
  title: z.string().trim().min(2, "Give the activity a title").max(120),
  type: z.enum(ACTIVITY_TYPES),
  privacy: z.enum(PRIVACY_LEVELS).default("public"),
  description: z.string().trim().max(2000).default(""),
  distanceM: z.number().min(0, "Distance cannot be negative").max(10_000_000),
  durationS: z.number().min(1, "Duration must be positive").max(604_800),
  elevationM: z.number().min(0, "Elevation gain cannot be negative").max(100_000).default(0),
  startDate: z.coerce.date().refine(
    (date) => !Number.isNaN(date.getTime()),
    "Enter a valid date",
  ),
  startLat: coordinates.lat.optional(),
  startLon: coordinates.lon.optional(),
  endLat: coordinates.lat.optional(),
  endLon: coordinates.lon.optional(),
});

export const activityUpdateSchema = activityCreateSchema.partial();

export const gpxUploadSchema = z.object({
  gpx: z.string().min(10, "The GPX file is empty"),
  title: z.string().trim().min(2).max(120).optional(),
  type: z.enum(ACTIVITY_TYPES).default("Run"),
  privacy: z.enum(PRIVACY_LEVELS).default("public"),
  description: z.string().trim().max(2000).default(""),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write a comment first").max(500),
});

export const segmentCreateSchema = z.object({
  name: z.string().trim().min(3, "Give the segment a name").max(120),
  description: z.string().trim().max(800).default(""),
  startLat: coordinates.lat,
  startLon: coordinates.lon,
  endLat: coordinates.lat,
  endLon: coordinates.lon,
  radiusM: z.number().min(20).max(2000).default(250),
  surface: z.string().trim().min(2).max(40).default("Road"),
});

export const challengeCreateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1200).default(""),
  type: z.enum(["distance", "elevation", "activities", "duration"]),
  target: z.number().positive().max(100_000_000),
  unit: z.string().trim().min(1).max(20),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
});

export const goalUpsertSchema = z.object({
  type: z.enum(["weeklyDistance", "weeklyActivities", "monthlyDistance"]),
  target: z.number().min(0).max(100_000_000),
});
