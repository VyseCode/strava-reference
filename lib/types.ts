export type ActivityType = "Run" | "Ride" | "Walk" | "Hike" | "Swim" | "Workout";
export type Privacy = "public" | "followers" | "private";

export type AthleteMini = {
  id: string;
  name: string;
  avatarHue: number;
  location: string;
};

export type AthleteDTO = AthleteMini & {
  bio: string;
  joinedAt: string;
  isFollowing: boolean;
  stats: {
    activities: number;
    distanceM: number;
    durationS: number;
    elevationM: number;
    calories: number;
    followers: number;
    following: number;
  };
};

export type TrackPointDTO = { lat: number; lon: number; ele: number; t: number };

export type ActivitySummary = {
  id: string;
  title: string;
  type: ActivityType;
  privacy: Privacy;
  startDate: string;
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
  avgPaceSecPerKm: number | null;
  avgSpeedKmh: number | null;
  kudosCount: number;
  commentsCount: number;
  source: "manual" | "gpx";
  viewerKudos: boolean;
  athlete: AthleteMini;
};

export type ActivityDetail = ActivitySummary & {
  description: string;
  points: TrackPointDTO[];
  splits: Array<{ km: number; seconds: number; pace: number; gainM: number }>;
  elevation: number[];
};

export type ActivityPage = {
  items: ActivitySummary[];
  nextCursor: string | null;
  total: number;
};

export type CommentDTO = {
  id: string;
  body: string;
  createdAt: string;
  author: AthleteMini;
  canDelete: boolean;
};

export type SegmentDTO = {
  id: string;
  name: string;
  description: string;
  surface: string;
  distanceM: number;
  radiusM: number;
  start: { lat: number; lon: number };
  end: { lat: number; lon: number };
  creator: AthleteMini;
  attemptCount: number;
  bestTimeS: number | null;
};

export type LeaderboardEntry = {
  rank: number;
  athlete: AthleteMini;
  activityId: string;
  activityTitle: string;
  timeS: number;
  date: string;
};

export type ChallengeDTO = {
  id: string;
  name: string;
  description: string;
  type: "distance" | "elevation" | "activities" | "duration";
  target: number;
  unit: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "ended";
  participantsCount: number;
  creator: AthleteMini;
  joined: boolean;
  myProgress: number;
  completed: boolean;
};

export type GoalDTO = {
  id: string;
  type: "weeklyDistance" | "weeklyActivities" | "monthlyDistance";
  periodKey: string;
  target: number;
  progress: number;
  percent: number;
  completed: boolean;
};

export type StatsDTO = {
  week: {
    key: string;
    distanceM: number;
    durationS: number;
    elevationM: number;
    activities: number;
    calories: number;
  };
  month: {
    key: string;
    distanceM: number;
    durationS: number;
    elevationM: number;
    activities: number;
  };
  weeklySeries: Array<{ label: string; distanceM: number; activities: number }>;
  monthlySeries: Array<{ label: string; distanceM: number; elevationM: number }>;
  byType: Array<{ type: ActivityType; count: number; distanceM: number }>;
};

export type SearchResults = {
  athletes: AthleteMini[];
  activities: ActivitySummary[];
  segments: SegmentDTO[];
};
