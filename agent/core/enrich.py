"""
Content enrichment: pull a representative image for a scraped gift item.

Fetches the item's page and extracts its og:image / twitter:image meta tag —
the same image the site shows when the link is shared. Keeps apify-data cards
visual without inventing imagery.
"""
import logging
import re
from typing import Optional

import requests

logger = logging.getLogger(__name__)

_HEADERS = {
    "User-Agent": ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                   "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"),
    "Accept": "text/html,application/xhtml+xml",
}

# og:image / twitter:image in either attribute order
_META_PATTERNS = [
    re.compile(r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)(?::src)?["\'][^>]*content=["\']([^"\']+)["\']', re.I),
    re.compile(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\'](?:og:image|twitter:image)(?::src)?["\']', re.I),
]


def fetch_og_image(url: str, timeout: int = 8) -> Optional[str]:
    """
    Extract the og:image URL from a page.

    Args:
        url: Page URL to inspect.
        timeout: Request timeout in seconds.

    Returns:
        Absolute image URL, or None if the page has none / fetch failed.
    """
    if not url or not url.startswith("http"):
        return None
    try:
        response = requests.get(url, headers=_HEADERS, timeout=timeout, stream=True)
        # First 200KB is more than enough to cover <head>
        html = response.raw.read(200_000, decode_content=True).decode("utf-8", errors="ignore")
    except Exception:
        return None

    for pattern in _META_PATTERNS:
        match = pattern.search(html)
        if match:
            image = match.group(1).strip()
            if image.startswith("//"):
                image = "https:" + image
            if image.startswith("http"):
                return image
    return None
