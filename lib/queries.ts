import { Types } from "mongoose";
import { Activity, type ActivityType, type ITrackPoint, type Privacy } from "@/models/Activity";
import { Challenge } from "@/models/Challenge";
import { ChallengeJoin } from "@/models/ChallengeJoin";
import { Comment } from "@/models/Comment";
import { Follow } from "@/models/Follow";
import { Goal } from "@/models/Goal";
import { Kudos } from "@/models/Kudos";
import { Segment } from "@/models/Segment";
import { User } from "@/models/User";
import { elevationProfile, splits } from "@/lib/geo";
import { isoWeekKey, monthKey, periodKeys } from "@/lib/periods";
import type {
  ActivityDetail,
  ActivityPage,
  ActivitySummary,
  AthleteDTO,
  AthleteMini,
  ChallengeDTO,
  CommentDTO,
  GoalDTO,
  LeaderboardEntry,
  SearchResults,
  SegmentDTO,
  StatsDTO,
} from "@/lib/types";

type LeanUser = {
  _id: Types.ObjectId;
  name: string;
  bio?: string;
  location?: string;
  avatarHue?: number;
  createdAt: Date;
  activitiesCount?: number;
  totalDistanceM?: number;
  totalDurationS?: number;
  totalElevationM?: number;
  totalCalories?: number;
  followersCount?: number;
  followingCount?: number;
};

type LeanActivity = {
  _id: Types.ObjectId;
  owner: LeanUser | Types.ObjectId | null;
  title: string;
  type: ActivityType;
  privacy: Privacy;
  description?: string;
  startDate: Date;
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
  avgPaceSecPerKm: number | null;
  avgSpeedKmh: number | null;
  kudosCount: number;
  commentsCount: number;
  source: "manual" | "gpx";
  points?: ITrackPoint[];
};

type LeanSegment = {
  _id: Types.ObjectId;
  name: string;
  description?: string;
  surface?: string;
  distanceM?: number;
  radiusM: number;
  start: { lat: number; lon: number };
  end: { lat: number; lon: number };
  startGeo: { coordinates: [number, number] };
  endGeo: { coordinates: [number, number] };
  creator: LeanUser | Types.ObjectId | null;
};

function isLeanUser(value: LeanUser | Types.ObjectId | null): value is LeanUser {
  return value !== null && value instanceof Types.ObjectId === false && "name" in value;
}

export function toAthleteMini(user: LeanUser | null): AthleteMini {
  if (!user) return { id: "", name: "Former athlete", avatarHue: 158, location: "" };
  return {
    id: user._id.toString(),
    name: user.name,
    avatarHue: user.avatarHue ?? 158,
    location: user.location ?? "",
  };
}

export async function athleteMiniMap(ids: Types.ObjectId[]): Promise<Map<string, AthleteMini>> {
  const map = new Map<string, AthleteMini>();
  const unique = Array.from(new Set(ids.map((id) => id.toString())))
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));
  if (unique.length === 0) return map;
  const users = (await User.find({ _id: { $in: unique } })
    .select("name avatarHue location")
    .lean()) as unknown as LeanUser[];
  for (const user of users) map.set(user._id.toString(), toAthleteMini(user));
  return map;
}

export async function isFollowing(viewerId: string, otherId: string): Promise<boolean> {
  if (!viewerId || viewerId === otherId || !Types.ObjectId.isValid(viewerId)) return false;
  return Boolean(await Follow.exists({ follower: viewerId, following: otherId }));
}

export async function followedIds(viewerId: string): Promise<string[]> {
  if (!Types.ObjectId.isValid(viewerId)) return [];
  const docs = (await Follow.find({ follower: viewerId })
    .select("following")
    .lean()) as unknown as Array<{ following: Types.ObjectId }>;
  return docs.map((doc) => doc.following.toString());
}

export async function viewerKudos(ids: Types.ObjectId[], viewerId: string): Promise<Set<string>> {
  const set = new Set<string>();
  if (!Types.ObjectId.isValid(viewerId) || ids.length === 0) return set;
  const docs = (await Kudos.find({ user: viewerId, activity: { $in: ids } })
    .select("activity")
    .lean()) as unknown as Array<{ activity: Types.ObjectId }>;
  for (const doc of docs) set.add(doc.activity.toString());
  return set;
}

