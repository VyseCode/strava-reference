import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { createHash, randomUUID } from "node:crypto";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/strava_ref";

function rng(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const random = rng(20261127);
const pick = (items) => items[Math.floor(random() * items.length)];
const between = (low, high) => low + random() * (high - low);

const geoPoint = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: { type: String, select: false },
    bio: String,
    location: String,
    weightKg: Number,
    weeklyDistanceGoalM: Number,
    avatarHue: Number,
    activitiesCount: { type: Number, default: 0 },
    totalDistanceM: { type: Number, default: 0 },
    totalDurationS: { type: Number, default: 0 },
    totalElevationM: { type: Number, default: 0 },
    totalCalories: { type: Number, default: 0 },
    followersCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "users" },
);
userSchema.index({ name: "text", bio: "text", location: "text" });
userSchema.index({ createdAt: -1 });

const activitySchema = new mongoose.Schema(
  {
    owner: mongoose.Schema.Types.ObjectId,
    title: String,
    type: String,
    privacy: String,
    description: String,
    distanceM: Number,
    durationS: Number,
    elevationM: Number,
    calories: Number,
    avgPaceSecPerKm: Number,
    avgSpeedKmh: Number,
    startDate: Date,
    source: String,
    checksum: String,
    gpxFileName: String,
    points: [{ lat: Number, lon: Number, ele: Number, t: Number, _id: false }],
    startGeo: geoPoint,
    endGeo: geoPoint,
    kudosCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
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

const segmentSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    creator: mongoose.Schema.Types.ObjectId,
    start: { lat: Number, lon: Number },
    end: { lat: Number, lon: Number },
    startGeo: geoPoint,
    endGeo: geoPoint,
    radiusM: Number,
    distanceM: Number,
    surface: String,
  },
  { timestamps: true, collection: "segments" },
);
segmentSchema.index({ startGeo: "2dsphere" });
segmentSchema.index({ endGeo: "2dsphere" });
segmentSchema.index({ name: "text", description: "text" });
segmentSchema.index({ creator: 1, createdAt: -1 });
segmentSchema.index({ createdAt: -1 });

const kudosSchema = new mongoose.Schema(
  { activity: mongoose.Schema.Types.ObjectId, user: mongoose.Schema.Types.ObjectId },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "kudos" },
);
kudosSchema.index({ activity: 1, user: 1 }, { unique: true });
kudosSchema.index({ activity: 1, createdAt: -1 });
kudosSchema.index({ user: 1, createdAt: -1 });

const commentSchema = new mongoose.Schema(
  { activity: mongoose.Schema.Types.ObjectId, author: mongoose.Schema.Types.ObjectId, body: String },
  { timestamps: true, collection: "comments" },
);
commentSchema.index({ activity: 1, createdAt: -1 });
commentSchema.index({ author: 1, createdAt: -1 });

const followSchema = new mongoose.Schema(
  { follower: mongoose.Schema.Types.ObjectId, following: mongoose.Schema.Types.ObjectId },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "follows" },
);
followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1, createdAt: -1 });
followSchema.index({ follower: 1, createdAt: -1 });

const goalSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    type: String,
    periodKey: String,
    target: Number,
    progress: Number,
    completedAt: Date,
  },
  { timestamps: true, collection: "goals" },
);
goalSchema.index({ user: 1, type: 1, periodKey: 1 }, { unique: true });
goalSchema.index({ user: 1, periodKey: -1 });

const challengeSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    creator: mongoose.Schema.Types.ObjectId,
    type: String,
    target: Number,
    unit: String,
    startDate: Date,
    endDate: Date,
    participantsCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "challenges" },
);
challengeSchema.index({ startDate: 1, endDate: -1 });
challengeSchema.index({ participantsCount: -1, startDate: -1 });
challengeSchema.index({ name: "text", description: "text" });
challengeSchema.index({ creator: 1, createdAt: -1 });

