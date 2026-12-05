"""
Configuration management for the Giftify intelligence agent.
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Application configuration loaded from environment / .env."""

    # Anthropic
    ANTHROPIC_API_KEY = os.getenv('ANTHROPIC_API_KEY')
    CLAUDE_MODEL = os.getenv('CLAUDE_MODEL', 'claude-sonnet-5')

    # Services
    BRIDGE_SERVER_URL = os.getenv('BRIDGE_SERVER_URL', 'http://localhost:5001')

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
