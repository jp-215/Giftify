"""
Apify scraping exposed as native Claude agentic tools (Anthropic tool-use).

This is deliberately NOT an MCP server: the tool schemas below are passed
straight into the Anthropic Messages API, and execute_tool() runs each call
in-process. The content agent (core/content_agent.py) drives the loop and
executes tool calls strictly one at a time.

Tools:
    run_apify_actor — trigger any Apify actor synchronously and get its
                      dataset items back
    save_content    — persist a curated content item into the `content`
                      collection
"""
import hashlib
import json
import logging
import re
import time
from typing import Any, Dict, List, Optional

import requests

from config import Config
from storage.store import db

logger = logging.getLogger(__name__)

APIFY_BASE_URL = "https://api.apify.com/v2"

# Tool schemas in Anthropic tool-use format, passed directly to messages.create
TOOL_DEFINITIONS: List[Dict[str, Any]] = [
    {
        "name": "run_apify_actor",
        "description": (
            "Run an Apify actor synchronously and return its dataset items. "
            "Use this to scrape the web for gift-relevant content (products, "
            "articles, trends) about a contact's interests. The default search "
            f"actor is '{Config.APIFY_SEARCH_ACTOR}' which takes "
            '{"queries": "<search terms>"} as run input. Results are truncated '
            "to keep responses small — refine the query rather than paging."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "actor_id": {
                    "type": "string",
                    "description": (
                        "Apify actor id, e.g. 'apify/google-search-scraper'. "
                        f"Default: '{Config.APIFY_SEARCH_ACTOR}'."
                    ),
                },
                "run_input": {
                    "type": "object",
                    "description": "JSON run input for the actor.",
                },
                "max_items": {
                    "type": "integer",
                    "description": "Max dataset items to return (default 10).",
                },
            },
            "required": ["run_input"],
        },
    },
    {
        "name": "scrape_gift_trends",
        "description": (
            "Scrape trending gift content from TikTok or Instagram by hashtag "
            "— what people are actually buying and recommending right now. "
            "Prefer this over plain web search for discovering CURRENT gift "
            "trends; then use run_apify_actor (web search) to find small-shop "
            "purchase links for the trending ideas. Good hashtags: giftideas, "
            "tiktokmademebuyit, giftguide2026, or '<interest>gifts' like "
            "cookinggifts."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "platform": {
                    "type": "string",
                    "enum": ["tiktok", "instagram"],
                    "description": "Which platform to pull trends from.",
                },
                "hashtag": {
                    "type": "string",
                    "description": "Hashtag without the # prefix, e.g. 'giftideas'.",
                },
                "max_items": {
                    "type": "integer",
                    "description": "Max trending posts to return (default 8).",
                },
            },
            "required": ["platform", "hashtag"],
        },
    },
    {
        "name": "scrape_social_profile",
        "description": (
            "Scrape a contact's public Instagram, TikTok, or Facebook profile "
            "via Apify as an extra intelligence source. Returns bio, stats, "
            "and recent post captions. Use when the contact's user doc lists "
            "social_profiles; derive interests from what they post."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "platform": {
                    "type": "string",
                    "enum": ["instagram", "tiktok", "facebook"],
                    "description": "Which platform the handle belongs to.",
                },
                "handle": {
                    "type": "string",
                    "description": "Profile handle without the @ prefix.",
                },
            },
            "required": ["platform", "handle"],
        },
    },
    {
        "name": "save_interest",
        "description": (
            "Save or update one interest for a contact in the interests "
            "collection. Use for interests discovered from scraped social "
            "profiles (cite the social evidence) — this feeds the "
            "intelligence layer, not just the gift list."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "contact_id": {"type": "string", "description": "Contact handle this interest belongs to."},
                "topic": {"type": "string", "description": "Interest topic, e.g. 'street photography'."},
                "confidence": {"type": "number", "description": "0-1 confidence based on evidence strength."},
                "evidence": {
                    "type": "array", "items": {"type": "string"},
                    "description": "Short strings citing the supporting posts/bio.",
                },
            },
            "required": ["contact_id", "topic", "confidence"],
        },
    },
    {
        "name": "sample_tiktok_corpus",
        "description": (
            "Sample the pre-scraped TikTok gift-post corpus (tiktok-raw "
            "collection, ~1000 recent posts across gift hashtags) sorted by "
            "play count. MUCH faster and cheaper than a live scrape — use "
            "this first for trend analysis; only fall back to "
            "scrape_gift_trends if it returns nothing."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "keyword": {
                    "type": "string",
                    "description": "Optional keyword to filter captions, e.g. 'cozy' or 'tech'.",
                },
                "limit": {
                    "type": "integer",
                    "description": "Max posts to return (default 40).",
                },
            },
        },
    },
    {
        "name": "save_trend",
        "description": (
            "Save one trending gift idea (not contact-specific) into the "
            "trends collection. Distill what multiple posts point at — a "
            "giftable idea, not a single video. heat reflects how strongly "
            "the scraped posts support it right now (views, repetition, "
            "recency)."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "idea": {"type": "string", "description": "Short name of the gift idea, e.g. 'Custom pet portrait'."},
                "description": {"type": "string", "description": "1-2 sentences on why it's trending and who it suits."},
                "platform": {"type": "string", "description": "Where it's trending: tiktok, instagram, or both."},
                "hashtag": {"type": "string", "description": "Hashtag it surfaced from, without #."},
                "heat": {"type": "number", "description": "0-1 trend strength based on the scraped evidence."},
                "example_url": {"type": "string", "description": "URL of a representative post or product (optional)."},
                "image_url": {"type": "string", "description": "Cover/thumbnail URL from the scraped post (optional)."},
                "stats": {"type": "string", "description": "Supporting numbers, e.g. '2.1M plays across 3 posts' (optional)."},
            },
            "required": ["idea", "description", "platform", "hashtag", "heat"],
        },
    },
    {
        "name": "save_content",
        "description": (
            "Save one curated gift item (product, shop, idea) for a contact "
            "into the apify-data collection. Call once per item worth "
            "keeping; skip low-quality or irrelevant scrape results."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "contact_id": {"type": "string", "description": "Contact handle this content is for."},
                "topic": {"type": "string", "description": "The interest this content relates to, e.g. 'cooking'."},
                "title": {"type": "string", "description": "Short title of the item."},
                "url": {"type": "string", "description": "Source URL."},
                "summary": {"type": "string", "description": "1-2 sentence note on why this fits the contact."},
                "source": {"type": "string", "description": "Where it came from, e.g. the actor id."},
            },
            "required": ["contact_id", "topic", "title", "summary"],
        },
    },
]