export async function getAthlete(id: string, viewerId = ""): Promise<AthleteDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const user = (await User.findById(id)
    .select(
      "name bio location avatarHue createdAt activitiesCount totalDistanceM totalDurationS totalElevationM totalCalories followersCount followingCount",
    )
    .lean()) as unknown as LeanUser | null;
  if (!user) return null;
  return {
    ...toAthleteMini(user),
    bio: user.bio ?? "",
    joinedAt: user.createdAt.toISOString(),
    isFollowing: await isFollowing(viewerId, id),
    stats: {
      activities: user.activitiesCount ?? 0,
      distanceM: user.totalDistanceM ?? 0,
      durationS: user.totalDurationS ?? 0,
      elevationM: user.totalElevationM ?? 0,
      calories: user.totalCalories ?? 0,
      followers: user.followersCount ?? 0,
      following: user.followingCount ?? 0,
    },
  };
}

function toSummary(activity: LeanActivity, kudos: Set<string>): ActivitySummary {
  const athlete = toAthleteMini(isLeanUser(activity.owner) ? activity.owner : null);
  return {
    id: activity._id.toString(),
    title: activity.title,
    type: activity.type,
    privacy: activity.privacy,
    startDate: activity.startDate.toISOString(),
    distanceM: activity.distanceM,
    durationS: activity.durationS,
    elevationM: activity.elevationM,
    calories: activity.calories,
    avgPaceSecPerKm: activity.avgPaceSecPerKm,
    avgSpeedKmh: activity.avgSpeedKmh,
    kudosCount: activity.kudosCount,
    commentsCount: activity.commentsCount,
    source: activity.source,
    viewerKudos: kudos.has(activity._id.toString()),
    athlete,
  };
}

function visibilityFilter(viewerId: string, following: string[]): Record<string, unknown> {
  const or: Array<Record<string, unknown>> = [{ privacy: "public" }];
  if (viewerId && Types.ObjectId.isValid(viewerId)) {
    or.push({ owner: new Types.ObjectId(viewerId) });
    if (following.length > 0) {
      or.push({
        privacy: "followers",
        owner: { $in: following.map((id) => new Types.ObjectId(id)) },
      });
    }
  }
  return { $or: or };
}

export type ActivityListOptions = {
  viewerId?: string;
  scope?: "feed" | "mine" | "public" | "following" | "all";
  athleteId?: string;
  type?: ActivityType;
  q?: string;
  sort?: "newest" | "distance" | "duration";
  limit?: number;
  cursor?: string;
  page?: number;
};

export async function getActivities(options: ActivityListOptions = {}): Promise<ActivityPage> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const page = Math.min(Math.max(options.page ?? 1, 1), 100);
  const filter: Record<string, unknown> = {};
  const viewerId = options.viewerId ?? "";

  if (options.scope === "mine") {
    if (!Types.ObjectId.isValid(viewerId)) {
      return { items: [], nextCursor: null, total: 0 };
    }
    filter.owner = new Types.ObjectId(viewerId);
  } else if (options.scope === "all") {
    // Admin-style view is intentionally not exposed; fall through to public.
    Object.assign(filter, visibilityFilter("", []));
  } else {
    const following = await followedIds(viewerId);
    const scoped =
      options.scope === "following" && following.length > 0
        ? {
            $or: [
              { owner: { $in: following.map((id) => new Types.ObjectId(id)) }, privacy: { $in: ["public", "followers"] } },
              { owner: new Types.ObjectId(viewerId) },
            ],
          }
        : visibilityFilter(viewerId, following);
    Object.assign(filter, scoped);
  }

  if (options.athleteId && Types.ObjectId.isValid(options.athleteId)) {
    filter.owner = new Types.ObjectId(options.athleteId);
    if (options.athleteId !== viewerId && options.scope !== "public") {
      const visible = visibilityFilter(viewerId, await followedIds(viewerId));
      filter.$and = [visible];
    }
  }
  if (options.type) filter.type = options.type;
  if (options.q?.trim()) {
    filter.title = { $regex: options.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }
  if (options.cursor && Types.ObjectId.isValid(options.cursor) && options.sort !== "distance" && options.sort !== "duration") {
    filter._id = { $lt: new Types.ObjectId(options.cursor) };
  }

  const sort: Record<string, 1 | -1> =
    options.sort === "distance"
      ? { distanceM: -1, _id: -1 }
      : options.sort === "duration"
        ? { durationS: -1, _id: -1 }
        : { _id: -1 };

  const skip = options.cursor ? 0 : (page - 1) * limit;
  const docs = (await Activity.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit + 1)
    .populate("owner", "name avatarHue location")
    .select("title type privacy startDate distanceM durationS elevationM calories avgPaceSecPerKm avgSpeedKmh kudosCount commentsCount source owner")
    .lean()) as unknown as LeanActivity[];

  const hasMore = docs.length > limit;
  const pageDocs = docs.slice(0, limit);
  const kudos = await viewerKudos(
    pageDocs.map((doc) => doc._id),
    viewerId,
  );
  const total = await Activity.countDocuments(filter);
  return {
    items: pageDocs.map((doc) => toSummary(doc, kudos)),
    nextCursor:
      hasMore && options.sort !== "distance" && options.sort !== "duration"
        ? pageDocs[pageDocs.length - 1]._id.toString()
        : null,
    total,
  };
}

