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
import time
from typing import Any, Dict, List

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
    digest = hashlib.sha256(f"{contact_id}:{title}:{url}".encode()).hexdigest()[:16]
    doc_id = f"{contact_id}:{digest}"
    saved = db.collection("apify-data").replace_one(doc_id, {
        "contact_id": contact_id,
        "topic": topic,
        "title": title,
        "url": url,
        "summary": summary,
        "source": source,
        "scraped_at": time.time(),
    })
    return {"saved": bool(saved), "_id": doc_id}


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