def run_apify_actor(actor_id: str, run_input: Dict[str, Any],
                    max_items: int = 10) -> Dict[str, Any]:
    """
    Trigger an Apify actor and wait for its dataset items.

    Args:
        actor_id: Actor id like 'apify/google-search-scraper'.
        run_input: JSON run input passed to the actor.
        max_items: Maximum dataset items to return.

    Returns:
        {"items": [...]} on success, {"error": "..."} on failure.
    """
    if not Config.APIFY_API_TOKEN:
        return {"error": "APIFY_API_TOKEN is not configured"}

    # Apify URLs address actors as user~name rather than user/name
    url = (
        f"{APIFY_BASE_URL}/acts/{actor_id.replace('/', '~')}"
        "/run-sync-get-dataset-items"
    )
    try:
        response = requests.post(
            url,
            params={
                "token": Config.APIFY_API_TOKEN,
                "timeout": Config.APIFY_RUN_TIMEOUT,
                "limit": max_items,
                "format": "json",
            },
            json=run_input,
            timeout=Config.APIFY_RUN_TIMEOUT + 30,
        )
    except requests.RequestException as e:
        logger.error("Apify request failed for %s: %s", actor_id, e)
        return {"error": f"Apify request failed: {e}"}

    if response.status_code >= 400:
        logger.error("Apify actor %s returned %d: %s",
                     actor_id, response.status_code, response.text[:300])
        return {"error": f"Apify returned {response.status_code}: {response.text[:300]}"}

    try:
        items = response.json()
    except json.JSONDecodeError:
        return {"error": "Apify returned non-JSON output"}

    if not isinstance(items, list):
        items = [items]
    # Trim bulky fields so tool results stay small enough for the model
    trimmed = [
        {k: v for k, v in item.items() if not isinstance(v, (list, dict)) or k in ("organicResults",)}
        if isinstance(item, dict) else item
        for item in items[:max_items]
    ]
    return {"items": trimmed, "count": len(trimmed)}


def _trim(value: Any, depth: int = 0) -> Any:
    """
    Shrink a scraped payload so it fits in a tool result: lists capped at 5,
    strings at 300 chars, nesting at 3 levels.

    Args:
        value: Any JSON-shaped value from an actor's dataset.
        depth: Current recursion depth.

    Returns:
        Trimmed copy of the value.
    """
    if depth >= 3:
        return "..." if isinstance(value, (dict, list)) else value
    if isinstance(value, str):
        return value[:300]
    if isinstance(value, list):
        return [_trim(v, depth + 1) for v in value[:5]]
    if isinstance(value, dict):
        return {k: _trim(v, depth + 1) for k, v in value.items()}
    return value


