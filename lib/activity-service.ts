import { Activity } from "@/models/Activity";
import { Comment } from "@/models/Comment";
import { Kudos } from "@/models/Kudos";
import { User } from "@/models/User";
import { applyActivityDelta, type ActivityContribution } from "@/lib/progress";

export type CounterValues = {
  distanceM: number;
  durationS: number;
  elevationM: number;
  calories: number;
};

export function contribution(activity: ActivityContribution): ActivityContribution {
  return {
    owner: activity.owner,
    startDate: activity.startDate,
    type: activity.type,
    distanceM: activity.distanceM,
    durationS: activity.durationS,
    elevationM: activity.elevationM,
  };
}

export function counterValues(activity: CounterValues): CounterValues {
  return {
    distanceM: activity.distanceM,
    durationS: activity.durationS,
    elevationM: activity.elevationM,
    calories: activity.calories,
  };
}

export async function applyUserCounters(
  userId: string,
  values: CounterValues,
  delta: 1 | -1,
): Promise<void> {
  const inc = {
    activitiesCount: delta,
    totalDistanceM: delta * values.distanceM,
    totalDurationS: delta * values.durationS,
    totalElevationM: delta * values.elevationM,
    totalCalories: delta * values.calories,
  };
  const filter =
    delta > 0
      ? { _id: userId }
      : {
          _id: userId,
          activitiesCount: { $gte: 1 },
          totalDistanceM: { $gte: values.distanceM },
          totalDurationS: { $gte: values.durationS },
          totalElevationM: { $gte: values.elevationM },
          totalCalories: { $gte: values.calories },
        };
  await User.updateOne(filter, { $inc: inc });
}

export async function registerActivity(
  userId: string,
  activity: ActivityContribution & CounterValues,
): Promise<void> {
  await Promise.all([
    applyActivityDelta(contribution(activity), 1),
    applyUserCounters(userId, counterValues(activity), 1),
  ]);
}

export async function unregisterActivity(
  userId: string,
  activity: ActivityContribution & CounterValues,
): Promise<void> {
  await Promise.all([
    applyActivityDelta(contribution(activity), -1),
    applyUserCounters(userId, counterValues(activity), -1),
  ]);
}

export async function deleteActivityCascade(activityId: string): Promise<void> {
  await Promise.all([
    Kudos.deleteMany({ activity: activityId }),
    Comment.deleteMany({ activity: activityId }),
    Activity.deleteOne({ _id: activityId }),
  ]);
}
