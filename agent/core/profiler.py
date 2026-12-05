"""
Claude-powered profiling engine.

Reads a contact's unanalyzed messages from the store, merges them with the
contact's existing intelligence profile, and asks Claude to return the full
updated profile as structured JSON. Profiles evolve incrementally as new
messages flow in.
"""
import json
import logging
import re
import time
from typing import Any, Dict, List, Optional

import anthropic
from anthropic import Anthropic

from config import Config
from core.social import extract_social_handles
from storage.store import db

logger = logging.getLogger(__name__)

PROFILE_SYSTEM_PROMPT = """You are an intelligence analyst that builds a profile of a person based on their text messages.

You receive the person's EXISTING profile (may be empty) and a batch of NEW messages from a conversation. Messages labeled [THEM] were written by the person being profiled - these are your primary signal. Messages labeled [ME] were written by the device owner and are only context.

Merge the new evidence into the existing profile and return the FULL updated profile. Keep existing findings unless new evidence contradicts them; raise or lower confidence based on how strongly the new messages support each item.

Return ONLY valid JSON with exactly these keys:
- summary: string, 1-2 sentence portrait of who this person is
- interests: array of {topic: string (e.g. "fashion", "video games", "cooking"), confidence: number 0-1, evidence: array of short strings quoting or paraphrasing supporting messages}
- personality_traits: array of {trait: string (e.g. "extroverted", "sarcastic", "planner"), confidence: number 0-1}
- communication_style: {tone: string, formality: string, emoji_usage: string, responsiveness: string}
- relationship_context: string, your best read on their relationship to the device owner (friend, coworker, family, etc.)
- gift_ideas: array of strings, concrete gift suggestions derived from their interests

No markdown, no code fences, no commentary - raw JSON only."""


def _strip_json_fences(text: str) -> str:
    """
    Remove markdown code fences that Claude sometimes wraps JSON in.

    Args:
        text: Raw text from a Claude response.

    Returns:
        Plain JSON string with fences removed.
    """
    text = text.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    return text.strip()


def _empty_profile(contact_id: str) -> Dict[str, Any]:
    """
    Build the initial empty profile document for a contact.

    Args:
        contact_id: The contact's handle (phone/email).

    Returns:
        A profile dict with empty findings.
    """
    return {
        "_id": contact_id,
        "summary": "",
        "interests": [],
        "personality_traits": [],
        "communication_style": {},
        "relationship_context": "",
        "gift_ideas": [],
        "messages_analyzed": 0,
        "last_updated": None,
        "version": 0,
    }


def _format_messages(messages: List[Dict[str, Any]]) -> str:
    """
    Render stored messages as a labeled transcript for the prompt.

    Args:
        messages: Message documents sorted oldest-first.

    Returns:
        One line per message, labeled [THEM] or [ME].
    """
    lines = []
    for msg in messages:
        label = "[ME]" if msg.get("is_from_me") else "[THEM]"
        lines.append(f"{label} {msg.get('text', '')}")
    return "\n".join(lines)


def _call_claude(existing_profile: Dict[str, Any], transcript: str) -> Optional[Dict[str, Any]]:
    """
    Ask Claude to merge new messages into the existing profile.

    Args:
        existing_profile: The contact's current profile document.
        transcript: Labeled message transcript.

    Returns:
        Parsed profile JSON from Claude, or None if parsing failed.

    Raises:
        RuntimeError: On Anthropic API authentication, rate limit, or request errors.
    """
    client = Anthropic(api_key=Config.ANTHROPIC_API_KEY)

    # Strip bookkeeping fields so the model only sees the analytical content
    profile_for_prompt = {
        key: value for key, value in existing_profile.items()
        if key not in ("_id", "messages_analyzed", "last_updated", "version")
    }

    user_prompt = f"""EXISTING PROFILE:
{json.dumps(profile_for_prompt, indent=2)}

NEW MESSAGES:
{transcript}

Return the full updated profile JSON."""

    try:
        response = client.messages.create(
            model=Config.CLAUDE_MODEL,
            max_tokens=2048,
            system=PROFILE_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_prompt}],
        )
    except anthropic.AuthenticationError as e:
        raise RuntimeError(f"Anthropic API key invalid or expired: {e}") from e
    except anthropic.RateLimitError as e:
        raise RuntimeError(f"Anthropic rate limit exceeded: {e}") from e
    except anthropic.BadRequestError as e:
        raise RuntimeError(f"Anthropic bad request (check CLAUDE_MODEL='{Config.CLAUDE_MODEL}'): {e}") from e
    except anthropic.APIStatusError as e:
        raise RuntimeError(f"Anthropic API error {e.status_code}: {e.message}") from e

    raw = _strip_json_fences("".join(
        block.text for block in response.content if block.type == "text"
    ))
    try:
        parsed: Dict[str, Any] = json.loads(raw)
        return parsed
    except json.JSONDecodeError:
        logger.error("Claude returned unparseable profile JSON: %s", raw[:300])
        return None


