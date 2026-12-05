"""
Giftify Intelligence Agent API (port 5002 by default; AGENT_PORT overrides).

Receives messages from the watchdog, stores them in the local document store,
and runs the Claude profiler to build per-contact intelligence profiles
(interests, personality, communication style, gift ideas).
"""
import logging
import os
import time
from typing import Any, Dict, List, Optional

import uvicorn
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from config import Config
from core import scheduler
from core.content_agent import scout_content_for_contact
from core.profiler import profile_contact
from storage.store import db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("giftify-agent")

Config.validate()

app = FastAPI(
    title="Giftify Intelligence Agent",
    version="1.0.0",
    description="Builds personality and interest profiles from iMessage conversations",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic models ────────────────────────────────────────────────────

class IncomingMessage(BaseModel):
    rowid: int
    contact_id: str
    chat_id: Optional[str] = None
    text: str
    is_from_me: bool
    timestamp: float


class IngestRequest(BaseModel):
    messages: List[IncomingMessage]


class IngestResponse(BaseModel):
    ingested: int
    duplicates: int
    contacts_queued_for_profiling: List[str]


class HealthResponse(BaseModel):
    status: str
    model: str
    storage_backend: str
    messages_stored: int
    contacts_tracked: int
    profiles_built: int
    users_stored: int
    interests_stored: int
    personality_traits_stored: int
    apify_data_items: int


# ── Helpers ────────────────────────────────────────────────────────────

def _upsert_contact(contact_id: str, timestamp: float) -> None:
    """
    Create or update the contact document for a handle.

    Args:
        contact_id: Phone number or email of the contact.
        timestamp: Unix timestamp of the message being ingested.
    """
    contacts = db.collection("contacts")
    existing = contacts.find_one({"_id": contact_id})
    if existing:
        contacts.update_one(contact_id, {
            "last_message_at": max(existing.get("last_message_at", 0), timestamp),
            "message_count": existing.get("message_count", 0) + 1,
        })
    else:
        contacts.replace_one(contact_id, {
            "first_seen": timestamp,
            "last_message_at": timestamp,
            "message_count": 1,
        })


def _run_profiler(contact_id: str, force: bool = False) -> None:
    """
    Background task wrapper around profile_contact with error logging.

    Args:
        contact_id: Contact handle to profile.
        force: Bypass the batch-size threshold.
    """
    try:
        profile_contact(contact_id, force=force)
    except RuntimeError as e:
        logger.error("Profiling failed for %s: %s", contact_id, e)


# ── Endpoints ──────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Health check with store statistics."""
    return HealthResponse(
        status="healthy",
        model=Config.CLAUDE_MODEL,
        storage_backend=db.backend,
        messages_stored=db.collection("messages").count(),
        contacts_tracked=db.collection("contacts").count(),
        profiles_built=db.collection("profiles").count(),
        users_stored=db.collection("user").count(),
        interests_stored=db.collection("interests").count(),
        personality_traits_stored=db.collection("personality").count(),
        apify_data_items=db.collection("apify-data").count(),
    )


@app.get("/ingest/watermark")
async def get_watermark() -> Dict[str, int]:
    """Highest chat.db ROWID already ingested; the watchdog resumes from here."""
    return {"watermark": db.collection("messages").max_int_id()}


@app.post("/ingest/messages", response_model=IngestResponse)
async def ingest_messages(request: IngestRequest, background_tasks: BackgroundTasks) -> IngestResponse:
    """
    Ingest a batch of messages from the watchdog.

    Dedupes on chat.db ROWID, upserts contact records, and queues profiling
    for any contact that crossed the unanalyzed-message threshold.
    """
    messages_col = db.collection("messages")
    ingested = 0
    duplicates = 0
    touched_contacts: set = set()

    for msg in request.messages:
        inserted = messages_col.insert_one({
            "_id": msg.rowid,
            "contact_id": msg.contact_id,
            "chat_id": msg.chat_id,
            "text": msg.text,
            "is_from_me": msg.is_from_me,
            "timestamp": msg.timestamp,
            "analyzed": False,
            "ingested_at": time.time(),
        })
        if inserted:
            ingested += 1
            _upsert_contact(msg.contact_id, msg.timestamp)
            touched_contacts.add(msg.contact_id)
        else:
            duplicates += 1

    queued: List[str] = []
    for contact_id in touched_contacts:
        pending = messages_col.count({"contact_id": contact_id, "analyzed": False})
        if pending >= Config.PROFILE_BATCH_SIZE:
            background_tasks.add_task(_run_profiler, contact_id)
            queued.append(contact_id)

    logger.info(
        "Ingested %d messages (%d duplicates), profiling queued for %s",
        ingested, duplicates, queued or "nobody",
    )
    return IngestResponse(
        ingested=ingested,
        duplicates=duplicates,
        contacts_queued_for_profiling=queued,
    )


@app.get("/contacts")
async def list_contacts() -> Dict[str, Any]:
    """List all tracked contacts with message counts."""
    contacts = db.collection("contacts").find()
    contacts.sort(key=lambda c: c.get("last_message_at", 0), reverse=True)
    return {"contacts": contacts, "count": len(contacts)}


@app.get("/profiles")
async def list_profiles() -> Dict[str, Any]:
    """List every intelligence profile built so far."""
    profiles = db.collection("profiles").find()
    profiles.sort(key=lambda p: p.get("last_updated") or 0, reverse=True)
    return {"profiles": profiles, "count": len(profiles)}


@app.get("/profiles/{contact_id}")
async def get_profile(contact_id: str) -> Dict[str, Any]:
    """Get the intelligence profile for one contact."""
    profile = db.collection("profiles").find_one({"_id": contact_id})
    if not profile:
        raise HTTPException(status_code=404, detail=f"No profile yet for {contact_id}")
    return profile


# ── Intelligence collections (MongoDB Atlas schema) ────────────────────

@app.get("/users")
async def list_users() -> Dict[str, Any]:
    """List all user docs (frontend contact picker feed)."""
    users = db.collection("user").find()
    users.sort(key=lambda u: u.get("updated_at") or 0, reverse=True)
    return {"users": users, "count": len(users)}


@app.get("/users/{contact_id}")
async def get_user(contact_id: str) -> Dict[str, Any]:
    """Get the user collection document for one contact."""
    user = db.collection("user").find_one({"_id": contact_id})
    if not user:
        raise HTTPException(status_code=404, detail=f"No user doc yet for {contact_id}")
    return user


@app.get("/interests/{contact_id}")
async def get_interests(contact_id: str) -> Dict[str, Any]:
    """Get the interests collection entries for one contact."""
    interests = db.collection("interests").find({"contact_id": contact_id})
    interests.sort(key=lambda i: i.get("confidence", 0), reverse=True)
    return {"contact_id": contact_id, "interests": interests, "count": len(interests)}


@app.get("/personality/{contact_id}")
async def get_personality(contact_id: str) -> Dict[str, Any]:
    """Get the personality collection entries for one contact."""
    traits = db.collection("personality").find({"contact_id": contact_id})
    traits.sort(key=lambda t: t.get("confidence", 0), reverse=True)
    return {"contact_id": contact_id, "personality": traits, "count": len(traits)}


ALLOWED_IMAGE_HOSTS = ("tiktokcdn", "cdninstagram", "fbcdn")


@app.get("/image")
async def proxy_image(url: str) -> Any:
    """
    Proxy a social-CDN image so the browser can render covers that reject
    hotlinking (signed TikTok/IG CDN URLs). Restricted to known CDN hosts.
    """
    from urllib.parse import urlparse

    import requests as _requests
    from fastapi.responses import Response

    host = urlparse(url).hostname or ""
    if not url.startswith("https://") or not any(a in host for a in ALLOWED_IMAGE_HOSTS):
        raise HTTPException(status_code=400, detail="URL host not allowed")
    try:
        upstream = _requests.get(url, timeout=10, headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        })
    except _requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"Upstream fetch failed: {e}") from e
    if upstream.status_code != 200:
        raise HTTPException(status_code=upstream.status_code, detail="Upstream error")
    content_type = upstream.headers.get("Content-Type", "image/jpeg")
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=415, detail="Upstream is not an image")
    return Response(
        content=upstream.content,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/trends")
async def list_trends() -> Dict[str, Any]:
    """Global trending gift ideas, hottest first (Trends page feed)."""
    trends = db.collection("trends").find()
    trends.sort(key=lambda t: (t.get("heat", 0), t.get("scraped_at", 0)), reverse=True)
    return {"trends": trends, "count": len(trends)}


@app.post("/trends/refresh")
async def refresh_trends(background_tasks: BackgroundTasks) -> Dict[str, Any]:
    """Run the trend agent now, outside the hourly schedule."""
    if not Config.APIFY_API_TOKEN:
        raise HTTPException(status_code=503, detail="APIFY_API_TOKEN is not configured")
    from core.trend_agent import analyze_trends
    background_tasks.add_task(analyze_trends)
    return {"trend_analysis_queued": True}


@app.get("/intelligence/{contact_id}")
async def get_intelligence(contact_id: str) -> Dict[str, Any]:
    """Combined intelligence for one contact: user doc + interests + personality."""
    user = db.collection("user").find_one({"_id": contact_id})
    interests = db.collection("interests").find({"contact_id": contact_id})
    interests.sort(key=lambda i: i.get("confidence", 0), reverse=True)
    traits = db.collection("personality").find({"contact_id": contact_id})
    traits.sort(key=lambda t: t.get("confidence", 0), reverse=True)
    if not user and not interests:
        raise HTTPException(status_code=404, detail=f"No intelligence yet for {contact_id}")
    return {"user": user or {}, "interests": interests, "personality": traits}


@app.get("/content")
async def list_content(limit: int = 200) -> Dict[str, Any]:
    """List scraped gift items across all contacts (frontend catalog feed)."""
    items = db.collection("apify-data").find()
    items.sort(key=lambda c: c.get("scraped_at", 0), reverse=True)
    items = items[:max(1, min(limit, 1000))]
    return {"content": items, "count": len(items)}


@app.get("/content/{contact_id}")
async def get_content(contact_id: str) -> Dict[str, Any]:
    """Get scraped gift items (apify-data collection) saved for one contact."""
    items = db.collection("apify-data").find({"contact_id": contact_id})
    items.sort(key=lambda c: c.get("scraped_at", 0), reverse=True)
    return {"contact_id": contact_id, "content": items, "count": len(items)}


@app.post("/content/{contact_id}/refresh")
async def refresh_content(contact_id: str, background_tasks: BackgroundTasks) -> Dict[str, Any]:
    """
    Trigger the agentic content scout for one contact now, outside the
    hourly schedule. Runs in the background; poll GET /content/{contact_id}.
    """
    if not Config.APIFY_API_TOKEN:
        raise HTTPException(status_code=503, detail="APIFY_API_TOKEN is not configured")
    if not db.collection("interests").find_one({"contact_id": contact_id}):
        raise HTTPException(
            status_code=409,
            detail=f"No interests stored for {contact_id} yet — profile them first",
        )
    background_tasks.add_task(scout_content_for_contact, contact_id)
    return {"contact_id": contact_id, "scout_queued": True}


@app.post("/profiles/{contact_id}/refresh")
async def refresh_profile(contact_id: str) -> Dict[str, Any]:
    """
    Force a profiling run for a contact, even below the batch threshold.

    Runs synchronously so the caller gets the updated profile back.
    """
    if not db.collection("contacts").find_one({"_id": contact_id}):
        raise HTTPException(status_code=404, detail=f"Unknown contact {contact_id}")

    try:
        updated = profile_contact(contact_id, force=True)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))

    if updated is None:
        profile = db.collection("profiles").find_one({"_id": contact_id})
        if profile:
            return {"profile": profile, "updated": False,
                    "reason": "No new messages to analyze"}
        raise HTTPException(
            status_code=409,
            detail="No messages available to build a profile from",
        )
    return {"profile": updated, "updated": True}


if __name__ == "__main__":
    # Default to 5002: macOS AirPlay Receiver (ControlCenter) occupies 5000.
    port = int(os.getenv("AGENT_PORT", "5002"))
    print(f"Starting Giftify Intelligence Agent on port {port}...")
    print(f"Model: {Config.CLAUDE_MODEL}")
    print(f"Storage: {db.backend}")
    scheduler.start()
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
