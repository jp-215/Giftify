"""
Social handle extraction.

Scans a contact's stored messages for Instagram / TikTok / Facebook profile
links and tags. Extracted handles are stored on the contact's `user` document
(social_profiles) and used by the content scout as an extra intelligence
source: profiles get scraped via Apify and their signals feed the interests
collection.
"""
import re
from typing import Any, Dict, List

# Path segments that are platform features, not profile handles
_NOT_PROFILES = {
    "p", "reel", "reels", "stories", "explore", "share", "tv", "accounts",
    "groups", "watch", "events", "marketplace", "photo.php", "story.php",
    "profile.php", "pages", "hashtag", "t", "music", "tag", "discover",
    "live", "foryou", "following", "search", "legal", "about", "help",
}

_PATTERNS = {
    "instagram": [
        re.compile(r"instagram\.com/([A-Za-z0-9_.]{2,30})", re.I),
        re.compile(r"\b(?:ig|insta|instagram)\s*[:\-]?\s*@([A-Za-z0-9_.]{2,30})", re.I),
    ],
    "tiktok": [
        re.compile(r"tiktok\.com/@([A-Za-z0-9_.]{2,24})", re.I),
        re.compile(r"\btiktok\s*[:\-]?\s*@([A-Za-z0-9_.]{2,24})", re.I),
    ],
    "facebook": [
        re.compile(r"facebook\.com/([A-Za-z0-9.]{3,50})", re.I),
        re.compile(r"\bfb\s*[:\-]?\s*@([A-Za-z0-9.]{3,50})", re.I),
    ],
}

_PROFILE_URLS = {
    "instagram": "https://www.instagram.com/{handle}",
    "tiktok": "https://www.tiktok.com/@{handle}",
    "facebook": "https://www.facebook.com/{handle}",
}


def extract_social_handles(messages: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    """
    Pull social profile handles out of a conversation's messages.

    Both directions are scanned: a handle shared by either side of the
    conversation is a lead about the contact's orbit.

    Args:
        messages: Message documents with a "text" field.

    Returns:
        Deduped list of {"platform", "handle", "url"} dicts.
    """
    found: Dict[str, Dict[str, str]] = {}
    for msg in messages:
        text = msg.get("text") or ""
        for platform, patterns in _PATTERNS.items():
            for pattern in patterns:
                for match in pattern.finditer(text):
                    handle = match.group(1).strip(".").lower()
                    if handle in _NOT_PROFILES or len(handle) < 2:
                        continue
                    key = f"{platform}:{handle}"
                    found[key] = {
                        "platform": platform,
                        "handle": handle,
                        "url": _PROFILE_URLS[platform].format(handle=handle),
                    }
    return list(found.values())