def scrape_social_profile(platform: str, handle: str) -> Dict[str, Any]:
    """
    Scrape a public social profile through the platform's Apify actor.

    Args:
        platform: 'instagram', 'tiktok', or 'facebook'.
        handle: Profile handle without the @ prefix.

    Returns:
        {"profile": {...}} trimmed scrape result, or {"error": "..."}.
    """
    actors = {
        "instagram": (Config.APIFY_INSTAGRAM_ACTOR,
                      {"usernames": [handle]}),
        "tiktok": (Config.APIFY_TIKTOK_ACTOR,
                   {"profiles": [handle], "resultsPerPage": 5,
                    "shouldDownloadVideos": False, "shouldDownloadCovers": False}),
        "facebook": (Config.APIFY_FACEBOOK_ACTOR,
                     {"startUrls": [{"url": f"https://www.facebook.com/{handle}"}]}),
    }
    if platform not in actors:
        return {"error": f"Unknown platform: {platform}"}
    actor_id, run_input = actors[platform]
    result = run_apify_actor(actor_id, run_input, max_items=3)
    if "error" in result:
        return result
    return {"platform": platform, "handle": handle,
            "profile": _trim(result.get("items", []))}


def scrape_gift_trends(platform: str, hashtag: str,
                       max_items: int = 8) -> Dict[str, Any]:
    """
    Scrape trending posts for a hashtag on TikTok or Instagram.

    Args:
        platform: 'tiktok' or 'instagram'.
        hashtag: Hashtag without the # prefix.
        max_items: Max posts to return.

    Returns:
        {"trends": [...]} trimmed post data, or {"error": "..."}.
    """
    hashtag = hashtag.lstrip("#")
    actors = {
        "tiktok": (Config.APIFY_TIKTOK_ACTOR,
                   {"hashtags": [hashtag], "resultsPerPage": max_items,
                    "shouldDownloadVideos": False, "shouldDownloadCovers": False,
                    "shouldDownloadSubtitles": False}),
        "instagram": (Config.APIFY_IG_HASHTAG_ACTOR,
                      {"hashtags": [hashtag], "resultsLimit": max_items}),
    }
    if platform not in actors:
        return {"error": f"Unknown platform: {platform}"}
    actor_id, run_input = actors[platform]
    result = run_apify_actor(actor_id, run_input, max_items=max_items)
    if "error" in result:
        return result
    return {"platform": platform, "hashtag": hashtag,
            "trends": _trim(result.get("items", []))}


def save_interest(contact_id: str, topic: str, confidence: float,
                  evidence: Optional[List[str]] = None) -> Dict[str, Any]:
    """
    Upsert one interest document discovered from social data.

    Args:
        contact_id: Contact handle the interest belongs to.
        topic: Interest topic.
        confidence: 0-1 confidence.
        evidence: Supporting strings citing posts/bio.

    Returns:
        {"saved": True, "_id": str}
    """
    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-") or "unknown"
    doc_id = f"{contact_id}:{slug}"
    db.collection("interests").replace_one(doc_id, {
        "contact_id": contact_id,
        "topic": topic,
        "confidence": max(0.0, min(1.0, float(confidence))),
        "evidence": evidence or [],
        "source": "social",
        "updated_at": time.time(),
    })
    return {"saved": True, "_id": doc_id}


def save_content(contact_id: str, topic: str, title: str, summary: str,
                 url: str = "", source: str = "") -> Dict[str, Any]:
    """
    Persist a curated content item into the `apify-data` collection.

    Args:
        contact_id: Contact handle this content is for.
        topic: Interest topic the content relates to.
        title: Short item title.
        summary: Why this fits the contact.
        url: Source URL (optional).
        source: Actor or site it came from (optional).

    Returns:
        {"saved": bool, "_id": str}
    """
    from core.enrich import fetch_og_image

    digest = hashlib.sha256(f"{contact_id}:{title}:{url}".encode()).hexdigest()[:16]
    doc_id = f"{contact_id}:{digest}"
    saved = db.collection("apify-data").replace_one(doc_id, {
        "contact_id": contact_id,
        "topic": topic,
        "title": title,
        "url": url,
        "summary": summary,
        "source": source,
        "image_url": fetch_og_image(url) or "",
        "scraped_at": time.time(),
    })
    return {"saved": bool(saved), "_id": doc_id}


