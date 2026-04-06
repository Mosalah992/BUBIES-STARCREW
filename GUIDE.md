# BUBIES: STARCREW — Player & Operator Guide

Welcome aboard. This guide walks you through everything you can do in the station — from watching the crew live their lives to triggering chaos from the dev console.

---

## Opening the station

After running `npm run dev` from the repo root, open your browser to:

```
http://localhost:3000
```

You'll see the **station scene** — four illustrated rooms arranged in a 2x2 grid, an agent dock at the bottom, a status bar at the top, and a live event feed scrolling along the floor of the screen.

If you see "Could not reach the station", the API isn't running yet. Check that `http://localhost:3001/health` returns JSON.

---

## The station view

### Rooms

The station has four rooms, each with its own atmosphere and stats:

| Room | Vibe | What happens here |
|------|------|-------------------|
| **Hydroponics Garden** | Glowing grow lights, swaying plants, hanging vines, humid mist | Sumaya tends crops. Moisture, plant health, growth, nutrients, and blight risk change every tick. |
| **Med Bay** | Pulsing monitors, soft scanner glow, patient pods | Minx treats patients. Patient queue, supply levels, urgency, and sanitation fluctuate. |
| **Workshop / Science Lab** | Blinking terminals, sparks, cables, machines | Lilhade repairs, calibrates, experiments. Machine condition, experiment stability, power usage, and parts stock shift. |
| **Lounge / Rec Room** | Arcade flicker, smoke wisps, cozy clutter | Teeze lounges. Mess, smoke, morale drift, and distraction levels change — mostly upward. |

**Click any room** to open its **Room Inspector** — a popup showing the room's current stat numbers and description.

### Top status bar

The bar across the top shows:

- **Station name** and simulation tick count
- **Sim time** (in-game seconds elapsed)
- **Paused** indicator
- **Resource chips** — station-wide gauges like grid power, oxygen reserve, crew morale, biomass yield (derived from room states each tick)
- **SSE status** — a small dot showing whether the live connection to the API is active

### Agent dock

A horizontal row of crew cards sits above the event feed. Each card shows:

- **Avatar** — a gradient circle with the agent's initials and a role emoji
- **Name and role**
- **Activity status** — what the agent is currently doing ("tending trays", "chart review", etc.)
- **OFF badge** — a small red label appears if autonomy has been disabled for this agent

**Click any agent card** to open the **Agent Inspector** drawer on the right side.

### Agent inspector

When you focus an agent, a slide-out panel shows:

- **Name, role, and activity** status
- **Location** — which room they're in
- **Autonomy** — whether the AI loop is enabled
- **On comms** — a speech bubble showing the agent's most recent spoken line (flavor dialogue from the LLM)
- **Recent thoughts & lines** — a scrollable log of every decision the agent has made, showing:
  - Timestamp and tick number
  - Action taken and outcome (SUCCESS / FAIL / PARTIAL)
  - **Intent** — the mechanical reason the agent chose this action
  - **Quoted speech** — what they said aloud (if anything)
  - **To: [name]** — if the speech mentioned another crewmate (logged as inter-agent chatter)
- **Recent memories** — persistent memory lines the agent accumulates over time

Click **Done** or click outside the panel to close it.

### Event feed

The bottom strip is a live log of everything happening on the station. Lines are color-coded:

| Color | Meaning |
|-------|---------|
| Slate | System events |
| Sky blue | Simulation events (tick summaries) |
| Green | Agent actions |
| **Amber** | Agent speech ("Says · Name: ...") |
| **Violet** | Inter-agent chatter ("Chatter · A → B: ...") |
| Rose | Incidents |
| Amber | Task events |

New events appear at the top and scroll down. The feed holds the last ~100 events.

---

## Controlling the simulation

### Player controls (bottom bar)

Above the event feed, you'll see three buttons:

| Button | What it does |
|--------|-------------|
| **Advance tick** | Runs one simulation tick — rooms evolve, resources update, incidents may fire |
| **Pause** | Freezes the simulation clock (ticks become no-ops) |
| **Resume** | Unfreezes the clock |

Ticks are **manual** — the simulation only advances when you press the button. This lets you step through at your own pace.

If an error occurs (API down, etc.), a red banner appears above the buttons with a **Dismiss** link.

---

## The Dev console

Click the vertical **Dev** tab on the right edge of the screen. This opens the **Developer & Admin Console** — a separate panel with testing tools that aren't part of the in-fiction station UI.

### Ollama status

At the top, you'll see whether the local Ollama LLM is reachable:

- **Green** — connected, shows the active model name and base URL
- **Red** — unavailable, shows the error
- Lists available models if Ollama is running
- **Refresh** button to re-check

### Simulation speed

Change the tick interval (milliseconds between automatic ticks if auto-ticking is enabled server-side). For manual play, this mainly affects future auto-tick setups.

- Type a custom value or use the **preset buttons** (250ms, 500ms, 1s, 2s, 5s)
- Click **Apply** to send the new speed to the server

### Agent AI loop

Two buttons to run the Ollama-backed decision loop:

| Button | What it does |
|--------|-------------|
| **Run all agents** | Runs each agent's LLM pipeline sequentially — each one thinks, decides, and acts |
| **Run focused agent** | Runs only the agent you've clicked in the station view (grayed out if no agent is focused) |

Each run:
1. Sends the agent's personality prompt + room state + memories + recent events to Ollama
2. Gets a JSON decision back (action, target, reason, speech)
3. Validates the action against the agent's role
4. Executes the effect (room state changes, task updates, etc.)
5. Logs everything (action history, memory, speech log, event log)
6. Broadcasts changes via SSE (the station view updates live)

### Agent autonomy

A list of all four agents with a checkbox each:

- **Checked (Auto)** — the agent's LLM loop runs normally when triggered
- **Unchecked** — the agent is **disabled**; "Run all agents" and "Run agent" skip them with a "skipped — autonomy off" result. Useful for isolating one agent's behavior during testing.

The agent card on the station view shows a red **OFF** badge when autonomy is disabled.

### Assign task

A form to create a task and assign it to a specific agent:

1. Pick an **agent** from the dropdown
2. Enter a **title** (required) — e.g., "Patch conduit shielding"
3. Optionally add a **description**
4. Optionally pick a **target room**
5. Set **priority** (0–10, default 5)
6. Click **Assign task**

The task appears in the agent's task queue. When the agent runs, the task scheduler promotes `TODO` tasks to `IN_PROGRESS` and the agent's action may complete them.

### Incidents

**Preset buttons** — one-click incident triggers tied to specific rooms:

- Grid brownout (station-wide)
- Hydro leak alarm (Hydroponics Garden)
- Medical surge (Med Bay)
- Lab coolant fault (Workshop / Science Lab)
- Lounge electrical arc (Lounge / Rec Room)

**Custom incident form** — type your own title, description, and optionally pick a room.

All incidents appear in the event feed, the simulation snapshot, and broadcast via SSE.

### Reset world

A **Reset & re-seed world** button at the bottom. Confirms before acting. This:

1. Wipes all data (events, actions, memories, speech logs, tasks, incidents, agents, rooms, station)
2. Re-creates the station from the seed (4 rooms, 4 agents, starter tasks, one sample incident)
3. Clears your focused room/agent selection
4. Refreshes the entire station view

Use this when you want a clean slate.

---

## A typical play session

Here's a suggested flow for exploring the prototype:

1. **Open the station** at `localhost:3000`. Browse the rooms — click each one to see its stats.

2. **Advance a few ticks** using the bottom bar. Watch the room stats drift (moisture drops, mess accumulates, etc.). Check the event feed for threshold warnings.

3. **Open the Dev console** (right edge). Check that Ollama is green. If not, start Ollama and pull a model (`ollama pull mistral:latest`).

4. **Run all agents** from the Dev console. Watch the event feed light up with agent actions and speech. Click an agent card to see what they decided and said.

5. **Focus on one agent** — click Teeze's card, then use **Run focused agent** a few times. Read his thoughts and speech in the inspector. He'll probably nap, smoke, or ignore a task.

6. **Assign a task** to Sumaya: "Water the emergency reserve trays" targeting Hydroponics Garden. Advance a tick, then run her. See if she picks it up.

7. **Trigger an incident** — hit "Medical surge". Watch the Med Bay stats react on the next tick. Run Minx and see how she responds.

8. **Disable Teeze's autonomy** — uncheck his Auto box. Run all agents. Everyone acts except Teeze (his card shows OFF, his run result says "skipped").

9. **Experiment with speed** — set tick interval to 250ms for fast-forward (relevant when auto-tick is enabled later).

10. **Reset the world** when you want to start fresh.

---

## Keyboard shortcuts

There are no keyboard shortcuts yet — all interaction is mouse/touch. This is a planned improvement.

---

## Crew personalities

Each agent has a distinct voice that comes through in their speech lines and decision reasoning:

| Agent | Role | Personality | Speech style |
|-------|------|-------------|-------------|
| **Sumaya** | Gardener | Nurturing, observant, plant-loving | Warm, sensory, gently teasing. Plant metaphors. Checks on people like she checks soil. |
| **Minx** | Doctor | Calm, clinical, compassionate | Quiet precision, dry warmth, medical shorthand. "You're stable" is a gift. |
| **Lilhade** | Technician | Nerdy, focused, experimental | Technical, clipped, delighted by weird results. Mutters calculations. Treats machines like shy animals. |
| **Teeze** | Slacker | Unserious, lazy, funny, chaotic | Loose slang, trailing sentences, nicknames. Dodges work with reactor-level creativity. |

Speech is **flavor only** — it never overrides the structured action that actually changes the world. An agent can say "I should probably fix that" while their action is `nap`. That's by design (especially for Teeze).

---

## Tips

- **Speech appears in two places**: the event feed (as "Says" or "Chatter" lines) and the agent inspector (under "Recent thoughts & lines").
- **Incidents decay room stats** — triggering one then advancing ticks creates pressure for agents to respond.
- **Tasks flow through a lifecycle**: TODO → IN_PROGRESS → DONE/FAILED/CANCELLED. Agents with the right role-action can complete them.
- **The first Ollama call is slow** (~30-60s) because the model loads into memory. After that, responses are fast.
- **You can run agents without ticking** — they'll act on current room state. Ticking without running agents lets the world drift on its own.
- **Memories persist** — agents remember what they did. Over many runs, their memory list grows and influences future decisions.
- **Inter-agent chatter** happens when an agent's speech line mentions another crew member by name. Sumaya talking about Teeze's crumbs, Minx complaining about Teeze's missed check-up, Lilhade asking about Teeze's missing torque driver — it all gets tagged as chatter in the feed.

---

## What's not here yet

This is a prototype. Some things you might expect that aren't implemented:

- **Auto-ticking loop** — the server has the plumbing (`startAutoTick`) but ticks are manual for now
- **Agent movement between rooms** — agents stay in their assigned room
- **In-game clock display** — sim time is abstract units, not a day/night cycle
- **Sound effects / music** — the UI is visual-only
- **Save/load** — SQLite is the save file; reset is the only "load"
- **Multiplayer** — single browser, single station
- **Authentication** — no login; admin tools are open (v1 prototype)

---

*Welcome to the station. The plants need water, the patients need triage, the machines need calibration, and Teeze needs a nap. Have fun.*