const joinSchema = new mongoose.Schema(
  { challenge: mongoose.Schema.Types.ObjectId, user: mongoose.Schema.Types.ObjectId, progress: Number, completedAt: Date },
  { timestamps: { createdAt: true, updatedAt: true }, collection: "challengejoins" },
);
joinSchema.index({ challenge: 1, user: 1 }, { unique: true });
joinSchema.index({ user: 1, joinedAt: -1 });
joinSchema.index({ challenge: 1, progress: -1 });

const User = mongoose.model("User", userSchema);
const Activity = mongoose.model("Activity", activitySchema);
const Segment = mongoose.model("Segment", segmentSchema);
const Kudos = mongoose.model("Kudos", kudosSchema);
const Comment = mongoose.model("Comment", commentSchema);
const Follow = mongoose.model("Follow", followSchema);
const Goal = mongoose.model("Goal", goalSchema);
const Challenge = mongoose.model("Challenge", challengeSchema);
const ChallengeJoin = mongoose.model("ChallengeJoin", joinSchema);

const people = [
  ["Alex Rivera", "Portland, OR", "Road runner chasing consistent weeks. Coffee first, miles second.", 158],
  ["Priya Nair", "Portland, OR", "Trail runner and weekend hill repeater.", 22],
  ["Marcus Chen", "Beaverton, OR", "Cyclist, data nerd, elevation addict.", 205],
  ["Sofia Berg", "Vancouver, WA", "Marathon training, slow mornings, strong finishes.", 340],
  ["Daniel Okafor", "Portland, OR", "New to the sport and logging every walk.", 95],
  ["Mei Tanaka", "Lake Oswego, OR", "Track sessions and long river loops.", 12],
  ["Leo Fischer", "Portland, OR", "Gravel rider. Every hill is a segment.", 272],
  ["Amara Singh", "Gresham, OR", "Morning runs before the city wakes up.", 42],
  ["Jonas Weber", "Tigard, OR", "Ultra trainer with a weakness for climbs.", 188],
  ["Elena Petrova", "Portland, OR", "Swim, bike, run, repeat.", 312],
  ["Noah Brooks", "Beaverton, OR", "Chasing a sub-20 5K.", 145],
  ["Fatima Zahra", "Portland, OR", "Walking meetings and weekend hikes.", 78],
  ["Kai Nakamura", "Vancouver, WA", "Commuter cyclist, 200 km weeks.", 228],
  ["Grace O'Connell", "Portland, OR", "Hill repeats are my love language.", 8],
  ["Ravi Menon", "Lake Oswego, OR", "Consistency over intensity.", 128],
  ["Hannah Cole", "Portland, OR", "Half marathon training, one split at a time.", 355],
  ["Tomas Novak", "Gresham, OR", "Long rides and longer coffees.", 260],
  ["Yara Haddad", "Portland, OR", "Strength first, miles second.", 58],
  ["Owen Fitzgerald", "Tigard, OR", "Rain is just a texture.", 178],
  ["Isla Murray", "Portland, OR", "Trail miles with a dog in tow.", 105],
  ["Ethan Park", "Beaverton, OR", "Chasing Strava PRs on the same loop.", 300],
  ["Nadia Rahman", "Portland, OR", "Running for the river views.", 18],
  ["Samuel Adeyemi", "Portland, OR", "Cyclist turned triathlete.", 245],
  ["Clara Lund", "Vancouver, WA", "Easy pace, hard goals.", 335],
];