def sample_tiktok_corpus(keyword: str = "", limit: int = 40) -> Dict[str, Any]:
    """
    Sample the pre-scraped tiktok-raw corpus, most-played first.

    Args:
        keyword: Optional caption filter (case-insensitive substring).
        limit: Max posts to return.

    Returns:
        {"posts": [...], "corpus_size": int}
    """
    docs = db.collection("tiktok-raw").find()
    if keyword:
        kw = keyword.lower()
        docs = [d for d in docs if kw in (d.get("text") or "").lower()]
    docs.sort(key=lambda d: d.get("play_count", 0), reverse=True)
    posts = [{
        "text": (d.get("text") or "")[:220],
        "plays": d.get("play_count", 0),
        "likes": d.get("digg_count", 0),
        "hashtags": d.get("hashtags", [])[:6],
        "url": d.get("url", ""),
        "cover_url": d.get("cover_url", ""),
        "created_at": d.get("created_at", ""),
    } for d in docs[:max(1, min(limit, 80))]]
    return {"posts": posts, "corpus_size": db.collection("tiktok-raw").count()}


def save_trend(idea: str, description: str, platform: str, hashtag: str,
               heat: float, example_url: str = "", image_url: str = "",
               stats: str = "") -> Dict[str, Any]:
    """
    Upsert one global trending gift idea into the `trends` collection.

    Args:
        idea: Short name of the gift idea.
        description: Why it's trending / who it suits.
        platform: tiktok, instagram, or both.
        hashtag: Source hashtag without #.
        heat: 0-1 trend strength.
        example_url: Representative post/product URL.
        image_url: Cover/thumbnail URL.
        stats: Supporting numbers.

    Returns:
        {"saved": True, "_id": str}
    """
    slug = re.sub(r"[^a-z0-9]+", "-", idea.lower()).strip("-")[:60] or "idea"
    # Signed CDN cover URLs are too long for the model to copy reliably —
    # resolve the authoritative cover from the corpus by post URL instead.
    if example_url:
        corpus_post = db.collection("tiktok-raw").find_one({"url": example_url})
        if corpus_post and corpus_post.get("cover_url"):
            image_url = corpus_post["cover_url"]
    db.collection("trends").replace_one(slug, {
        "idea": idea,
        "description": description,
        "platform": platform,
        "hashtag": hashtag.lstrip("#"),
        "heat": max(0.0, min(1.0, float(heat))),
        "example_url": example_url,
        "image_url": image_url,
        "stats": stats,
        "scraped_at": time.time(),
    })
    return {"saved": True, "_id": slug}


def execute_tool(name: str, tool_input: Dict[str, Any]) -> Dict[str, Any]:
    """
    Dispatch one tool call from the agentic loop. Never raises — errors are
    returned as tool results so the model can adapt.

    Args:
        name: Tool name from the model's tool_use block.
        tool_input: The model-provided input payload.

    Returns:
        JSON-serializable tool result.
    """
    try:
        if name == "run_apify_actor":
            return run_apify_actor(
                actor_id=tool_input.get("actor_id") or Config.APIFY_SEARCH_ACTOR,
                run_input=tool_input.get("run_input", {}),
                max_items=int(tool_input.get("max_items", 10)),
            )
        if name == "scrape_gift_trends":
            return scrape_gift_trends(
                platform=tool_input["platform"],
                hashtag=tool_input["hashtag"],
                max_items=int(tool_input.get("max_items", 8)),
            )
        if name == "scrape_social_profile":
            return scrape_social_profile(
                platform=tool_input["platform"],
                handle=tool_input["handle"],
            )
        if name == "save_interest":
            return save_interest(
                contact_id=tool_input["contact_id"],
                topic=tool_input["topic"],
                confidence=tool_input["confidence"],
                evidence=tool_input.get("evidence"),
            )
        if name == "sample_tiktok_corpus":
            return sample_tiktok_corpus(
                keyword=tool_input.get("keyword", ""),
                limit=int(tool_input.get("limit", 40)),
            )
        if name == "save_trend":
            return save_trend(
                idea=tool_input["idea"],
                description=tool_input["description"],
                platform=tool_input["platform"],
                hashtag=tool_input["hashtag"],
                heat=tool_input["heat"],
                example_url=tool_input.get("example_url", ""),
                image_url=tool_input.get("image_url", ""),
                stats=tool_input.get("stats", ""),
            )
        if name == "save_content":
            return save_content(
                contact_id=tool_input["contact_id"],
                topic=tool_input["topic"],
                title=tool_input["title"],
                summary=tool_input["summary"],
                url=tool_input.get("url", ""),
                source=tool_input.get("source", ""),
            )
        return {"error": f"Unknown tool: {name}"}
    except Exception as e:
        logger.exception("Tool %s failed", name)
        return {"error": f"{type(e).__name__}: {e}"}