export async function canViewActivity(activity: LeanActivity, viewerId: string): Promise<boolean> {
  const ownerId = isLeanUser(activity.owner)
    ? activity.owner._id.toString()
    : String(activity.owner);
  if (activity.privacy === "public") return true;
  if (!viewerId || viewerId !== ownerId) {
    return activity.privacy === "followers" && (await isFollowing(viewerId, ownerId));
  }
  return true;
}

export async function getActivityDetail(
  id: string,
  viewerId: string,
): Promise<ActivityDetail | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const activity = (await Activity.findById(id)
    .populate("owner", "name avatarHue location")
    .lean()) as unknown as LeanActivity | null;
  if (!activity || !(await canViewActivity(activity, viewerId))) return null;

  const kudos = await viewerKudos([activity._id], viewerId);
  const points = activity.points ?? [];
  return {
    ...toSummary(activity, kudos),
    description: activity.description ?? "",
    points: points.map((point) => ({ lat: point.lat, lon: point.lon, ele: point.ele, t: point.t })),
    splits: splits(points),
    elevation: elevationProfile(points),
  };
}

export async function getVisibleActivityOwner(
  id: string,
  viewerId: string,
): Promise<string | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const activity = (await Activity.findById(id)
    .select("owner privacy")
    .lean()) as unknown as { owner: Types.ObjectId; privacy: Privacy } | null;
  if (!activity) return null;
  const ownerId = activity.owner.toString();
  if (activity.privacy === "public") return ownerId;
  if (viewerId === ownerId) return ownerId;
  if (activity.privacy === "followers" && (await isFollowing(viewerId, ownerId))) {
    return ownerId;
  }
  return null;
}

export async function getActivityOwner(id: string): Promise<string | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const doc = (await Activity.findById(id).select("owner").lean()) as unknown as {
    owner: Types.ObjectId;
  } | null;
  return doc ? doc.owner.toString() : null;
}

export async function getComments(
  activityId: string,
  viewerId: string,
): Promise<CommentDTO[]> {
  const docs = (await Comment.find({ activity: activityId })
    .sort({ createdAt: 1 })
    .limit(100)
    .populate("author", "name avatarHue location")
    .select("author body createdAt")
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    body: string;
    createdAt: Date;
    author: LeanUser | null;
  }>;
  const ownerId = await getActivityOwner(activityId);
  return docs.map((doc) => ({
    id: doc._id.toString(),
    body: doc.body,
    createdAt: doc.createdAt.toISOString(),
    author: toAthleteMini(doc.author),
    canDelete:
      viewerId === doc.author?._id.toString() ||
      (Boolean(ownerId) && viewerId === ownerId),
  }));
}

export async function getKudos(activityId: string): Promise<AthleteMini[]> {
  const docs = (await Kudos.find({ activity: activityId })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "name avatarHue location")
    .select("user")
    .lean()) as unknown as Array<{ user: LeanUser | null }>;
  return docs.map((doc) => toAthleteMini(doc.user));
}

export function segmentMatchFilter(segment: {
  startGeo: { coordinates: [number, number] };
  endGeo: { coordinates: [number, number] };
  radiusM: number;
}): Record<string, unknown> {
  const radiusRad = segment.radiusM / 6371000;
  return {
    privacy: "public",
    startGeo: { $geoWithin: { $centerSphere: [segment.startGeo.coordinates, radiusRad] } },
    endGeo: { $geoWithin: { $centerSphere: [segment.endGeo.coordinates, radiusRad] } },
  };
}

