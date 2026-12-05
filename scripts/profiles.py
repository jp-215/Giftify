"""
Pretty-print intelligence profiles from the Giftify agent.

Usage:
    python scripts/profiles.py              # all profiles
    python scripts/profiles.py +1555...     # one contact
"""
import os
import sys
from typing import Any, Dict

import requests

AGENT_API_URL = os.getenv("AGENT_API_URL", "http://127.0.0.1:5000")


def render_profile(profile: Dict[str, Any]) -> None:
    """
    Print one profile in a readable terminal format.

    Args:
        profile: Profile document from the agent API.
    """
    print("=" * 62)
    print(f"  {profile.get('_id', 'unknown')}")
    print("=" * 62)
    if profile.get("summary"):
        print(f"  {profile['summary']}")
    if profile.get("relationship_context"):
        print(f"  Relationship: {profile['relationship_context']}")

    interests = profile.get("interests", [])
    if interests:
        print("\n  Interests:")
        for item in sorted(interests, key=lambda x: -x.get("confidence", 0)):
            conf = item.get("confidence", 0)
            print(f"    - {item.get('topic', '?'):<20} {conf:.0%}")
            for ev in item.get("evidence", [])[:2]:
                print(f"        \"{ev}\"")

    traits = profile.get("personality_traits", [])
    if traits:
        print("\n  Personality:")
        for item in sorted(traits, key=lambda x: -x.get("confidence", 0)):
            print(f"    - {item.get('trait', '?'):<20} {item.get('confidence', 0):.0%}")

    style = profile.get("communication_style", {})
    if style:
        rendered = ", ".join(f"{k}: {v}" for k, v in style.items() if v)
        print(f"\n  Style: {rendered}")

    gifts = profile.get("gift_ideas", [])
    if gifts:
        print("\n  Gift ideas:")
        for idea in gifts:
            print(f"    * {idea}")

    print(
        f"\n  (v{profile.get('version', 0)}, "
        f"{profile.get('messages_analyzed', 0)} messages analyzed)\n"
    )


def main() -> None:
    """Fetch and render profiles from the agent API."""
    try:
        if len(sys.argv) > 1:
            contact_id = sys.argv[1]
            response = requests.get(f"{AGENT_API_URL}/profiles/{contact_id}", timeout=10)
            if response.status_code == 404:
                print(f"No profile yet for {contact_id}")
                sys.exit(1)
            response.raise_for_status()
            render_profile(response.json())
        else:
            response = requests.get(f"{AGENT_API_URL}/profiles", timeout=10)
            response.raise_for_status()
            data = response.json()
            if not data.get("profiles"):
                print("No profiles built yet. Is the watchdog running?")
                return
            for profile in data["profiles"]:
                render_profile(profile)
            print(f"{data['count']} profile(s) total")
    except requests.exceptions.ConnectionError:
        print(f"Cannot connect to agent at {AGENT_API_URL}. Is it running?")
        sys.exit(1)


if __name__ == "__main__":
    main()
