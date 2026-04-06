# BUBIES: STARCREW

A cozy space-station sim with AI crew members, deterministic room physics, and a game-like frontend — built as a local-first prototype that can graduate to hosted infrastructure.

Four crew members — **Sumaya** (gardener), **Minx** (doctor), **Lilhade** (technician), **Teeze** (slacker) — live aboard a station with four rooms. An Ollama-backed LLM gives each agent a personality-driven decision loop. The frontend renders the station as an illustrated scene (Stardew-in-space, not a dashboard).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  Next.js (apps/web)                                         │
│  ┌────────────┐  ┌──────────────┐  ┌────────────────────┐   │
│  │ StationScene│  │  DevDrawer   │  │ StationRuntime     │   │
│  │  RoomPanels │  │  (admin UI)  │  │  Context (SSE +    │   │
│  │  AgentDock  │  │              │  │   REST polling)    │   │
│  │  EventFeed  │  │              │  │                    │   │
│  └────────────┘  └──────────────┘  └────────────────────┘   │
│        │                │                    │               │
│        └────────────────┴────────────────────┘               │
│                         │  fetch / SSE                       │
└─────────────────────────┼───────────────────────────────────┘
                          │
┌─────────────────────────┼───────────────────────────────────┐
│  Fastify API (apps/server)                                   │
│                          │                                   │
│  ┌───────────┐  ┌───────────────┐  ┌─────────────────────┐  │
│  │  World     │  │  Simulation   │  │  Agent AI           │  │
│  │  Routes    │  │  Engine       │  │  Runtime            │  │
│  │  (REST)    │  │  (tick loop)  │  │  (Ollama → validate │  │
│  │            │  │               │  │   → execute)        │  │
│  └──────┬─────┘  └───────┬───────┘  └─────────┬───────────┘  │
│         │                │                     │              │
│         └────────────────┼─────────────────────┘              │
│                          │                                    │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  SQLite (Prisma)  ·  SSE Hub  ·  Event Log              │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                          │
              ┌───────────┴───────────┐
              │  Ollama (local LLM)   │
              │  mistral:latest       │
              └───────────────────────┘
```

### Component summary

| Layer | Package | Tech |
|-------|---------|------|
| **Frontend** | `apps/web` | Next.js 15, React 19, Tailwind, Framer Motion |
| **API** | `apps/server` | Fastify 4, Prisma (SQLite), SSE hub |
| **Shared** | `packages/shared` | Zod schemas, route constants, DTO types |
| **AI** | `apps/server/src/agent/` | Ollama HTTP, per-agent prompt files, structured JSON decisions |

---

## Requirements

| Tool | Version | Notes |
|------|---------|-------|
| **Node.js** | 18.18+ (20 LTS recommended) | Workspaces + Next.js tooling |
| **npm** | 10+ | Workspace protocol |
| **Ollama** | Latest | Only needed to run agent AI — the sim works without it |

---

## Quick start

```bash
# 1. Clone & install
git clone <repo-url> && cd bubies-starcrew
npm install            # builds @bubies/shared + runs prisma generate

# 2. Environment
cp .env.example .env   # adjust if needed

# 3. Database
npm run db:migrate:deploy   # apply committed migrations
npm run db:seed             # create station, rooms, agents, tasks

# 4. Run
npm run dev                 # shared (watch) + web :3000 + api :3001
```

Open [http://localhost:3000](http://localhost:3000) — you should see the station scene. If the API isn't reachable, check [http://localhost:3001/health](http://localhost:3001/health) and verify `.env` exists at the repo root.

---

## Ollama setup

The agent AI loop requires a local Ollama instance. The station still works without it (ticks, rooms, incidents), but `POST /agents/:id/run` and "Run all agents" will fail.

```bash
# 1. Install Ollama — https://ollama.com/download
# 2. Pull a model
ollama pull mistral:latest    # ~4.4 GB — good balance of speed and quality