export async function getSegment(id: string): Promise<SegmentDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const segment = (await Segment.findById(id)
    .populate("creator", "name avatarHue location")
    .lean()) as unknown as LeanSegment | null;
  if (!segment) return null;
  const match = segmentMatchFilter(segment);
  const [attempts, best] = await Promise.all([
    Activity.countDocuments(match),
    Activity.findOne(match)
      .sort({ durationS: 1, startDate: 1 })
      .select("durationS")
      .lean() as Promise<{ durationS: number } | null>,
  ]);
  return segmentToDTO(segment, attempts, best?.durationS ?? null);
}

function segmentToDTO(
  segment: LeanSegment,
  attempts: number,
  bestTimeS: number | null,
): SegmentDTO {
  return {
    id: segment._id.toString(),
    name: segment.name,
    description: segment.description ?? "",
    surface: segment.surface ?? "Mixed",
    distanceM: segment.distanceM ?? 0,
    radiusM: segment.radiusM,
    start: segment.start,
    end: segment.end,
    creator: toAthleteMini(isLeanUser(segment.creator) ? segment.creator : null),
    attemptCount: attempts,
    bestTimeS,
  };
}

export async function getSegments(options: {
  q?: string;
  limit?: number;
  page?: number;
  sort?: "newest" | "attempts";
} = {}): Promise<{ items: SegmentDTO[]; total: number }> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const page = Math.min(Math.max(options.page ?? 1, 1), 100);
  const filter: Record<string, unknown> = {};
  if (options.q?.trim()) {
    filter.name = {
      $regex: options.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }
  const docs = (await Segment.find(filter)
    .sort(options.sort === "attempts" ? { createdAt: -1 } : { createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate("creator", "name avatarHue location")
    .lean()) as unknown as LeanSegment[];
  const matchCounts = await Promise.all(docs.map((doc) => Activity.countDocuments(segmentMatchFilter(doc))));
  const bestTimes = await Promise.all(
    docs.map(async (doc) => {
      const best = (await Activity.findOne(segmentMatchFilter(doc))
        .sort({ durationS: 1 })
        .select("durationS")
        .lean()) as { durationS: number } | null;
      return best?.durationS ?? null;
    }),
  );
  return {
    items: docs.map((doc, index) => segmentToDTO(doc, matchCounts[index], bestTimes[index])),
    total: await Segment.countDocuments(filter),
  };
}

export async function getLeaderboard(
  segmentId: string,
  limit = 20,
): Promise<LeaderboardEntry[]> {
  if (!Types.ObjectId.isValid(segmentId)) return [];
  const segment = (await Segment.findById(segmentId).lean()) as unknown as LeanSegment | null;
  if (!segment) return [];
  const docs = (await Activity.find(segmentMatchFilter(segment))
    .sort({ durationS: 1, startDate: 1 })
    .limit(Math.min(Math.max(limit, 1), 100))
    .populate("owner", "name avatarHue location")
    .select("owner title durationS startDate")
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    owner: LeanUser | null;
    title: string;
    durationS: number;
    startDate: Date;
  }>;

  let rank = 0;
  let previousTime = Number.NaN;
  return docs.map((doc, index) => {
    if (doc.durationS !== previousTime) {
      rank = index + 1;
      previousTime = doc.durationS;
    }
    return {
      rank,
      athlete: toAthleteMini(doc.owner),
      activityId: doc._id.toString(),
      activityTitle: doc.title,
      timeS: doc.durationS,
      date: doc.startDate.toISOString(),
    };
  });
}

function challengeStatus(challenge: { startDate: Date; endDate: Date }): "upcoming" | "active" | "ended" {
  const now = Date.now();
  if (challenge.startDate.getTime() > now) return "upcoming";
  if (challenge.endDate.getTime() <= now) return "ended";
  return "active";
}

type LeanChallenge = {
  _id: Types.ObjectId;
  name: string;
  description?: string;
  type: "distance" | "elevation" | "activities" | "duration";
  target: number;
  unit: string;
  startDate: Date;
  endDate: Date;
  participantsCount: number;
  creator: LeanUser | Types.ObjectId | null;
};

async function challengeDTOs(
  docs: LeanChallenge[],
  viewerId: string,
): Promise<ChallengeDTO[]> {
  const creatorMap = await athleteMiniMap(
    docs
      .map((doc) => (isLeanUser(doc.creator) ? doc.creator._id : (doc.creator as Types.ObjectId)))
      .filter((id): id is Types.ObjectId => Boolean(id)),
  );
  const joins = Types.ObjectId.isValid(viewerId)
    ? (await ChallengeJoin.find({
        user: viewerId,
        challenge: { $in: docs.map((doc) => doc._id) },
      })
        .select("challenge progress completedAt")
        .lean()) as unknown as Array<{
        challenge: Types.ObjectId;
        progress: number;
        completedAt: Date | null;
      }>
    : [];
  const joinMap = new Map(joins.map((join) => [join.challenge.toString(), join]));
  return docs.map((doc) => {
    const join = joinMap.get(doc._id.toString());
    return {
      id: doc._id.toString(),
      name: doc.name,
      description: doc.description ?? "",
      type: doc.type,
      target: doc.target,
      unit: doc.unit,
      startDate: doc.startDate.toISOString(),
      endDate: doc.endDate.toISOString(),
      status: challengeStatus(doc),
      participantsCount: doc.participantsCount,
      creator: creatorMap.get(
        isLeanUser(doc.creator)
          ? doc.creator._id.toString()
          : String(doc.creator ?? ""),
      ) ?? { id: "", name: "Waypoint", avatarHue: 158, location: "" },
      joined: Boolean(join),
      myProgress: join?.progress ?? 0,
      completed: Boolean(join?.completedAt),
    };
  });
}

export async function getChallenges(
  viewerId: string,
  options: { status?: "all" | "active" | "upcoming" | "ended"; limit?: number; page?: number } = {},
): Promise<{ items: ChallengeDTO[]; total: number }> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const page = Math.min(Math.max(options.page ?? 1, 1), 100);
  const now = new Date();
  const filter: Record<string, unknown> = {};
  if (options.status === "active") {
    filter.startDate = { $lte: now };
    filter.endDate = { $gt: now };
  } else if (options.status === "upcoming") {
    filter.startDate = { $gt: now };
  } else if (options.status === "ended") {
    filter.endDate = { $lte: now };
  }
  const docs = (await Challenge.find(filter)
    .sort({ startDate: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate("creator", "name avatarHue location")
    .lean()) as unknown as LeanChallenge[];
  return {
    items: await challengeDTOs(docs, viewerId),
    total: await Challenge.countDocuments(filter),
  };
}

export async function getChallenge(
  id: string,
  viewerId: string,
): Promise<ChallengeDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const doc = (await Challenge.findById(id)
    .populate("creator", "name avatarHue location")
    .lean()) as unknown as LeanChallenge | null;
  if (!doc) return null;
  return (await challengeDTOs([doc], viewerId))[0];
}

export async function getChallengeLeaderboard(
  id: string,
  limit = 20,
): Promise<Array<{ rank: number; athlete: AthleteMini; progress: number; completed: boolean }>> {
  const docs = (await ChallengeJoin.find({ challenge: id })
    .sort({ progress: -1, joinedAt: 1 })
    .limit(Math.min(Math.max(limit, 1), 100))
    .populate("user", "name avatarHue location")
    .select("user progress completedAt")
    .lean()) as unknown as Array<{
    user: LeanUser | null;
    progress: number;
    completedAt: Date | null;
  }>;
  let rank = 0;
  let previous = Number.NaN;
  return docs.map((doc, index) => {
    if (doc.progress !== previous) {
      rank = index + 1;
      previous = doc.progress;
    }
    return {
      rank,
      athlete: toAthleteMini(doc.user),
      progress: doc.progress,
      completed: Boolean(doc.completedAt),
    };
  });
}

export async function getGoals(userId: string): Promise<GoalDTO[]> {
  const periods = periodKeys();
  const docs = (await Goal.find({ user: userId, periodKey: { $in: [periods.week, periods.month] } })
    .sort({ periodKey: 1, type: 1 })
    .limit(20)
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    type: GoalDTO["type"];
    periodKey: string;
    target: number;
    progress: number;
    completedAt: Date | null;
  }>;
  return docs.map((doc) => ({
    id: doc._id.toString(),
    type: doc.type,
    periodKey: doc.periodKey,
    target: doc.target,
    progress: doc.progress,
    percent: doc.target > 0 ? Math.min(100, Math.round((doc.progress / doc.target) * 100)) : 0,
    completed: Boolean(doc.completedAt),
  }));
}

type LeanStatsActivity = {
  startDate: Date;
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
  type: ActivityType;
};

export async function getStats(userId: string, weeks = 12, months = 6): Promise<StatsDTO> {
  const cutoff = new Date(Date.now() - 400 * 86400000);
  const docs = (await Activity.find({ owner: userId, startDate: { $gte: cutoff } })
    .select("startDate distanceM durationS elevationM calories type")
    .sort({ startDate: 1 })
    .limit(2000)
    .lean()) as unknown as LeanStatsActivity[];

  const weekTotals = new Map<string, { distanceM: number; durationS: number; elevationM: number; activities: number; calories: number }>();
  const monthTotals = new Map<string, { distanceM: number; durationS: number; elevationM: number; activities: number }>();
  const typeTotals = new Map<ActivityType, { count: number; distanceM: number }>();

  for (const doc of docs) {
    const week = isoWeekKey(doc.startDate);
    const month = monthKey(doc.startDate);
    const weekTotal = weekTotals.get(week) ?? { distanceM: 0, durationS: 0, elevationM: 0, activities: 0, calories: 0 };
    weekTotal.distanceM += doc.distanceM;
    weekTotal.durationS += doc.durationS;
    weekTotal.elevationM += doc.elevationM;
    weekTotal.calories += doc.calories;
    weekTotal.activities += 1;
    weekTotals.set(week, weekTotal);
    const monthTotal = monthTotals.get(month) ?? { distanceM: 0, durationS: 0, elevationM: 0, activities: 0 };
    monthTotal.distanceM += doc.distanceM;
    monthTotal.durationS += doc.durationS;
    monthTotal.elevationM += doc.elevationM;
    monthTotal.activities += 1;
    monthTotals.set(month, monthTotal);
    const typeTotal = typeTotals.get(doc.type) ?? { count: 0, distanceM: 0 };
    typeTotal.count += 1;
    typeTotal.distanceM += doc.distanceM;
    typeTotals.set(doc.type, typeTotal);
  }

  const periods = periodKeys();
  const weeklySeries = Array.from({ length: weeks }, (_, index) => {
    const date = new Date(periods.weekStart.getTime() - (weeks - 1 - index) * 7 * 86400000);
    const key = isoWeekKey(date);
    return {
      label: key.slice(-2),
      distanceM: Math.round(weekTotals.get(key)?.distanceM ?? 0),
      activities: weekTotals.get(key)?.activities ?? 0,
    };
  });
  const monthlySeries = Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(periods.monthStart.getUTCFullYear(), periods.monthStart.getUTCMonth() - (months - 1 - index), 1));
    const key = monthKey(date);
    return {
      label: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      distanceM: Math.round(monthTotals.get(key)?.distanceM ?? 0),
      elevationM: Math.round(monthTotals.get(key)?.elevationM ?? 0),
    };
  });

  const currentWeek = weekTotals.get(periods.week) ?? { distanceM: 0, durationS: 0, elevationM: 0, activities: 0, calories: 0 };
  const currentMonth = monthTotals.get(periods.month) ?? { distanceM: 0, durationS: 0, elevationM: 0, activities: 0 };
  return {
    week: { key: periods.week, ...currentWeek },
    month: { key: periods.month, ...currentMonth },
    weeklySeries,
    monthlySeries,
    byType: Array.from(typeTotals.entries()).map(([type, value]) => ({ type, ...value })),
  };
}