def _slug(text: str) -> str:
    """
    Normalize a topic/trait into a stable document-id fragment.

    Args:
        text: Raw topic or trait string from the profile.

    Returns:
        Lowercase, hyphenated slug.
    """
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "unknown"


def _sync_intelligence_collections(contact_id: str, profile: Dict[str, Any]) -> None:
    """
    Fan the profile out into the Atlas schema's dedicated collections.

    user        — one doc per contact: summary, style, relationship, gift ideas
    interests   — many per user: what the person is interested in
    personality — many per user: what they're enthusiastic about

    Interest/personality documents are upserted keyed on "<contact_id>:<slug>"
    so re-profiling updates confidence in place.

    Args:
        contact_id: The contact's handle.
        profile: The freshly updated profile document.
    """
    now = time.time()
    db.collection("user").replace_one(contact_id, {
        "contact_id": contact_id,
        "summary": profile.get("summary", ""),
        "communication_style": profile.get("communication_style", {}),
        "relationship_context": profile.get("relationship_context", ""),
        "gift_ideas": profile.get("gift_ideas", []),
        "messages_analyzed": profile.get("messages_analyzed", 0),
        "profile_version": profile.get("version", 0),
        "updated_at": now,
    })
    interests_col = db.collection("interests")
    for item in profile.get("interests", []):
        topic = item.get("topic")
        if not topic:
            continue
        interests_col.replace_one(f"{contact_id}:{_slug(topic)}", {
            "contact_id": contact_id,
            "topic": topic,
            "confidence": item.get("confidence", 0),
            "evidence": item.get("evidence", []),
            "updated_at": now,
        })

    personality_col = db.collection("personality")
    for item in profile.get("personality_traits", []):
        trait = item.get("trait")
        if not trait:
            continue
        personality_col.replace_one(f"{contact_id}:{_slug(trait)}", {
            "contact_id": contact_id,
            "trait": trait,
            "confidence": item.get("confidence", 0),
            "updated_at": now,
        })


def profile_contact(contact_id: str, force: bool = False) -> Optional[Dict[str, Any]]:
    """
    Update a contact's intelligence profile from their unanalyzed messages.

    Args:
        contact_id: The contact's handle (phone/email).
        force: Run even if the unanalyzed batch is below PROFILE_BATCH_SIZE.

    Returns:
        The updated profile document, or None if there was nothing to analyze
        or Claude's output could not be parsed.

    Raises:
        RuntimeError: On Anthropic API errors (propagated from _call_claude).
    """
    messages_col = db.collection("messages")
    profiles_col = db.collection("profiles")

    pending = messages_col.find({"contact_id": contact_id, "analyzed": False})
    if not pending:
        logger.info("No unanalyzed messages for %s", contact_id)
        return None

    if not force and len(pending) < Config.PROFILE_BATCH_SIZE:
        logger.info(
            "Only %d unanalyzed messages for %s (threshold %d), skipping",
            len(pending), contact_id, Config.PROFILE_BATCH_SIZE,
        )
        return None

    pending.sort(key=lambda m: m.get("timestamp", 0))
    batch = pending[-Config.PROFILE_MAX_MESSAGES:]

    existing = profiles_col.find_one({"_id": contact_id}) or _empty_profile(contact_id)

    logger.info("Profiling %s from %d new messages...", contact_id, len(batch))
    updated = _call_claude(existing, _format_messages(batch))
    if updated is None:
        return None

    updated["_id"] = contact_id
    updated["messages_analyzed"] = existing.get("messages_analyzed", 0) + len(batch)
    updated["last_updated"] = time.time()
    updated["version"] = existing.get("version", 0) + 1
    profiles_col.replace_one(contact_id, updated)
    _sync_intelligence_collections(contact_id, updated)

    # Social tags in the conversation are an extra intelligence source: store
    # them on the user doc so the content scout can scrape those profiles.
    handles = extract_social_handles(
        messages_col.find({"contact_id": contact_id})
    )
    if handles:
        db.collection("user").update_one(contact_id, {"social_profiles": handles})
        logger.info("Found %d social profiles for %s", len(handles), contact_id)

    for msg in batch:
        messages_col.update_one(msg["_id"], {"analyzed": True})

    logger.info(
        "Profile for %s updated to v%d (%d interests, %d traits)",
        contact_id,
        updated["version"],
        len(updated.get("interests", [])),
        len(updated.get("personality_traits", [])),
    )
    return updated