# 3. Verify
curl http://127.0.0.1:11434/api/tags   # should list the pulled model
```

The `.env` defaults point at `127.0.0.1:11434`. On Windows, prefer `127.0.0.1` over `localhost` to avoid IPv6 resolution delays.

To use a different model:

```env
OLLAMA_MODEL=llama3:8b
```

The first agent run after pulling a model may take 30–60 s while Ollama loads weights. Subsequent calls are fast.

---

## Environment variables

All variables live in a single `.env` at the repo root. The server validates them at startup via Zod (`apps/server/src/config.ts`). Next.js reads `NEXT_PUBLIC_*` at build time.

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | `file:./dev.db` | Yes | SQLite path, relative to `apps/server/prisma/` |
| `SERVER_HOST` | `0.0.0.0` | — | Fastify listen host |
| `SERVER_PORT` | `3001` | — | Fastify listen port |
| `NODE_ENV` | `development` | — | `development` / `production` / `test` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Yes (browser) | API base for the frontend (no trailing slash) |
| `CORS_ORIGIN` | — | Prod only | Comma-separated allowed browser origins |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | — | Ollama API base |
| `OLLAMA_MODEL` | `mistral:latest` | — | Default model for all agents |
| `OLLAMA_TIMEOUT_MS` | `120000` | — | Per-request timeout (includes model load on first call) |

---

## Scripts

| Script | What it does |
|--------|-------------|
| `npm run dev` | Concurrent dev: `@bubies/shared` (watch) + `apps/web` + `apps/server` |
| `npm run build` | Production build: shared → server → web |
| `npm run start` | Start production builds of web + server |
| `npm run lint` | Next.js lint for `apps/web` |
| `npm run db:generate` | Regenerate Prisma Client |
| `npm run db:push` | Quick dev schema sync (no migration file) |
| `npm run db:migrate` | Create a new migration (development) |
| `npm run db:migrate:deploy` | Apply all committed migrations (CI / fresh setup) |
| `npm run db:seed` | Seed the world (no-op if a station already exists) |

---

## Project layout

```
.
├── apps/
│   ├── web/                          Next.js frontend
│   │   ├── app/                        App router pages + globals.css
│   │   ├── components/station/         Station scene, rooms, agents, dev drawer
│   │   └── lib/                        API helpers, SSE client, room display logic
│   └── server/                       Fastify API
│       ├── prisma/
│       │   ├── schema.prisma           Full data model
│       │   ├── migrations/             Committed SQL migrations
│       │   └── seed.ts                 Initial world bootstrap
│       └── src/
│           ├── index.ts                Entrypoint + route registration
│           ├── config.ts               Env validation (Zod)
│           ├── db.ts                   Prisma singleton
│           ├── world/                  Services, routes, serializers, admin routes
│           ├── engine/                 Tick engine, room sim, incident generation
│           ├── agent/                  Ollama AI pipeline
│           │   ├── prompts/*.txt         Per-agent personality files
│           │   └── action-handlers/      Role-specific world effects
│           └── realtime/               SSE hub + Fastify route
├── packages/
│   └── shared/                       Zod schemas, route constants, DTO types
├── .env.example                      Template for repo-root .env
├── Dockerfile                        API-only production image
├── docker-compose.yml                API + SQLite volume
└── package.json                      Workspace root
```

---

## Data model

| Model | Purpose |
|-------|---------|
| **Station** | Top-level container (one per game instance) |
| **Room** | 4 rooms with typed `stateJson` (hydro / med / lab / lounge) |
| **Agent** | 4 crew with role, room assignment, autonomy toggle |
| **AgentMemory** | Persistent memory lines per agent |
| **AgentSpeechLog** | In-character speech + intent from each AI step |
| **SimulationState** | Tick count, sim time, paused flag, tick interval |
| **ResourceState** | Station / room-level resource gauges |
| **Task** | Assignable crew tasks (TODO → IN_PROGRESS → DONE / FAILED / CANCELLED) |
| **AgentActionHistory** | Structured log of executed actions (outcome, room, payload) |
| **Incident** | Open / acknowledged / resolved station issues |
| **EventLog** | Timestamped audit trail (system, simulation, agent, incident, task) |

---

## API routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness check |
| GET | `/realtime/stream` | SSE: incremental `RealtimeMessage` JSON |
| GET | `/station` | Full station bundle |
| GET | `/rooms` | All rooms |
| GET | `/rooms/:id/effect-summary` | Room state + recent agent effects + narrative |
| GET | `/agents` | All agents (summary) |
| GET | `/agents/:id` | Agent detail (memories + recent speech) |
| GET | `/events` | Event log (`?limit=N&cursor=ISO`) |
| GET | `/simulation` | Sim clock + resources + tasks + incidents |
| GET | `/ollama/health` | Ollama connectivity + available models |
| GET | `/agents/:id/runtime` | Task queue, cooldowns, recent actions, model info |
| POST | `/simulation/tick` | Advance world by one tick |
| POST | `/simulation/pause` | Pause simulation clock |
| POST | `/simulation/resume` | Resume simulation clock |
| POST | `/simulation/speed` | Set tick interval `{ "tickIntervalMs": N }` (min 100) |
| POST | `/agents/:id/run` | LLM decision → validate → execute |
| POST | `/agents/run-all` | Run all agents sequentially |
| POST | `/admin/incident` | Trigger custom incident `{ "title", "roomId?" }` |
| POST | `/admin/assign-task` | Assign task `{ "assigneeId", "title", ... }` |
| POST | `/admin/toggle-agent-autonomy` | `{ "agentId", "autonomyEnabled" }` |
| POST | `/admin/reset-world` | Wipe & re-seed entire world |

---

## Realtime (SSE)

- **Endpoint:** `GET /realtime/stream` — long-lived connection; frames are `data: {JSON}\n\n`.
- **Events:** `simulation_updated`, `agent_updated`, `room_updated`, `incident_created`, `event_logged`.
- **Contracts:** `@bubies/shared` exports `RealtimeMessage`, `realtimeMessageSchema`, `parseRealtimeMessage`.
- **Frontend:** `apps/web/lib/starcrew-realtime.ts` — `subscribeStarcrewRealtime()` with exponential backoff reconnect.

---

## Simulation tick engine

Each `POST /simulation/tick` advances the world by one step:

1. **Clock** — Increment `tickCount` and `simTime`.
2. **Room simulation** — Each room's typed `stateJson` evolves under deterministic rules (drift, decay, chance events).
3. **Resource sync** — Station-level gauges derived from room state.
4. **Incident engine** — Threshold-based rules fire probabilistic incidents.
5. **Event log** — All state changes persisted as `EventLog` rows + broadcast via SSE.

Supports **pause / resume** and **speed control**. A `startAutoTick()` stub exists for server-driven auto-ticking; for now all ticks are manual.

---

## Agent AI pipeline

```
Personality prompt (.txt)
        +
Room state / memories / events
        ↓
  Ollama /api/generate
        ↓
  JSON decision { action, target, reason, speech, priority }
        ↓
  Decision parser (extract JSON, Zod validate)
        ↓
  Action validator (role-based allowed actions)
        ↓
  Effect handler (room deltas, resource updates, task reconciliation)
        ↓
  Persist: AgentActionHistory, AgentMemory, AgentSpeechLog, EventLog
        ↓
  SSE broadcast
```

- **`speech`** is flavor-only — it never overrides the validated `action`.
- If the LLM returns invalid JSON or a disallowed action, the system falls back to a safe default decision and still runs it through the same execution pipeline.
- Inter-agent chatter: if `speech` mentions another crew name, a separate **Chatter** event is logged.

---

## Docker (API only)

```bash
docker compose up --build
```

The Dockerfile builds `@bubies/shared` → generates Prisma → compiles the server. The runtime image contains compiled JS, Prisma schema, prompt files, and migrations. SQLite is persisted via a named volume.

**Ollama in Docker:** `docker-compose.yml` defaults `OLLAMA_BASE_URL` to `http://host.docker.internal:11434` (works on Docker Desktop for Mac/Windows). On Linux, use `--network host` or your host's LAN IP.

Point a local Next.js dev server at the container:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## Deployment

### Frontend (Vercel / Netlify)

The `apps/web` package is a standard Next.js app.

| Setting | Value |
|---------|-------|
| **Root directory** | `apps/web` |
| **Build command** | `cd ../.. && npm run build` (or `npm run build` from root) |
| **Output directory** | `apps/web/.next` |
| **Install command** | `npm install` (from repo root — sets up workspaces + shared) |
| **Env vars** | `NEXT_PUBLIC_API_URL` → your deployed API URL |

On Vercel, set the root directory to the repo root and override the build command to `npm run build`. Vercel auto-detects Next.js in `apps/web`.

### Backend (Railway / Render / Fly.io / VPS)

The API is a Node.js process — no serverless functions needed.

| Setting | Value |
|---------|-------|
| **Build** | `npm install && npm run build` |
| **Start** | `node apps/server/dist/index.js` |
| **Health check** | `GET /health` |
| **Env vars** | `DATABASE_URL`, `SERVER_PORT`, `CORS_ORIGIN`, `OLLAMA_*` |

**SQLite considerations:**

- Railway / Render / Fly.io support persistent volumes — mount one and set `DATABASE_URL=file:/data/starcrew.db`.
- For multi-instance or serverless, migrate to Postgres by changing `provider` in `schema.prisma` and switching `DATABASE_URL` to a connection string. Prisma handles the rest.
- On first deploy, run `npm run db:migrate:deploy && npm run db:seed` (or add to your start script).

**Ollama in production:**

- Self-host Ollama on the same VPS, a GPU box, or any machine reachable by the API.
- Set `OLLAMA_BASE_URL` to that machine's address.
- Without Ollama, the station sim still works — only the LLM agent loop is disabled.

### Current architecture (local-first)

```
localhost:3000  ←→  localhost:3001  ←→  SQLite file  +  Ollama :11434
  (Next.js)          (Fastify)
```

### Future hosted architecture

```
Vercel / Netlify        Railway / Fly.io          GPU VPS / cloud
  Next.js app     ←→     Fastify API       ←→     Ollama (or API-compat LLM)
                          Postgres / SQLite vol
```

The codebase is intentionally split so the frontend and backend can be deployed independently. `NEXT_PUBLIC_API_URL` and `CORS_ORIGIN` are the only bridge configuration.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| **`npm install` fails (EBUSY, EPERM, corrupted lockfile)** | Delete `package-lock.json` + all `node_modules/`, then `npm install` fresh. On Windows, close dev servers and exclude the repo from real-time antivirus during install. |
| **Web shows "Could not reach the station"** | Ensure `npm run dev` is running, `.env` has `NEXT_PUBLIC_API_URL=http://localhost:3001`, and `/health` responds in the browser. |
| **Ollama agent run fails** | Verify Ollama is running: `curl http://127.0.0.1:11434/api/tags`. First call after pulling a model is slow (30–60 s model load). |
| **`eslint-visitor-keys` / Node 18 warnings** | The repo pins ESLint 8 with an `overrides` entry. Use Node 20 LTS for least friction. |
| **Prisma `Cannot find module`** | Run `npm run db:generate` (or delete `node_modules` and `npm install`). |

---

## License

Private / unlicensed until you add one.
