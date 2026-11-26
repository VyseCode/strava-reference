import { Types } from "mongoose";
import { Challenge } from "@/models/Challenge";
import { ChallengeJoin } from "@/models/ChallengeJoin";
import { Goal } from "@/models/Goal";
import { isoWeekKey, monthKey } from "@/lib/periods";
import type { ActivityType } from "@/models/Activity";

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
