# Giftify 🎁

**Never give a bad gift again.** Giftify is an iMessage intelligence agent that quietly reads your conversations and turns them into gift recommendations — so when the holidays roll around, you already know exactly what everyone wants.

For each contact it builds a living intelligence profile: their interests (fashion, video games, cooking...), personality, communication style, and — the payoff — concrete gift ideas derived from everything they've ever told you. Profiles evolve as new messages arrive, so by the time Christmas, Diwali, Valentine's Day, or a birthday shows up, the recommendations are already waiting.

Headless backend, three services. Architecture adapted from [Tama-Bot-chi](https://github.com/jp-215/Tama-Bot-chi), minus the auto-reply: Giftify only observes, it never sends.

## How it works

```
chat.db (~/Library/Messages)
   │  read-only
   ▼
watchdog/watcher.py ── backfill + 3s poll ──► Agent API (port 5002)
                                                  │  Claude profiler
                                                  ▼
                                          local document store (MongoDB-ready)

bridge/server.py (port 5001) — AppleScript send, kept for future outbound features
```

| Service | Port | Role |
|---------|------|------|
| Agent API | 5002 | Ingests messages, runs the Claude profiler, serves profiles + gift ideas |
| iMessage Bridge | 5001 | Sends iMessages via AppleScript (idle for now) |
| Watchdog | — | Polls `chat.db`, backfills history, streams messages to the agent |

On first run the watchdog backfills the last 200 messages per contact so profiles populate immediately, then watches live. The agent re-profiles a contact every time they accumulate 5 new messages, merging the new evidence into the existing profile — interests gain or lose confidence, and gift ideas sharpen over time.

Storage is a local SQLite-backed document store with a MongoDB-shaped API (`agent/storage/store.py`). When the real MongoDB schema lands, that one file swaps to pymongo.

## What a profile looks like

Each contact's profile contains:

- **summary** — a 1–2 sentence portrait of who they are
- **interests** — topics with confidence scores and message evidence
- **personality_traits** — with confidence scores
- **communication_style** — tone, formality, emoji usage, responsiveness
- **relationship_context** — friend, coworker, family...
- **gift_ideas** — concrete suggestions derived from all of the above

## Prerequisites

- macOS with iMessage signed in
- Python 3.12+
- An Anthropic API key
- **Full Disk Access** granted to your terminal (System Settings > Privacy & Security > Full Disk Access, add Terminal/iTerm, restart terminal)

## Setup

```bash
# Agent
cd agent && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && deactivate && cd ..

# Bridge
cd bridge && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && deactivate && cd ..

# Watchdog
cd watchdog && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && deactivate && cd ..

# Config
cp agent/.env.example agent/.env   # then fill in ANTHROPIC_API_KEY
```

## Running

Three terminals, from the repo root:

```bash
# Terminal 1 — Agent API
cd agent && source .venv/bin/activate && python main.py

# Terminal 2 — Bridge (optional for profiling)
cd bridge && source .venv/bin/activate && python server.py

# Terminal 3 — Watchdog (starts backfill + live watch)
cd watchdog && source .venv/bin/activate && python watcher.py
```

View the intelligence and gift ideas:

```bash
python scripts/profiles.py                 # all profiles
python scripts/profiles.py "+15551234567"  # one contact
curl localhost:5002/profiles | python3 -m json.tool
```

> **Why port 5002?** macOS AirPlay Receiver listens on port 5000, so the agent defaults to 5002. Override with `AGENT_PORT` (and `AGENT_API_URL` for the watchdog and scripts).

## Configuration (agent/.env and environment)

| Variable | Default | Description |
|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | required | Anthropic API key (agent) |
| `AGENT_PORT` | `5002` | Agent API port (5000 is taken by macOS AirPlay) |
| `AGENT_API_URL` | `http://127.0.0.1:5002` | Agent URL used by the watchdog and scripts |
| `CLAUDE_MODEL` | `claude-sonnet-5` | Model used for profiling |
| `PROFILE_BATCH_SIZE` | `5` | Unanalyzed messages per contact that trigger a profiling run |
| `PROFILE_MAX_MESSAGES` | `200` | Max messages fed to Claude per profiling call |
| `POLL_INTERVAL` | `3` | Seconds between chat.db polls (watchdog) |
| `BACKFILL_PER_CONTACT` | `200` | Messages per contact ingested on first run (watchdog) |
| `GIFTIFY_DB_PATH` | `agent/data/giftify.db` | Local document store location |

## Agent API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health + store statistics |
| `POST` | `/ingest/messages` | Batch message ingest (used by the watchdog) |
| `GET` | `/ingest/watermark` | Highest chat.db ROWID already ingested |
| `GET` | `/contacts` | Tracked contacts |
| `GET` | `/profiles` | All intelligence profiles |
| `GET` | `/profiles/{contact_id}` | One contact's profile |
| `POST` | `/profiles/{contact_id}/refresh` | Force a profiling run now |

## Privacy

Everything runs on your machine. `chat.db` is opened read-only, profiles live in a local SQLite file, and the only thing that leaves your laptop is the message batches sent to the Anthropic API for profiling. Giftify never sends an iMessage.

## Roadmap

- Holiday-aware recommendations — weight gift ideas by the nearest upcoming occasion (Christmas, birthdays, Valentine's Day)
- MongoDB backend (swap `agent/storage/store.py` to pymongo)
- Outbound features over the bridge (e.g. "ask them subtly")
