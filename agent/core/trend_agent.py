"""
Global gift-trend agent.

An agentic Claude loop (native tool use, sequential execution) that scrapes
TikTok and Instagram gift hashtags via Apify, distills what's actually
trending into named gift ideas, and saves them to the `trends` collection.
Unlike the per-contact content scout, this agent is contact-agnostic: its
output powers the Trends page and gives the recommender a seasonal signal.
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

TREND_SYSTEM_PROMPT = """You are Giftify's trend analyst. Your job: find out what gift ideas are trending on social media RIGHT NOW and record them.

Plan:
1. Call sample_tiktok_corpus (limit 60) — a pre-scraped corpus of ~1000 recent TikTok gift posts sorted by plays. Optionally call it again with a keyword to dig into a theme. Only use scrape_gift_trends live if the corpus is empty.
2. Read the captions and stats. Look for repeated, concrete, giftable IDEAS — "custom pet portrait", "heated blanket", "ninja creami" — not vague themes.
3. Call save_trend for each distinct idea (aim for 10-15 total). Set heat from the evidence: repetition across posts, play counts, recency. Include a representative example_url and the post's cover_url as image_url when available, and cite stats (e.g. "4.2M plays across 3 posts").
4. Finish with a one-line summary.

Rules: sequential tool calls only. Today is early December — holiday gifting season, so weight Christmas-relevant ideas up. Skip obvious ads and giveaway spam."""

MAX_TURNS = 24


def analyze_trends() -> Optional[Dict[str, Any]]:
    """
    Run the agentic trend analysis loop.

    Returns:
        {"trends_saved": int, "summary": str}, or None if Apify is not
        configured.
    """
    if not Config.APIFY_API_TOKEN:
        logger.info("APIFY_API_TOKEN not set; skipping trend analysis")
        return None

    client = Anthropic(api_key=Config.ANTHROPIC_API_KEY)
    messages: List[Dict[str, Any]] = [{
        "role": "user",
        "content": "Find the gift ideas trending right now and save them.",
    }]

    trends_saved = 0
    summary = ""

    for _ in range(MAX_TURNS):
        try:
            response = client.messages.create(
                model=Config.CLAUDE_MODEL,
                max_tokens=8192,
                system=TREND_SYSTEM_PROMPT,
                tools=TOOL_DEFINITIONS,
                messages=messages,
            )
        except anthropic.APIError as e:
            logger.error("Trend agent API error: %s", e)
            break

        if response.stop_reason != "tool_use":
            summary = "".join(
                block.text for block in response.content if block.type == "text"
            ).strip()
            break

        messages.append({"role": "assistant", "content": response.content})
        tool_results = []
        for block in response.content:
            if block.type != "tool_use":
                continue
            logger.info("Trend agent tool: %s(%s)",
                        block.name, json.dumps(block.input)[:200])
            result = execute_tool(block.name, block.input)
            if block.name == "save_trend" and result.get("saved"):
                trends_saved += 1
            tool_results.append({
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": json.dumps(result),
            })
        messages.append({"role": "user", "content": tool_results})

    logger.info("Trend analysis done: %d trends saved. %s", trends_saved, summary)
    return {"trends_saved": trends_saved, "summary": summary}
