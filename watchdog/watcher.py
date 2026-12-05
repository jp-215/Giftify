"""
Giftify iMessage Watchdog.

Polls ~/Library/Messages/chat.db for messages and feeds them to the
Intelligence Agent API for profiling. Unlike a reply bot, this watchdog is
read-only: it never sends messages, it only observes.

On first run (empty agent store) it backfills the most recent
BACKFILL_PER_CONTACT messages per contact so profiles populate immediately,
then switches to live polling.

Usage:
    python watcher.py

Requires:
    - Agent API running on port 5000
    - Full Disk Access granted to Terminal (to read chat.db)
"""
import logging
import os
import signal
import sqlite3
import sys
import time
from typing import Any, Dict, List

import requests

# Configuration
AGENT_API_URL = os.getenv("AGENT_API_URL", "http://127.0.0.1:5000")
POLL_INTERVAL_SECONDS = int(os.getenv("POLL_INTERVAL", "3"))
BACKFILL_PER_CONTACT = int(os.getenv("BACKFILL_PER_CONTACT", "200"))
INGEST_CHUNK_SIZE = int(os.getenv("INGEST_CHUNK_SIZE", "100"))
MESSAGES_DB = os.path.expanduser("~/Library/Messages/chat.db")

# Seconds between the Unix epoch (1970) and Apple's epoch (2001)
APPLE_EPOCH_OFFSET = 978307200

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("giftify-watchdog")

running = True


def signal_handler(sig: int, frame: Any) -> None:
    """Handle shutdown signals gracefully."""
    global running
    logger.info("Shutting down watchdog...")
    running = False


signal.signal(signal.SIGINT, signal_handler)
signal.signal(signal.SIGTERM, signal_handler)


def _row_to_message(row: tuple) -> Dict[str, Any]:
    """
    Convert a chat.db result row into an agent ingest payload.

    Args:
        row: (ROWID, text, date, is_from_me, sender_handle, chat_identifier)

    Returns:
        Message dict matching the agent's IncomingMessage model.
    """
    mac_time = row[2] / 1000000000  # nanoseconds to seconds
    unix_time = mac_time + APPLE_EPOCH_OFFSET
    is_from_me = bool(row[3])
    # For outgoing messages handle.id is NULL; attribute them to the chat so
    # they land in the same contact's conversation context.
    contact_id = row[4] or row[5] or "unknown"

    return {
        "rowid": row[0],
        "text": row[1],
        "timestamp": unix_time,
        "is_from_me": is_from_me,
        "contact_id": contact_id,
        "chat_id": row[5],
    }


def get_new_messages(since_rowid: int) -> List[Dict[str, Any]]:
    """
    Query chat.db for all messages (both directions) after a given ROWID.

    Args:
        since_rowid: Only return messages with ROWID greater than this.

    Returns:
        List of message payloads ordered oldest-first.

    Raises:
        sqlite3.OperationalError: If the database is locked or inaccessible.
    """
    conn = sqlite3.connect(MESSAGES_DB)
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT
            message.ROWID,
            message.text,
            message.date,
            message.is_from_me,
            handle.id as sender,
            chat.chat_identifier
        FROM message
        LEFT JOIN handle ON message.handle_id = handle.ROWID
        LEFT JOIN chat_message_join ON message.ROWID = chat_message_join.message_id
        LEFT JOIN chat ON chat_message_join.chat_id = chat.ROWID
        WHERE message.ROWID > ?
          AND message.text IS NOT NULL
          AND message.text != ''
        ORDER BY message.ROWID ASC
        """,
        (since_rowid,),
    )
    rows = cursor.fetchall()
    conn.close()
    return [_row_to_message(row) for row in rows]


def get_backfill_messages() -> List[Dict[str, Any]]:
    """
    Collect the most recent BACKFILL_PER_CONTACT messages for every contact.

    Uses a window function to rank each contact's messages newest-first and
    keeps the top N per contact, both incoming and outgoing.

    Returns:
        List of message payloads ordered oldest-first by ROWID.

    Raises:
        sqlite3.OperationalError: If the database is locked or inaccessible.
    """
    conn = sqlite3.connect(MESSAGES_DB)
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT ROWID, text, date, is_from_me, sender, chat_identifier FROM (
            SELECT
                message.ROWID as ROWID,
                message.text as text,
                message.date as date,
                message.is_from_me as is_from_me,
                handle.id as sender,
                chat.chat_identifier as chat_identifier,
                ROW_NUMBER() OVER (
                    PARTITION BY COALESCE(handle.id, chat.chat_identifier)
                    ORDER BY message.ROWID DESC
                ) as rank
            FROM message
            LEFT JOIN handle ON message.handle_id = handle.ROWID
            LEFT JOIN chat_message_join ON message.ROWID = chat_message_join.message_id
            LEFT JOIN chat ON chat_message_join.chat_id = chat.ROWID
            WHERE message.text IS NOT NULL
              AND message.text != ''
        )
        WHERE rank <= ?
        ORDER BY ROWID ASC
        """,
        (BACKFILL_PER_CONTACT,),
    )
    rows = cursor.fetchall()
    conn.close()
    return [_row_to_message(row) for row in rows]


