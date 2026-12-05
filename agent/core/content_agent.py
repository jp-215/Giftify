"""
Agentic content scout.

Runs a Claude tool-use loop over the Apify tools (tools/apify_tools.py) to
find gift-relevant web content for one contact based on their interests
collection. Everything is strictly sequential: one Claude call at a time,
one tool execution at a time, one contact at a time.

Not an MCP server — the tools live in-process and are passed to the
Anthropic Messages API as native tool definitions.
"""
import json
import logging
from typing import Any, Dict, List, Optional

import anthropic
from anthropic import Anthropic

from config import Config
from storage.store import db
from tools.apify_tools import TOOL_DEFINITIONS, execute_tool

logger = logging.getLogger(__name__)

CONTENT_SYSTEM_PROMPT = """You are Giftify's content scout. You are given one contact's interest profile. Your job is to find fresh, gift-relevant items for their strongest interests and save the best ones into the apify-data collection.

Strongly prefer smaller e-commerce stores, independent makers, and small business shops (Etsy sellers, boutique brands, local shops) over big-box retailers — Giftify's angle is gifts people can't find on the first page of Amazon.

If the contact has social_profiles listed, start there: call
scrape_social_profile for each (at most 2 profiles), read the bio and recent
post captions, and call save_interest for up to 3 interests the social data
reveals (cite the posts as evidence). Then run gift searches informed by BOTH
the message-derived and social-derived interests.

Rules:
- Work on at most the top 3 interests by confidence.
- For each interest, lead with trends, not plain web search: call scrape_gift_trends (tiktok or instagram) with a hashtag like "<interest>gifts" or "giftideas" to see what people are actually buying right now. Then call run_apify_actor (web search) to find small-shop purchase links for the trending concepts that fit this contact.
- Call save_content for the 2-3 genuinely good items per interest. Include the result URL when available, and mention in the summary when an item reflects a current TikTok/IG trend.
- If a trends call errors or returns nothing useful, fall back to run_apify_actor web search alone.
- Skip sponsored junk, dead results, big-box listings, and anything that doesn't fit the contact.
- Work sequentially: one tool call at a time, finish one interest before starting the next.
- When done, reply with a one-line summary of what you saved. Do not save more than 10 items total."""

MAX_TURNS = 20


def scout_content_for_contact(contact_id: str) -> Optional[Dict[str, Any]]:
    """
    Run the agentic content loop for one contact.

    Args:
        contact_id: Contact handle to scout content for.

    Returns:
        {"contact_id", "items_saved", "summary"} or None if the contact has
        no interests to work from or Apify is not configured.
    """
    if not Config.APIFY_API_TOKEN:
        logger.info("APIFY_API_TOKEN not set; skipping content scout")
        return None

    interests = db.collection("interests").find({"contact_id": contact_id})
    if not interests:
        logger.info("No interests stored for %s; skipping content scout", contact_id)
        return None

    interests.sort(key=lambda i: i.get("confidence", 0), reverse=True)
    interest_brief = [
        {"topic": i.get("topic"), "confidence": i.get("confidence")}
        for i in interests[:5]
    ]

    user_doc = db.collection("user").find_one({"_id": contact_id}) or {}
    social_profiles = user_doc.get("social_profiles", [])

    client = Anthropic(api_key=Config.ANTHROPIC_API_KEY)
    messages: List[Dict[str, Any]] = [{
        "role": "user",
        "content": (
            f"Contact: {contact_id}\n"
            f"Interests (strongest first):\n{json.dumps(interest_brief, indent=2)}\n"
            f"social_profiles: {json.dumps(social_profiles)}\n\n"
            "Find and save gift-relevant content for this contact."
        ),
    }]

    items_saved = 0
    summary = ""

    for _ in range(MAX_TURNS):
        try:
            response = client.messages.create(
                model=Config.CLAUDE_MODEL,
                max_tokens=2048,
                system=CONTENT_SYSTEM_PROMPT,
                tools=TOOL_DEFINITIONS,
                messages=messages,
            )
        except anthropic.APIError as e:
            logger.error("Content agent API error for %s: %s", contact_id, e)
            break

        if response.stop_reason != "tool_use":
            summary = "".join(
                block.text for block in response.content if block.type == "text"
            ).strip()
            break

        # Execute the requested tools strictly one at a time, in order
        messages.append({"role": "assistant", "content": response.content})
        tool_results = []
        for block in response.content:
            if block.type != "tool_use":
                continue
            logger.info("Content agent tool: %s(%s)",
                        block.name, json.dumps(block.input)[:200])
            result = execute_tool(block.name, block.input)
            if block.name == "save_content" and result.get("saved"):
                items_saved += 1
            tool_results.append({
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": json.dumps(result),
            })
        messages.append({"role": "user", "content": tool_results})

    logger.info("Content scout for %s done: %d items saved. %s",
                contact_id, items_saved, summary)
    return {"contact_id": contact_id, "items_saved": items_saved, "summary": summary}
