"""
Configuration management for the Giftify intelligence agent.
"""
import os
from dotenv import load_dotenv

# Load agent/.env regardless of the process's working directory
load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))


class Config:
    """Application configuration loaded from environment / .env."""

    # Anthropic
    ANTHROPIC_API_KEY = os.getenv('ANTHROPIC_API_KEY')
    CLAUDE_MODEL = os.getenv('CLAUDE_MODEL', 'claude-sonnet-5')

    # Services
    BRIDGE_SERVER_URL = os.getenv('BRIDGE_SERVER_URL', 'http://localhost:5001')

    # MongoDB Atlas (read by storage/store.py; listed here for documentation)
    MONGODB_URI = os.getenv('MONGODB_URI')
    MONGODB_DB = os.getenv('MONGODB_DB', 'giftify')

    # Apify agentic tooling
    APIFY_API_TOKEN = os.getenv('APIFY_API_TOKEN')
    APIFY_SEARCH_ACTOR = os.getenv('APIFY_SEARCH_ACTOR', 'apify/google-search-scraper')
    # Social profile scrapers, used when a contact's messages tag a profile
    APIFY_INSTAGRAM_ACTOR = os.getenv('APIFY_INSTAGRAM_ACTOR', 'apify/instagram-profile-scraper')
    APIFY_TIKTOK_ACTOR = os.getenv('APIFY_TIKTOK_ACTOR', 'clockworks/tiktok-scraper')
    APIFY_FACEBOOK_ACTOR = os.getenv('APIFY_FACEBOOK_ACTOR', 'apify/facebook-pages-scraper')
    # Hashtag/trend scrapers for trending-gift discovery
    APIFY_IG_HASHTAG_ACTOR = os.getenv('APIFY_IG_HASHTAG_ACTOR', 'apify/instagram-hashtag-scraper')
    # Max seconds a synchronous actor run may take.
    APIFY_RUN_TIMEOUT = int(os.getenv('APIFY_RUN_TIMEOUT', '120'))
    # Seconds between content scout cycles (default: hourly).
    CONTENT_REFRESH_INTERVAL = int(os.getenv('CONTENT_REFRESH_INTERVAL', '3600'))
    # Contacts scouted per cycle, strongest interests first.
    CONTENT_MAX_CONTACTS_PER_CYCLE = int(os.getenv('CONTENT_MAX_CONTACTS_PER_CYCLE', '5'))

    # Profiling behavior
    # Run the profiler once a contact accumulates this many unanalyzed messages.
    PROFILE_BATCH_SIZE = int(os.getenv('PROFILE_BATCH_SIZE', '5'))
    # Cap on how many messages are fed to Claude in a single profiling call.
    PROFILE_MAX_MESSAGES = int(os.getenv('PROFILE_MAX_MESSAGES', '200'))

    @classmethod
    def validate(cls) -> bool:
        """
        Validate required configuration.

        Returns:
            True if configuration is valid.

        Raises:
            ValueError: If ANTHROPIC_API_KEY is missing.
        """
        if not cls.ANTHROPIC_API_KEY:
            raise ValueError("ANTHROPIC_API_KEY is required (set it in agent/.env)")
        return True