const corridors = [
  {
    name: "Harbor Loop Sprint",
    start: { lat: 45.5231, lon: -122.6765 },
    end: { lat: 45.5541, lon: -122.6435 },
    surface: "Road",
    types: ["Run", "Run", "Walk"],
    climb: 40,
    titles: ["Harbor loop tempo", "Morning harbor miles", "Waterfront easy run", "Harbor lap before work"],
  },
  {
    name: "Cedar Hill Climb",
    start: { lat: 45.5142, lon: -122.6931 },
    end: { lat: 45.5342, lon: -122.7131 },
    surface: "Trail",
    types: ["Run", "Hike", "Workout"],
    climb: 220,
    titles: ["Cedar Hill ascent", "Hill repeats on Cedar", "Trail climb before rain", "Steady push up Cedar"],
  },
  {
    name: "Riverside 5K Corridor",
    start: { lat: 45.5318, lon: -122.664 },
    end: { lat: 45.5728, lon: -122.632 },
    surface: "Path",
    types: ["Run", "Run", "Walk"],
    climb: 25,
    titles: ["Riverside 5K", "River path intervals", "Sunday long run", "Riverside recovery jog"],
  },
  {
    name: "Skyline Gravel Ridge",
    start: { lat: 45.5009, lon: -122.7123 },
    end: { lat: 45.541, lon: -122.678 },
    surface: "Gravel",
    types: ["Ride", "Ride", "Hike"],
    climb: 310,
    titles: ["Skyline gravel loop", "Ridge ride at dawn", "Gravel endurance session", "Skyline climb and descent"],
  },
  {
    name: "Old Bridge Out-and-Back",
    start: { lat: 45.529, lon: -122.6701 },
    end: { lat: 45.525, lon: -122.62 },
    surface: "Road",
    types: ["Ride", "Walk", "Run"],
    climb: 60,
    titles: ["Old Bridge out and back", "Bridge commute", "Easy spin to the bridge", "Bridge miles with the wind"],
  },
  {
    name: "Midtown Stairs",
    start: { lat: 45.5187, lon: -122.6834 },
    end: { lat: 45.526, lon: -122.67 },
    surface: "Steps",
    types: ["Workout", "Run", "Hike"],
    climb: 140,
    titles: ["Midtown stair session", "Six flights, six laps", "Lunch stair workout", "Stairs before the office"],
  },
];

const comments = [
  "Strong finish — that last split was quick.",
  "Nice work out there. The climb looks brutal!",
  "Consistency is the whole game. Well done.",
  "That elevation gain is serious.",
  "Love this route. Adding it to my list.",
  "Great pace on a tough morning.",
  "The river views make it worth it.",
  "Back-to-back weeks like this add up.",
];

