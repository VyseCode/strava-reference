import { createHash } from "node:crypto";
import type { ActivityType, ITrackPoint } from "@/models/Activity";

export const MAX_STORED_POINTS = 500;
const MAX_GPX_POINTS = 4000;

export class GpxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GpxError";
  }
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function round(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function readAttr(tag: string, name: string): number | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(tag);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function readChild(block: string, name: string): string | null {
  const match = new RegExp(
    `<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`,
    "i",
  ).exec(block);
  return match ? match[1].trim() : null;
}

export function parseGpx(xml: string): ITrackPoint[] {
  if (!xml || !xml.trim()) throw new GpxError("The GPX file is empty");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new GpxError("GPX declarations and entities are not allowed");
  }
  if (!/<gpx\b/i.test(xml) || !/<\/gpx\s*>/i.test(xml)) {
    throw new GpxError("This is not a well-formed GPX document");
  }

  const trackPointPattern =
    /<(?:[\w-]+:)?trkpt\b([^>]*)>([\s\S]*?)<\/(?:[\w-]+:)?trkpt>/gi;
  const raw: ITrackPoint[] = [];
  let match: RegExpExecArray | null;

  while ((match = trackPointPattern.exec(xml)) !== null) {
    if (raw.length >= MAX_GPX_POINTS) break;
    const lat = readAttr(match[1], "lat");
    const lon = readAttr(match[1], "lon");
    if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new GpxError("A track point has invalid coordinates");
    }
    const eleRaw = readChild(match[2], "ele");
    const ele = eleRaw === null ? 0 : Number(eleRaw);
    if (!Number.isFinite(ele) || Math.abs(ele) > 20000) {
      throw new GpxError("A track point has an invalid elevation");
    }
    const timeRaw = readChild(match[2], "time");
    const parsedTime = timeRaw ? Date.parse(timeRaw) : Number.NaN;
    raw.push({ lat, lon, ele: round(ele, 1), t: Number.isFinite(parsedTime) ? parsedTime : 0 });
  }

  if (raw.length < 2) {
    throw new GpxError("The GPX file needs at least two track points");
  }

  let firstValid = raw.findIndex((point) => point.t > 0);
  if (firstValid === -1) firstValid = 0;
  const baseTime = raw[firstValid].t || Date.UTC(2026, 0, 1, 7, 0, 0);
  let previous = baseTime;
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i].t <= previous) raw[i].t = previous + 1000;
    previous = raw[i].t;
  }
  return raw;
}

export function subsample(points: ITrackPoint[], max = MAX_STORED_POINTS): ITrackPoint[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  const result: ITrackPoint[] = [];
  for (let i = 0; i < max; i += 1) result.push(points[Math.round(i * step)]);
  return result;
}

export function computeFromPoints(points: ITrackPoint[]): {
  distanceM: number;
  durationS: number;
  elevationM: number;
} {
  let distanceM = 0;
  let elevationM = 0;
  for (let i = 1; i < points.length; i += 1) {
    const segment = haversineMeters(
      points[i - 1].lat,
      points[i - 1].lon,
      points[i].lat,
      points[i].lon,
    );
    if (segment <= 1000) distanceM += segment;
    const gain = points[i].ele - points[i - 1].ele;
    if (gain > 0.5) elevationM += gain;
  }
  const durationS = Math.max(1, (points[points.length - 1].t - points[0].t) / 1000);
  return { distanceM: round(distanceM), durationS: round(durationS), elevationM: round(elevationM) };
}

function metFor(type: ActivityType, speedKmh: number, elevationM: number, durationS: number): number {
  switch (type) {
    case "Run":
      return Math.min(18, Math.max(6, 6 + speedKmh * 0.45));
    case "Ride":
      return Math.min(15, Math.max(4, 4 + speedKmh * 0.35));
    case "Walk":
      return Math.min(8, Math.max(2.5, 2.5 + speedKmh * 1.1));
    case "Hike": {
      const climbPerHour = elevationM / Math.max(0.25, durationS / 3600);
      return Math.min(12, 5.5 + climbPerHour / 250);
    }
    case "Swim":
      return Math.min(14, Math.max(6, 6 + speedKmh * 0.8));
    default:
      return 6;
  }
}

export function estimateCalories(
  type: ActivityType,
  durationS: number,
  distanceM: number,
  weightKg: number,
  elevationM = 0,
): number {
  const hours = Math.max(0.01, durationS / 3600);
  const speedKmh = distanceM / 1000 / hours;
  const met = metFor(type, speedKmh, elevationM, durationS);
  return Math.round((met * 3.5 * weightKg * hours) / 200);
}

export function deriveMetrics(
  type: ActivityType,
  distanceM: number,
  durationS: number,
  elevationM: number,
  weightKg: number,
): {
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
  avgPaceSecPerKm: number | null;
  avgSpeedKmh: number | null;
} {
  const safeDistance = Math.max(0, round(distanceM));
  const safeDuration = Math.max(1, round(durationS));
  const safeElevation = Math.max(0, round(elevationM));
  return {
    distanceM: safeDistance,
    durationS: safeDuration,
    elevationM: safeElevation,
    calories: estimateCalories(type, safeDuration, safeDistance, weightKg, safeElevation),
    avgPaceSecPerKm:
      safeDistance > 0 ? round(safeDuration / (safeDistance / 1000)) : null,
    avgSpeedKmh: safeDistance > 0 ? round(safeDistance / 1000 / (safeDuration / 3600), 2) : null,
  };
}

export function splits(
  points: ITrackPoint[],
): Array<{ km: number; seconds: number; pace: number; gainM: number }> {
  if (points.length < 2) return [];
  const result: Array<{ km: number; seconds: number; pace: number; gainM: number }> = [];
  let cumulative = 0;
  let splitStart = points[0].t;
  let splitGain = 0;
  let nextKm = 1;

  for (let i = 1; i < points.length; i += 1) {
    const segment = haversineMeters(
      points[i - 1].lat,
      points[i - 1].lon,
      points[i].lat,
      points[i].lon,
    );
    const usable = segment <= 1000 ? segment : 0;
    const gain = points[i].ele - points[i - 1].ele;
    if (gain > 0.5) splitGain += gain;

    while (cumulative + usable >= nextKm * 1000 && nextKm <= 100) {
      const needed = nextKm * 1000 - cumulative;
      const fraction = usable > 0 ? needed / usable : 0;
      const crossedAt = points[i - 1].t + (points[i].t - points[i - 1].t) * fraction;
      const seconds = Math.max(1, (crossedAt - splitStart) / 1000);
      result.push({
        km: nextKm,
        seconds: round(seconds),
        pace: round(seconds),
        gainM: round(splitGain),
      });
      splitStart = crossedAt;
      splitGain = 0;
      nextKm += 1;
    }
    cumulative += usable;
  }
  return result;
}

export function elevationProfile(points: ITrackPoint[], buckets = 40): number[] {
  if (points.length === 0) return [];
  const profile: number[] = [];
  for (let i = 0; i < buckets; i += 1) {
    const from = Math.floor((i * (points.length - 1)) / buckets);
    const to = Math.max(from + 1, Math.floor(((i + 1) * (points.length - 1)) / buckets));
    let peak = points[from].ele;
    for (let j = from; j < to && j < points.length; j += 1) {
      peak = Math.max(peak, points[j].ele);
    }
    profile.push(round(peak));
  }
  return profile;
}

export function gpxChecksum(xml: string): string {
  return createHash("sha256")
    .update(xml.replace(/\s+/g, " ").trim())
    .digest("hex");
}
