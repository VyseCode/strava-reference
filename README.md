# Waypoint — a Strava-style activity tracker (reference implementation)

A reference implementation inspired by **Strava**, built with Next.js 16 App Router, React 19, Tailwind 4, TypeScript, MongoDB/Mongoose, bcryptjs, `jose` JWT in an HTTP-only cookie, and zod.

Waypoint is a real training logbook: it computes metrics from GPX track points, derives segment leaderboards from matching public activities, moves goals and challenge progress when activities change, and enforces privacy across feeds and mutations. The only simulated part is the map rendering boundary (see below).

## Features

- **Auth & profiles** — register/login/logout/me, bcrypt hashes, signed HTTP-only session cookie, athlete profiles with lifetime totals, editable bio/location/weight/goal and avatar colour.
- **Activity log** — manual entry with distance, duration, elevation, start/finish coordinates and visibility; edit and delete with goal/challenge recalculation.
- **GPX import** — real XML parsing with haversine distance, elevation gain, MET-based calorie estimate, pace, speed, per-kilometre splits and an elevation profile; duplicate detection by checksum; malformed files rejected.
- **Privacy** — `public`, `followers` and `private`; only public activities feed segment leaderboards; private activities return 404 to strangers, including for kudos and comments.
- **Segments** — define start/end coordinates and a match radius; leaderboards are derived from matching public activities, with shared ranks for ties.
- **Challenges** — create, join (idempotent) and leave; progress derives from activities inside the window and is adjusted on deletion.
- **Goals** — weekly distance, weekly sessions and monthly distance; progress uses guarded atomic updates and is seeded from existing activities.
- **Engagement** — kudos (self-kudos blocked), comments with author/owner delete permissions, and follows with symmetric counters.
- **Discovery** — activity feed with scope/type/sort/search filters, bounded page and cursor pagination, plus unified search across athletes, activities and segments.
- **Training dashboard** — weekly distance bars, monthly series, goal progress, discipline breakdown and recent activity.
- **UI** — original "field notebook" identity: pine/clay/paper palette, system type stack, inline SVG icon set, topographic motif, tabular numeral metrics, loading/empty/error states and responsive sidebar/bottom-nav layouts.

## Setup

```bash
npm install
cp .env.example .env.local     # edit values if needed
npm run seed                   # wipes ONLY the strava_ref database
npm run dev                    # or: npm run build && npm start -- -p 3244
```

Requires Node 20.9+, npm and a local MongoDB at `mongodb://127.0.0.1:27017`.

Environment variables:

| Variable | Default in `.env.local` | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/strava_ref` | Database connection |
| `JWT_SECRET` | local development secret | HS256 signing key; replace in production |

## Seed & demo accounts

`npm run seed` is re-runnable and creates indexes before wiping only `strava_ref`. It produces 24 athletes, 6 segments, 132 activities over 12 weeks (with 46–90 track points each), 186 kudos, 84 comments, 58 follows, 4 challenges, 48 challenge joins and 72 goals.

| Account | Password |
| --- | --- |
| `alex@example.com` | `password123` |
| `stranger@example.com` | `password123` |
| `priya.nair@example.com` | `password123` |

## API

All list endpoints clamp `limit` to 1–100 and `page` to 1–100. Authenticated endpoints use the session cookie.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/logout` | Session lifecycle |
| GET | `/api/auth/me` | Current user |
| GET/PATCH | `/api/users/me` | Read/update profile |
| GET | `/api/users/[id]` · `/api/users` | Athlete profile / search |
| GET/POST | `/api/activities` | Feed (`scope`, `type`, `sort`, `q`, `cursor`, `page`, `limit`) / manual create |
| POST | `/api/activities/gpx` | GPX upload (JSON `gpx` or `application/xml`) |
| GET/PATCH/DELETE | `/api/activities/[id]` | Detail / owner edit / owner delete |
| GET/POST | `/api/activities/[id]/kudos` | Kudos list / toggle |
| GET/POST | `/api/activities/[id]/comments` | Comments list / add |
| DELETE | `/api/activities/[id]/comments/[commentId]` | Author or activity-owner delete |
| GET/POST | `/api/segments` | Segment list / create |
| GET/DELETE | `/api/segments/[id]` | Detail + leaderboard / creator delete |
| GET | `/api/segments/[id]/leaderboard` | Ranked times |
| GET/POST | `/api/challenges` | Challenge list / create |
| GET | `/api/challenges/[id]` | Detail with my progress |
| POST/DELETE | `/api/challenges/[id]/join` | Idempotent join / leave |
| GET | `/api/challenges/[id]/leaderboard` | Participant ranking |
| GET/POST | `/api/goals` | Current goals / upsert |
| GET | `/api/search` | Unified search |
| GET/POST | `/api/follows` · `/api/follows/[userId]` | Follow list / toggle |

Local deploy: `npm run build && npm start -- -p 3244`.

## Simulation boundary

GPX parsing and all calculations are real and local: haversine distance, elevation gain, MET calorie estimates, pace, splits and elevation profiles. There is **no** external API for payment, email, storage, maps or identity — uploaded GPX text is stored in MongoDB and avatars are generated from initials and a hue.

The only simulated boundary is **map rendering**: `lib/adapters/map.ts` exposes a `MapAdapter` interface whose current implementation, `StaticSvgMapAdapter`, returns an SVG path from track coordinates. **Swap path:** implement `MapAdapter` (e.g. a tile-based renderer) and call `setMapAdapter(newRenderer())` at server startup; no page or query code needs to change. Authentication emails and payments are intentionally out of scope for this reference.

## Scalability notes

- Cached Mongoose connection with bounded pool (`maxPoolSize: 10`, `minPoolSize: 2`).
- Indexes on every sort/filter path, including `2dsphere` for segment matching and text indexes for search; unique compound indexes for kudos, follows, joins, goals and `(owner, checksum)`.
- `explain()` verified: feed uses reverse `_id` index (23 docs examined for 20 returned), owner sort uses `owner_1_startDate_-1`, segment matching uses `endGeo_2dsphere`, batched lookups use bounded `$in` arrays of at most 100 ids.
- Pagination clamped to 1–100 everywhere; `.lean()` with projections in all read paths; no N+1 patterns (viewer kudos and athlete names are batched with `$in`).
- Counters use `$inc` with guards for decrements; progress pipelines clamp at zero and set/clear `completedAt` atomically.
- Track points are subsampled to at most 500 per activity; comment/kudos/leaderboard lists are capped at 100.
- Public routes (register, login, reads, GPX upload) have in-process rate limits with bounded key storage; duplicate public writes are idempotent or return 409.

## Known limitations

- Rate limits are per-process in memory; a multi-instance deployment needs a shared store.
- The segment matcher uses start/end proximity, not full polyline overlap; a route can theoretically match a segment without traversing it.
- The static SVG map has no tiles or turn-by-turn detail.
- Search regexes are bounded to 80 characters; text indexes exist, but prefix matching is regex-based.
- GPX parsing handles `trkpt` with `ele`/`time`; extensions, multiple tracks and heart-rate data are ignored.
- Global user counters are updated after activity writes rather than inside a single multi-document transaction.

## Verification

A clean full matrix passed: lint, typecheck, production build, seed, 191 HTTP assertions (auth, all list/mutation/edge-case paths, privacy, concurrency, race checks, every page status and rendered HTML) with zero server-log errors or warnings.
