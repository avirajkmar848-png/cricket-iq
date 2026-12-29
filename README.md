# 🏏 Cricket IQ

**IPL analytics, ball by ball (2008–2026).**

Cricket IQ turns 295,000+ Cricsheet deliveries into a full-stack cricket analytics platform: player profiles, phase/venue/opponent splits, leaderboards and scatter plots, player comparisons with radar charts, batter-vs-bowler matchups, team pages, match centre with ball-by-ball timelines, partnerships, chase pressure, records and season summaries.

![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

---

## Overview

- **1,243 matches** from IPL 2008 to 2026
- **295,732 deliveries** (one row per ball)
- **806 players**, **15 franchises**, **36 venues**, **19 seasons**
- **Read-only REST API** built with Express + Prisma + PostgreSQL
- **React single-page frontend** with custom SVG charts (no chart library)
- Data derived from [Cricsheet](https://cricsheet.org) ball-by-ball archives

The API computes cricket metrics in SQL where it matters: strike rate, batting average, economy, bowling average, dot-ball %, phase splits, matchups, partnerships, chase situations, records and player similarity — all from raw deliveries rather than pre-aggregated tables.

---

## Features

### Players
- Relevance-ranked player search and A→Z paginated browse
- Player profile: batting & bowling career cards, season-by-season career trend
- Splits by **phase** (powerplay / middle / death / super over), **opponent**, **venue**, and **bowling type** (pace / spin)
- Batter-vs-bowler and bowler-vs-batter matchup tables
- "Similar players" suggestions
- Player metadata: country, batting hand, bowling style, wicketkeeper flag (curated via CSV)

### Rankings & comparison
- Batting leaderboards: runs, strike rate, average, fours, sixes
- Bowling leaderboards: wickets, economy, average, dot %, strike rate
- Qualification thresholds (minimum balls/outs/wickets) with volume tie-breaks
- Batting and bowling **scatter plots**
- Side-by-side **player comparison** (batting & bowling) with metric-by-metric leaders
- **Radar comparison** with percentile ranks against the qualified player pool
- **Head-to-head** batter vs bowler: balls, runs, dismissals by type, SR, dots

### Matches & teams
- Match list with filters and paginated results
- Match centre: innings summary, **Manhattan chart**, over-by-over breakdown and **ball-by-ball timeline**
- Team directory and team pages: win/loss records, season history, title years, head-to-head vs other teams

### Explore the archive
- **Partnerships**: highest batting stands with filters and pagination
- **Chase pressure**: win rates by required-run-rate situation and steepest chases
- **Records**: highest team totals, milestone lists (hundreds, fifties, five-wicket hauls, hat-tricks), adjustable record lists
- **Seasons**: champion, runner-up, final date, venue and margin for every season

---

## Tech Stack

| Layer | Tools |
|---|---|
| **Backend** | Node.js, TypeScript 7, Express 5, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL, Zod 4, `tsx`, `dotenv` |
| **Frontend** | React 19, React Router 7, Vite 8, Tailwind CSS 4, TypeScript 6, ESLint 10, custom SVG chart components |
| **Database** | PostgreSQL with Prisma migrations |
| **Data tooling** | `tsx` scripts for seeding, CSV metadata import/export, and endpoint smoke checks |

---

## Architecture

```
React SPA (Vite, :5173)
        │  /api/* via dev proxy
        ▼
Express app (server.ts, :5000)
        │
        ├─ routes/       URL → controller mapping
        ├─ controllers/  validation, status codes, JSON shape
        ├─ validators/   Zod schemas for query/params
        ├─ services/     orchestration & edge-case handling
        ├─ analytics/    raw SQL + cricket formulas (Prisma $queryRaw)
        └─ lib/          shared Prisma client, in-memory promise cache
        │
        ▼
PostgreSQL (players, teams, venues, matches, deliveries)
```

**Conventions**

- Consistent JSON envelope: `{ "success": true, "data": ... }` or `{ "success": false, "message": ... }`
- Unknown `/api/*` paths return a JSON 404
- One central Express error handler
- Read-only API (`GET` only)
- Analytics cache hot read-only results in memory (`lib/memo.ts`)

---

## Project Structure

```
cricket-iq/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Player, Team, Venue, Match, Delivery + enums
│   │   ├── migrations/          # PostgreSQL migrations
│   │   └── metadata/            # Curated CSVs: batting hands, bowling styles, countries
│   ├── src/
│   │   ├── server.ts            # Express app, middleware, route mounting
│   │   ├── routes/              # URL mappings
│   │   ├── controllers/         # HTTP layer
│   │   ├── validators/          # Zod schemas
│   │   ├── services/            # Orchestration
│   │   ├── analytics/           # SQL queries & cricket metrics
│   │   ├── lib/                 # prisma client + memo cache
│   │   ├── scripts/             # smoke checks, metadata CSV import/export
│   │   └── seed/                # JSON → PostgreSQL seeder
│   ├── data/                    # ipl.json (gitignored, ~137 MB)
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/               # Home, players, teams, matches, leaderboards, explore...
    │   ├── components/          # charts, tables, pickers, layout
    │   ├── api/                 # typed fetch wrappers per resource
    │   └── lib/                 # formatting, helpers
    └── package.json
```

---

## API Reference

Base URL (local): `http://localhost:5000`

All endpoints are `GET` and return JSON. Unknown APIs return `404 { "success": false, "message": "Endpoint not found" }`.

### Players — `/api/players`

| Endpoint | Description |
|---|---|
| `/search?q=&limit=` | Relevance-ranked player search |
| `/browse?page=&pageSize=&q=` | Paginated player list |
| `/:id` | Raw player record |
| `/:id/profile` | Player summary + batting/bowling stats (supports stat filters) |
| `/:id/splits/batting/:dimension` | Batting splits: `phase`, `opponent`, `venue`, `bowlingType` |
| `/:id/splits/bowling/:dimension` | Bowling splits: `phase`, `opponent`, `venue` |
| `/:id/matchups/bowlers` | Bowlers faced as a batter |
| `/:id/matchups/batters` | Batters bowled to |
| `/:id/similar/batting` | Similar batters |
| `/:id/similar/bowling` | Similar bowlers |

### Leaderboards — `/api/leaderboards`

| Endpoint | Description |
|---|---|
| `/batting/:metric` | `runs`, `sr`, `avg`, `fours`, `sixes` |
| `/bowling/:metric` | `wickets`, `economy`, `average`, `dotPct`, `strikeRate` |
| `/batting/scatter` | Batting scatter data |
| `/bowling/scatter` | Bowling scatter data |

**Common query parameters:** `season` (2008–2026), `phase` (`POWERPLAY`, `MIDDLE`, `DEATH`, `SUPEROVER`), `venue`, `opponent`, `bowlingType` (`PACE`, `SPIN`, `UNKNOWN`).

**Leaderboard options:** `limit` (1–100), `minBalls`, `minOuts`, `minWickets`.

### Matchups & comparison

| Endpoint | Description |
|---|---|
| `GET /api/matchups/head-to-head?batterId=&bowlerId=` | Batter vs bowler head-to-head |
| `GET /api/compare/batting?aId=&bId=` | Batting comparison + per-metric leaders |
| `GET /api/compare/bowling?aId=&bId=` | Bowling comparison + per-metric leaders |
| `GET /api/compare/radar?aId=&bId=` | Percentile radar comparison |

### Teams, matches, seasons, reference

| Endpoint | Description |
|---|---|
| `GET /api/teams` | Teams with all-time records |
| `GET /api/teams/:id` | Team profile, season history, head-to-head |
| `GET /api/matches` | Paginated match list |
| `GET /api/matches/:id` | Match detail: innings, overs, ball timeline |
| `GET /api/seasons` | Season summaries (champion, runner-up, final) |
| `GET /api/reference/overview` | Dataset totals |
| `GET /api/reference/seasons` | Season + match counts |
| `GET /api/reference/teams` | Minimal team list |
| `GET /api/reference/venues` | Minimal venue list |

### Explore

| Endpoint | Description |
|---|---|
| `GET /api/partnerships` | Highest partnerships (filterable + paginated) |
| `GET /api/chases` | Chase situations & steepest chases |
| `GET /api/records` | Record boards & milestones (`limit` 1–50) |

### Example requests

```bash
curl "http://localhost:5000/api/players/search?q=kohli"
curl "http://localhost:5000/api/players/112/profile?season=2023"
curl "http://localhost:5000/api/leaderboards/batting/runs?limit=5"
curl "http://localhost:5000/api/matchups/head-to-head?batterId=112&bowlerId=115"
curl "http://localhost:5000/api/matches/1"
```

---

## Database Schema

Defined in `backend/prisma/schema.prisma`:

| Model | Purpose |
|---|---|
| **Player** | Name (unique), country, batting hand, batting/bowling style, bowling type, role, wicketkeeper flag |
| **Team** | Name + short name (both unique), country |
| **Venue** | Name (unique), city, country |
| **Match** | Cricsheet ID (unique), date, season, venue, both teams, winner, toss winner/decision, result type |
| **Delivery** | One row per ball: match, season, venue, batting/bowling team, innings, super-over flag, over, ball-in-over, batter, bowler, runs, extras, legal/wide/no-ball/wicket flags, wicket kind, batter-out flag, cumulative runs/wickets, balls left, target, phase |

Enums: `Phase` (`POWERPLAY`, `MIDDLE`, `DEATH`, `SUPEROVER`), `BowlingType` (`PACE`, `SPIN`, `UNKNOWN`), `BattingHand` (`RIGHT`, `LEFT`, `UNKNOWN`).

Indexes cover season, phase, venue, both teams, batter, bowler, plus `(batter, bowler)` and `(batter, bowlingTeamId)` for matchup queries.

---

## Getting Started

### Prerequisites

- **Node.js 20+** (22 LTS recommended) and npm
- **PostgreSQL** running locally (or any PostgreSQL connection string)
- The preprocessed dataset `ipl.json` (derived from Cricsheet, not committed)

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/cricket_analytics?schema=public"
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Create the database, apply migrations and generate the Prisma client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Place the dataset at `backend/data/ipl.json`, then seed:

```bash
npx tsx src/seed/seed.ts
```

Optionally load the curated player metadata CSVs:

```bash
npm run styles:import
npm run countries:import
```

Start the API:

```bash
npm run dev
# → http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:5000`. For a production build, set `VITE_API_BASE_URL` to the API origin and run:

```bash
npm run build
```

### Verify the API

With the API running:

```bash
cd backend
npm run smoke
```

`smoke.ts` hits every endpoint and checks status codes and key fields.

---

## Scripts

### Backend

| Script | What it does |
|---|---|
| `npm run dev` | Start API with auto-reload (`tsx watch`) |
| `npm run build` | Type-check and compile TypeScript to `dist/` |
| `npm start` | Run compiled build (`node dist/server.js`) |
| `npm run smoke` | Endpoint contract smoke checks (API must be running) |
| `npm run styles:export` | Build/refresh batting-hand and bowling-style CSV sheets from DB |
| `npm run styles:import` | Validate and import curated style CSVs into Postgres |
| `npm run countries:import` | Import curated `player-countries.csv` into Postgres |

### Frontend

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check and build production bundle |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |

---

## Data & Player Metadata

- `backend/data/ipl.json` is **not committed** (~137 MB). It contains `matches` and `deliveries` derived from Cricsheet JSON archives, with canonical franchise names (e.g., Delhi Daredevils → Delhi Capitals), canonical venues, and a `phase` label per delivery.
- `backend/prisma/metadata/batting-hands.csv`, `bowling-styles.csv`, and `player-countries.csv` hold human-curated player attributes that Cricsheet does not provide. The export/import scripts validate values and never invent data; unresolved values remain `UNKNOWN`.
- Season is derived from the match date (not Cricsheet's raw season label) to avoid off-by-one season numbering.

---

## Testing & Limitations

- **Endpoint smoke checks only** — no unit/integration test suite yet, no CI or Docker setup.
- **Read-only API** — player create/update/delete routes were removed; the app has no authentication.
- **No ball-tracking data** — delivery line, length/pitch (yorker, bouncer, etc.), shot type and speed are not available in the Cricsheet-derived dataset.
- **CORS** is locked to `CLIENT_ORIGIN` (defaults to the Vite dev origin).
- `backend/dist/` may be stale until `npm run build` is run.

---

## Roadmap Ideas

- Unit/integration tests (Vitest + Supertest) and CI pipeline
- Docker Compose for Postgres + API + frontend
- Win-probability model and player projections (Python + FastAPI)
- LLM analytics assistant using tool calling over the existing API
- Delivery length/line enrichment from a tracking source

---

## Data Attribution & License

- Ball-by-ball data is derived from **Cricsheet** (https://cricsheet.org) — free for personal/non-commercial use with attribution. Please review Cricsheet's licence terms before redistributing derived data.
- Code in this repository is released under the **ISC License** (see `backend/package.json`).