export async function searchAll(q: string, viewerId: string, limit = 8): Promise<SearchResults> {
  const term = q.trim().slice(0, 80);
  if (!term) return { athletes: [], activities: [], segments: [] };
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  const capped = Math.min(Math.max(limit, 1), 20);

  const [users, activities, segments] = await Promise.all([
    User.find({ $or: [{ name: regex }, { location: regex }] })
      .select("name avatarHue location")
      .limit(capped)
      .lean() as Promise<LeanUser[]>,
    Activity.find({
      ...visibilityFilter(viewerId, await followedIds(viewerId)),
      title: regex,
    })
      .sort({ _id: -1 })
      .limit(capped)
      .populate("owner", "name avatarHue location")
      .select("title type privacy startDate distanceM durationS elevationM calories avgPaceSecPerKm avgSpeedKmh kudosCount commentsCount source owner")
      .lean() as Promise<LeanActivity[]>,
    Segment.find({ name: regex })
      .limit(capped)
      .populate("creator", "name avatarHue location")
      .lean() as Promise<LeanSegment[]>,
  ]);

  const kudos = await viewerKudos(
    activities.map((activity) => activity._id),
    viewerId,
  );
  return {
    athletes: users.map(toAthleteMini),
    activities: activities.map((activity) => toSummary(activity, kudos)),
    segments: await Promise.all(
      segments.map(async (segment) =>
        segmentToDTO(segment, await Activity.countDocuments(segmentMatchFilter(segment)), null),
      ),
    ),
  };
}
