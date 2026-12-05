# Giftify

An intelligence agent that reads your iMessage conversations and builds a living profile of each contact — their interests (fashion, video games, cooking...), personality, communication style, and concrete gift ideas derived from it all.

Headless backend, three services. Architecture adapted from [Tama-Bot-chi](https://github.com/jp-215/Tama-Bot-chi), minus the auto-reply: Giftify only observes.

## How it works

```
chat.db (~/Library/Messages)
   │  read-only
   ▼
watchdog/watcher.py ── backfill + 3s poll ──► Agent API (port 5000)
                                                  │  Claude profiler
                                                  ▼
                                          local document store (MongoDB-ready)

bridge/server.py (port 5001) — AppleScript send, kept for future outbound features
```

| Service | Port | Role |
|---------|------|------|
| Agent API | 5000 | Ingests messages, runs the Claude profiler, serves profiles |
| iMessage Bridge | 5001 | Sends iMessages via AppleScript (idle for now) |
| Watchdog | — | Polls `chat.db`, backfills history, streams messages to the agent |

On first run the watchdog backfills the last 200 messages per contact so profiles populate immediately, then watches live. The agent re-profiles a contact every time they accumulate 5 new messages, merging new evidence into the existing profile — profiles visibly evolve.

Storage is a local SQLite-backed document store with a MongoDB-shaped API (`agent/storage/store.py`). When the real MongoDB schema lands, that one file swaps to pymongo.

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

View the intelligence:

```bash
python scripts/profiles.py                 # all profiles
python scripts/profiles.py "+15551234567"  # one contact
curl localhost:5000/profiles | python3 -m json.tool
```

## Configuration (agent/.env and environment)

| Variable | Default | Description |
|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | required | Anthropic API key (agent) |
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
