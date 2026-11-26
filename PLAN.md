# Waypoint — build plan

Reference implementation inspired by **Strava**. Port 3244, DB `strava_ref`, app name "Waypoint" with an original field-notebook visual identity.

## Models & indexes
- **User** — credentials (bcrypt hash, `select:false`), profile, weightKg, counters (`activitiesCount`, `totalDistanceM`, `totalDurationS`, `totalElevationM`, `totalCalories`, `followersCount`, `followingCount`). Indexes: unique email, text(name/bio/location), createdAt.
- **Activity** — owner, title, type, privacy (`public|followers|private`), distanceM, durationS, elevationM, calories, avgPaceSecPerKm, startDate, source, checksum, capped track points (<=500), start/end GeoJSON points, kudosCount/commentsCount. Indexes: unique(owner,checksum), (owner,startDate -1), (privacy,startDate -1), (type,startDate -1), (startDate -1), 2dsphere(startGeo/endGeo), text(title/description).
- **Segment** — name, creator, start/end coordinates, radiusM, distanceM. Indexes: 2dsphere(startGeo/endGeo), text(name), (creator,createdAt -1).
- **Kudos** — unique(activity,user); (activity,createdAt -1).
- **Comment** — (activity,createdAt 1), (author,createdAt -1).
- **Follow** — unique(follower,following); (following,createdAt -1).
- **Goal** — unique(user,type,periodKey); (user,periodKey -1). Progress via atomic `$inc`/`$max`.
- **Challenge** — target/type/window, participantsCount. Indexes: (startDate,endDate), text(name), (participantsCount -1).
- **ChallengeJoin** — unique(challenge,user); (user,joinedAt -1), (challenge,progress -1).

## Endpoints
Auth: register, login, logout, me. Users: me GET/PATCH, profile GET, search GET, follows toggle/list. Activities: list (feed/mine/public + filters + cursor), create manual, GPX upload, detail, PATCH, DELETE, kudos toggle/list, comments list/create/delete. Segments: list/create/detail/delete/leaderboard. Challenges: list/create/detail/join/leave/leaderboard. Goals: list/upsert. Stats: weekly/monthly. Search: unified.

## Pages
Landing, login, register, feed, new activity (manual + GPX), activity detail/edit, athlete profile, segments list/detail, challenges list/detail, dashboard, goals, search, settings; loading/error/not-found states app-wide.

## Ordered slices
1. Auth + profile shell; 2. Activity CRUD + GPX parser; 3. Feed/search/pagination/privacy; 4. Segments + derived leaderboards, challenges + join/progress, goals; 5. Kudos/comments/follows; 6. Dashboard SVG charts + settings; each with curl assertions, typecheck, build, then one clean full matrix.

## Edge cases
Malformed GPX, duplicate checksum, segment with no matches, zero/negative distance, leaderboard ties, self-kudos, private activity for stranger, challenge progress after activity deletion, bounded arrays, race-safe counters.

## Seed dataset
24 athletes, ~130 activities over 12 weeks with real track points, 6 segments that match seeded routes, ~180 kudos, ~80 comments, ~55 follows, 4 challenges with joins, current-week goals. Deterministic PRNG; wipes only `strava_ref`; re-runnable with printed counts.

## Simulation boundary
GPX parsing and every calculation (haversine, gain, MET calories, pace, splits) are real and local. Map rendering is a static SVG behind `MapAdapter`; no real map/payment/email/storage API is contacted. Swap path: replace `StaticSvgMapAdapter` in `lib/adapters/map.ts`.

## Scalability choices
Cached bounded Mongoose pool; index on every sort/filter path; unique compound invariants; cursor/skip pagination clamped 1-100; `.lean()` + projections; atomic `$inc`/`$min`/`$max`; capped embedded points; `$in` batching for viewer state; in-process rate limits on public endpoints; `explain()` verified on heaviest query.