function haversine(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isoWeekKey(date) {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function buildRoute(corridor, count) {
  const points = [];
  const latSpan = corridor.end.lat - corridor.start.lat;
  const lonSpan = corridor.end.lon - corridor.start.lon;
  const base = Date.UTC(2026, 6, 1, 7, 0, 0);
  for (let i = 0; i < count; i += 1) {
    const progress = i / (count - 1);
    const wobble = Math.sin(progress * Math.PI * 6) * 0.00055;
    const crossLat = -lonSpan * wobble;
    const crossLon = latSpan * wobble;
    const elevation =
      62 +
      corridor.climb * Math.sin(progress * Math.PI * 0.85) +
      Math.sin(progress * 22) * 4 +
      between(-1.5, 1.5);
    points.push({
      lat: corridor.start.lat + latSpan * progress + crossLat + between(-0.00009, 0.00009),
      lon: corridor.start.lon + lonSpan * progress + crossLon + between(-0.00009, 0.00009),
      ele: Math.max(0, Math.round(elevation * 10) / 10),
      t: base + Math.round(progress * 2700) * 1000 + i * 1000,
    });
  }
  return points;
}

function metrics(type, points, weightKg) {
  let distanceM = 0;
  let elevationM = 0;
  for (let i = 1; i < points.length; i += 1) {
    distanceM += haversine(points[i - 1], points[i]);
    const gain = points[i].ele - points[i - 1].ele;
    if (gain > 0.5) elevationM += gain;
  }
  const durationS = Math.round((points[points.length - 1].t - points[0].t) / 1000);
  const speedKmh = distanceM / 1000 / (durationS / 3600);
  const met =
    type === "Ride"
      ? Math.min(15, Math.max(4, 4 + speedKmh * 0.35))
      : type === "Walk"
        ? Math.min(8, Math.max(2.5, 2.5 + speedKmh * 1.1))
        : type === "Hike"
          ? 7.5
          : type === "Swim"
            ? 8.5
            : Math.min(18, Math.max(6, 6 + speedKmh * 0.45));
  const calories = Math.round((met * 3.5 * weightKg * (durationS / 3600)) / 200);
  return {
    distanceM: Math.round(distanceM),
    durationS,
    elevationM: Math.round(elevationM),
    calories,
    avgPaceSecPerKm: distanceM > 0 ? Math.round(durationS / (distanceM / 1000)) : null,
    avgSpeedKmh: Math.round((distanceM / 1000 / (durationS / 3600)) * 100) / 100,
  };
}

async function main() {
  await mongoose.connect(URI);
  if (mongoose.connection.name !== "strava_ref") {
    throw new Error(`Refusing to seed database '${mongoose.connection.name}'`);
  }

  const models = [User, Activity, Segment, Kudos, Comment, Follow, Goal, Challenge, ChallengeJoin];
  await Promise.all(models.map((model) => model.createIndexes()));
  await Promise.all(models.map((model) => model.deleteMany({})));

  const hash = await bcrypt.hash("password123", 12);
  const users = await User.create(
    people.map(([name, location, bio, avatarHue], index) => ({
      name,
      email: index === 0 ? "alex@example.com" : index === 23 ? "stranger@example.com" : `${name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@example.com`,
      password: hash,
      bio,
      location,
      avatarHue,
      weightKg: 58 + Math.round(random() * 32),
      weeklyDistanceGoalM: [30000, 40000, 50000, 60000][index % 4],
    })),
  );

  const segments = await Segment.create(
    corridors.map((corridor, index) => ({
      name: corridor.name,
      description: `Local ${corridor.surface.toLowerCase()} route. Match the start and finish to appear on the leaderboard.`,
      creator: users[index % 6]._id,
      start: corridor.start,
      end: corridor.end,
      startGeo: { type: "Point", coordinates: [corridor.start.lon, corridor.start.lat] },
      endGeo: { type: "Point", coordinates: [corridor.end.lon, corridor.end.lat] },
      radiusM: 250,
      distanceM: Math.round(haversine(corridor.start, corridor.end)),
      surface: corridor.surface,
    })),
  );

  const activities = [];
  const now = new Date();
  for (let index = 0; index < 132; index += 1) {
    const user = users[index % users.length];
    const corridor = corridors[(index * 5 + Math.floor(index / 7)) % corridors.length];
    const count = 46 + Math.floor(random() * 45);
    const points = buildRoute(corridor, count);
    const type = corridor.types[index % corridor.types.length];
    const values = metrics(type, points, user.weightKg);
    const weeksAgo = Math.floor(index / 11);
    const startDate = new Date(
      now.getTime() -
        weeksAgo * 7 * 86400000 -
        (index % 7) * 86400000 -
        5 * 3600000 -
        Math.floor(random() * 3) * 3600000,
    );
    const privacy = index % 11 === 0 ? "private" : index % 5 === 0 ? "followers" : "public";
    const source = index % 9 === 0 ? "gpx" : "manual";
    activities.push({
      owner: user._id,
      title: `${pick(corridor.titles)}${index % 13 === 0 ? " — PR attempt" : ""}`,
      type,
      privacy,
      description:
        index % 4 === 0
          ? "Felt smooth from the first kilometre. Kept the effort steady and finished strong."
          : index % 4 === 1
            ? "Easy session with a few relaxed pickups near the end."
            : index % 4 === 2
              ? "Windy out there but the pace held together on the climb."
              : "Logged on the way home. Good to be moving again.",
      ...values,
      startDate,
      source,
      checksum: source === "gpx" ? createHash("sha256").update(`seed-gpx-${index}`).digest("hex") : randomUUID(),
      gpxFileName: source === "gpx" ? `${corridor.name.toLowerCase().replace(/[^a-z]+/g, "-")}-${index}.gpx` : "",
      points,
      startGeo: { type: "Point", coordinates: [points[0].lon, points[0].lat] },
      endGeo: { type: "Point", coordinates: [points[points.length - 1].lon, points[points.length - 1].lat] },
      kudosCount: 0,
      commentsCount: 0,
    });
  }
  const savedActivities = await Activity.create(activities);

  const kudosDocs = [];
  const kudosKeys = new Set();
  while (kudosDocs.length < 186) {
    const activity = savedActivities[Math.floor(random() * savedActivities.length)];
    let user = users[Math.floor(random() * users.length)];
    if (user._id.equals(activity.owner)) user = users[(users.indexOf(user) + 1) % users.length];
    const key = `${activity._id}-${user._id}`;
    if (kudosKeys.has(key)) continue;
    kudosKeys.add(key);
    kudosDocs.push({ activity: activity._id, user: user._id });
  }
  const kudos = await Kudos.create(kudosDocs);
  const kudosCounts = new Map();
  for (const doc of kudos) {
    kudosCounts.set(doc.activity.toString(), (kudosCounts.get(doc.activity.toString()) ?? 0) + 1);
  }
  await Promise.all(
    Array.from(kudosCounts.entries()).map(([id, count]) =>
      Activity.updateOne({ _id: id }, { $set: { kudosCount: count } }),
    ),
  );

  const commentDocs = [];
  for (let i = 0; i < 84; i += 1) {
    const activity = savedActivities[Math.floor(random() * savedActivities.length)];
    let author = users[Math.floor(random() * users.length)];
    if (author._id.equals(activity.owner)) author = users[(users.indexOf(author) + 3) % users.length];
    commentDocs.push({ activity: activity._id, author: author._id, body: comments[i % comments.length] });
  }
  const savedComments = await Comment.create(commentDocs);
  const commentCounts = new Map();
  for (const doc of savedComments) {
    commentCounts.set(doc.activity.toString(), (commentCounts.get(doc.activity.toString()) ?? 0) + 1);
  }
  await Promise.all(
    Array.from(commentCounts.entries()).map(([id, count]) =>
      Activity.updateOne({ _id: id }, { $set: { commentsCount: count } }),
    ),
  );

  const followDocs = [];
  const followKeys = new Set();
  while (followDocs.length < 58) {
    const follower = users[Math.floor(random() * users.length)];
    const following = users[Math.floor(random() * users.length)];
    if (follower._id.equals(following._id)) continue;
    const key = `${follower._id}-${following._id}`;
    if (followKeys.has(key)) continue;
    followKeys.add(key);
    followDocs.push({ follower: follower._id, following: following._id });
  }
  const follows = await Follow.create(followDocs);
  const followerCounts = new Map();
  const followingCounts = new Map();
  for (const doc of follows) {
    followingCounts.set(doc.follower.toString(), (followingCounts.get(doc.follower.toString()) ?? 0) + 1);
    followerCounts.set(doc.following.toString(), (followerCounts.get(doc.following.toString()) ?? 0) + 1);
  }

  const challengeSpecs = [
    { name: "September Distance Club", type: "distance", target: 120000, unit: "m", description: "Cover 120 km between the first and last day of the month.", daysAgo: 12, daysLeft: 12 },
    { name: "Climb 3000", type: "elevation", target: 3000, unit: "m", description: "Stack three vertical kilometres of climbing.", daysAgo: 20, daysLeft: 25 },
    { name: "Twenty Sessions", type: "activities", target: 20, unit: "activities", description: "Log twenty training sessions in six weeks.", daysAgo: 30, daysLeft: 12 },
    { name: "August Streak", type: "duration", target: 72000, unit: "s", description: "Twenty hours of movement. A finished challenge.", daysAgo: 80, daysLeft: -10 },
  ];
  const challenges = await Challenge.create(
    challengeSpecs.map((spec, index) => ({
      ...spec,
      creator: users[index]._id,
      startDate: new Date(now.getTime() - spec.daysAgo * 86400000),
      endDate: new Date(now.getTime() + spec.daysLeft * 86400000),
    })),
  );
  const joinDocs = [];
  for (const challenge of challenges) {
    for (let i = 0; i < 12; i += 1) {
      const user = users[(i + challenges.indexOf(challenge) * 3) % users.length];
      joinDocs.push({ challenge: challenge._id, user: user._id, progress: 0, completedAt: null });
    }
  }
  const joins = await ChallengeJoin.create(joinDocs);

  const period = new Date();
  const week = isoWeekKey(period);
  const month = monthKey(period);
  const goalDocs = [];
  for (const user of users) {
    const weekActivities = activities.filter(
      (activity) => user._id.equals(activity.owner) && isoWeekKey(activity.startDate) === week,
    );
    const monthActivities = activities.filter(
      (activity) => user._id.equals(activity.owner) && monthKey(activity.startDate) === month,
    );
    const weekDistance = weekActivities.reduce((sum, activity) => sum + activity.distanceM, 0);
    const monthDistance = monthActivities.reduce((sum, activity) => sum + activity.distanceM, 0);
    goalDocs.push(
      { user: user._id, type: "weeklyDistance", periodKey: week, target: user.weeklyDistanceGoalM, progress: weekDistance, completedAt: weekDistance >= user.weeklyDistanceGoalM ? period : null },
      { user: user._id, type: "weeklyActivities", periodKey: week, target: 3, progress: weekActivities.length, completedAt: weekActivities.length >= 3 ? period : null },
      { user: user._id, type: "monthlyDistance", periodKey: month, target: 180000, progress: monthDistance, completedAt: monthDistance >= 180000 ? period : null },
    );
  }
  await Goal.create(goalDocs);

  for (const challenge of challenges) {
    let participants = 0;
    for (const join of joins) {
      if (!join.challenge.equals(challenge._id)) continue;
      participants += 1;
      const relevant = activities.filter(
        (activity) =>
          activity.owner.equals(join.user) &&
          activity.startDate >= challenge.startDate &&
          activity.startDate < challenge.endDate,
      );
      const progress = relevant.reduce(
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
        { _id: join._id },
        { $set: { progress, completedAt: progress >= challenge.target ? period : null } },
      );
    }
    await Challenge.updateOne({ _id: challenge._id }, { $set: { participantsCount: participants } });
  }

  for (const user of users) {
    const owned = activities.filter((activity) => user._id.equals(activity.owner));
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          activitiesCount: owned.length,
          totalDistanceM: owned.reduce((sum, activity) => sum + activity.distanceM, 0),
          totalDurationS: owned.reduce((sum, activity) => sum + activity.durationS, 0),
          totalElevationM: owned.reduce((sum, activity) => sum + activity.elevationM, 0),
          totalCalories: owned.reduce((sum, activity) => sum + activity.calories, 0),
          followersCount: followerCounts.get(user._id.toString()) ?? 0,
          followingCount: followingCounts.get(user._id.toString()) ?? 0,
        },
      },
    );
  }

  console.log(
    `Seeded ${users.length} users, ${segments.length} segments, ${activities.length} activities, ${kudos.length} kudos, ${savedComments.length} comments, ${follows.length} follows, ${challenges.length} challenges, ${joins.length} challenge joins, ${goalDocs.length} goals.`,
  );
  console.log("Demo logins: alex@example.com / password123, stranger@example.com / password123");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