def send_to_agent(messages: List[Dict[str, Any]]) -> bool:
    """
    POST a batch of messages to the agent's ingest endpoint in chunks.

    Args:
        messages: Message payloads to ingest.

    Returns:
        True if every chunk was accepted, False if any chunk failed.
    """
    ok = True
    for i in range(0, len(messages), INGEST_CHUNK_SIZE):
        chunk = messages[i:i + INGEST_CHUNK_SIZE]
        try:
            response = requests.post(
                f"{AGENT_API_URL}/ingest/messages",
                json={"messages": chunk},
                timeout=30,
            )
            if response.status_code != 200:
                logger.error(
                    "Agent ingest returned %d: %s",
                    response.status_code, response.text[:200],
                )
                ok = False
                continue
            data = response.json()
            queued = data.get("contacts_queued_for_profiling", [])
            if queued:
                logger.info("Profiling queued for: %s", ", ".join(queued))
        except requests.exceptions.ConnectionError:
            logger.error("Cannot connect to Agent API at %s", AGENT_API_URL)
            ok = False
        except requests.exceptions.Timeout:
            logger.error("Agent ingest request timed out")
            ok = False
    return ok


def get_watermark() -> int:
    """
    Fetch the agent's ingest watermark (highest ROWID already stored).

    Returns:
        The watermark ROWID, or -1 if the agent is unreachable.
    """
    try:
        response = requests.get(f"{AGENT_API_URL}/ingest/watermark", timeout=10)
        if response.status_code == 200:
            return int(response.json().get("watermark", 0))
        logger.error("Watermark request returned %d", response.status_code)
        return -1
    except requests.exceptions.RequestException as e:
        logger.error("Cannot fetch watermark from agent: %s", e)
        return -1


def check_agent() -> bool:
    """
    Check that the Agent API is up.

    Returns:
        True if the agent's health endpoint responds with 200.
    """
    try:
        response = requests.get(f"{AGENT_API_URL}/health", timeout=5)
        return response.status_code == 200
    except requests.exceptions.RequestException:
        return False


def main() -> None:
    """
    Main loop: validate access, backfill if the store is fresh, then poll
    chat.db and stream new messages to the agent.
    """
    print("=" * 60)
    print("  Giftify Intelligence Watchdog")
    print("=" * 60)
    print()

    if not os.path.exists(MESSAGES_DB):
        logger.error("Messages database not found at %s", MESSAGES_DB)
        sys.exit(1)

    if not os.access(MESSAGES_DB, os.R_OK):
        logger.error("Cannot read Messages database - grant Full Disk Access to Terminal")
        sys.exit(1)

    if not check_agent():
        logger.error("Agent API is not running at %s. Start it first.", AGENT_API_URL)
        sys.exit(1)

    logger.info("Messages database: %s", MESSAGES_DB)
    logger.info("Agent API (%s): UP", AGENT_API_URL)

    watermark = get_watermark()
    if watermark < 0:
        logger.error("Could not read ingest watermark from agent")
        sys.exit(1)

    if watermark == 0:
        logger.info(
            "Fresh store - backfilling last %d messages per contact...",
            BACKFILL_PER_CONTACT,
        )
        backfill = get_backfill_messages()
        logger.info("Backfill: %d messages across history", len(backfill))
        if backfill:
            send_to_agent(backfill)
            watermark = max(msg["rowid"] for msg in backfill)
        logger.info("Backfill complete. Watermark at ROWID %d", watermark)
    else:
        logger.info("Resuming from watermark ROWID %d", watermark)

    logger.info("Polling every %d seconds for new messages...", POLL_INTERVAL_SECONDS)
    print()

    last_rowid = watermark
    while running:
        try:
            new_messages = get_new_messages(last_rowid)
            if new_messages:
                for msg in new_messages:
                    direction = "me ->" if msg["is_from_me"] else "<- them"
                    logger.info(
                        "[%s] %s: %s",
                        direction,
                        msg["contact_id"],
                        msg["text"][:80] + ("..." if len(msg["text"]) > 80 else ""),
                    )
                if send_to_agent(new_messages):
                    last_rowid = max(msg["rowid"] for msg in new_messages)
            time.sleep(POLL_INTERVAL_SECONDS)

        except sqlite3.OperationalError as e:
            if "database is locked" in str(e):
                logger.warning("chat.db is locked, retrying in %ds...", POLL_INTERVAL_SECONDS)
            else:
                logger.error("Database error: %s", e)
            time.sleep(POLL_INTERVAL_SECONDS)

        except Exception as e:
            logger.error("Unexpected error in poll loop: %s", e)
            time.sleep(POLL_INTERVAL_SECONDS)

    logger.info("Watchdog stopped.")


if __name__ == "__main__":
    main()
