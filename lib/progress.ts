import { Types } from "mongoose";
import { Activity } from "@/models/Activity";
import { Challenge } from "@/models/Challenge";
import { ChallengeJoin } from "@/models/ChallengeJoin";
import { Goal } from "@/models/Goal";
import { isoWeekKey, monthKey, periodKeys } from "@/lib/periods";
import type { ActivityType } from "@/models/Activity";

export async function computeGoalProgress(
  userId: string,
  type: "weeklyDistance" | "weeklyActivities" | "monthlyDistance",
  periodKey: string,
): Promise<number> {
  const periods = periodKeys();
  let start: Date;
  let end: Date;
  if (periodKey === periods.week) {
    start = periods.weekStart;
    end = periods.weekEnd;
  } else if (periodKey === periods.month) {
    start = periods.monthStart;
    end = periods.monthEnd;
  } else {
    const match = /^(\d{4})-W(\d{2})$/.exec(periodKey);
    if (!match) return 0;
    const jan4 = new Date(Date.UTC(Number(match[1]), 0, 4));
    const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() || 7) - 1) * 86400000);
    start = new Date(monday.getTime() + (Number(match[2]) - 1) * 7 * 86400000);
    end = new Date(start.getTime() + 7 * 86400000);
  }
  const docs = (await Activity.find({
    owner: userId,
    startDate: { $gte: start, $lt: end },
  })
    .select(type === "weeklyActivities" ? "_id" : "distanceM")
    .limit(2000)
    .lean()) as unknown as Array<{ _id: Types.ObjectId; distanceM?: number }>;
  return type === "weeklyActivities"
    ? docs.length
    : docs.reduce((sum, doc) => sum + (doc.distanceM ?? 0), 0);
}

export async function syncChallengeJoinForUser(userId: string, challengeId: string): Promise<void> {
  const challenge = await Challenge.findById(challengeId)
    .select("type target startDate endDate")
    .lean();
  if (!challenge) return;
  const docs = (await Activity.find({
    owner: userId,
    startDate: { $gte: challenge.startDate, $lt: challenge.endDate },
  })
    .select("type distanceM durationS elevationM")
    .limit(2000)
    .lean()) as unknown as Array<{ type: ActivityType; distanceM: number; durationS: number; elevationM: number }>;
  const progress = docs.reduce(
    (sum, activity) =>
      sum +
      (challenge.type === "distance"
        ? activity.distanceM
        : challenge.type === "elevation"
          ? activity.elevationM
          : challenge.type === "duration"
            ? activity.durationS
            : 1),
    0,
  );
  await ChallengeJoin.updateOne(
    { challenge: challengeId, user: userId },
    { $set: { progress, completedAt: progress >= challenge.target ? new Date() : null } },
  );
}

export type ActivityContribution = {
  owner: string;
  startDate: Date;
  type: ActivityType;
  distanceM: number;
  durationS: number;
  elevationM: number;
};

function progressPipeline(amount: number, target: number, now: Date) {
  const next = { $max: [0, { $add: ["$progress", amount] }] };
  return [
    {
      $set: {
        progress: next,
        completedAt: {
          $cond: [
            { $gte: [next, target] },
            { $ifNull: ["$completedAt", now] },
            null,
          ],
        },
      },
    },
  ];
}

export async function applyActivityDelta(
  activity: ActivityContribution,
  delta: 1 | -1,
): Promise<void> {
  if (!Types.ObjectId.isValid(activity.owner)) return;

  const week = isoWeekKey(activity.startDate);
  const month = monthKey(activity.startDate);
  const now = new Date();
  const goals: Array<{
    type: "weeklyDistance" | "weeklyActivities" | "monthlyDistance";
    periodKey: string;
    amount: number;
  }> = [
    { type: "weeklyDistance", periodKey: week, amount: activity.distanceM },
    { type: "weeklyActivities", periodKey: week, amount: 1 },
    { type: "monthlyDistance", periodKey: month, amount: activity.distanceM },
  ];

  await Promise.all(
    goals.map(async (goal) => {
      const docs = await Goal.find({
        user: activity.owner,
        type: goal.type,
        periodKey: goal.periodKey,
      })
        .select("_id target")
        .lean();
      if (docs.length === 0) return;
      await Goal.bulkWrite(
        docs.map((doc) => ({
          updateOne: {
            filter: { _id: doc._id },
            update: progressPipeline(delta * goal.amount, doc.target, now),
          },
        })),
      );
    }),
  );

  const challenges = await Challenge.find({
    startDate: { $lte: activity.startDate },
    endDate: { $gt: activity.startDate },
  })
    .select("_id type target")
    .lean();
  if (challenges.length === 0) return;

  const targetByChallenge = new Map(
    challenges.map((challenge) => [challenge._id.toString(), challenge]),
  );
  const joins = await ChallengeJoin.find({
    user: activity.owner,
    challenge: { $in: challenges.map((challenge) => challenge._id) },
  })
    .select("_id challenge")
    .lean();
  if (joins.length === 0) return;

  await ChallengeJoin.bulkWrite(
    joins.map((join) => {
      const challenge = targetByChallenge.get(join.challenge.toString());
      const amount =
        challenge?.type === "distance"
          ? activity.distanceM
          : challenge?.type === "elevation"
            ? activity.elevationM
            : challenge?.type === "duration"
              ? activity.durationS
              : 1;
      return {
        updateOne: {
          filter: { _id: join._id },
          update: progressPipeline(delta * amount, challenge?.target ?? 1, now),
        },
      };
    }),
  );
}
