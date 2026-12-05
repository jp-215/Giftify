"""
Hourly content scheduler.

A daemon thread that triggers the agentic content scout on an interval
(CONTENT_REFRESH_INTERVAL, default 1 hour). Contacts are processed strictly
sequentially, ordered by strongest interest signal, capped per cycle so a
large contact list can't blow through API budgets.
"""
import logging
import threading
import time
from typing import Optional

from config import Config
from core.content_agent import scout_content_for_contact
from storage.store import db

logger = logging.getLogger(__name__)

_thread: Optional[threading.Thread] = None
_stop = threading.Event()


def _contacts_to_scout() -> list:
    """
    Pick which contacts get content this cycle.

    Returns:
        Contact ids that have stored interests, strongest interests first,
        capped at CONTENT_MAX_CONTACTS_PER_CYCLE.
    """
    interests = db.collection("interests").find()
    best_confidence: dict = {}
    for item in interests:
        cid = item.get("contact_id")
        conf = item.get("confidence", 0)
        if cid and conf > best_confidence.get(cid, -1):
            best_confidence[cid] = conf
    ranked = sorted(best_confidence, key=best_confidence.get, reverse=True)
    return ranked[:Config.CONTENT_MAX_CONTACTS_PER_CYCLE]


def _run_cycle() -> None:
    """Run one full content cycle: global trends first, then one contact at a time."""
    try:
        from core.trend_agent import analyze_trends
        analyze_trends()
    except Exception:
        logger.exception("Trend analysis failed")
    contacts = _contacts_to_scout()
    if not contacts:
        logger.info("Content cycle: no contacts with interests yet")
        return
    logger.info("Content cycle: scouting %d contacts sequentially", len(contacts))
    for contact_id in contacts:
        if _stop.is_set():
            return
        try:
            scout_content_for_contact(contact_id)
        except Exception:
            logger.exception("Content scout crashed for %s", contact_id)


def _loop() -> None:
    """Scheduler loop: one cycle, then sleep CONTENT_REFRESH_INTERVAL."""
    logger.info("Content scheduler started (every %ds)",
                Config.CONTENT_REFRESH_INTERVAL)
    while not _stop.is_set():
        try:
            _run_cycle()
        except Exception:
            logger.exception("Content cycle failed")
        _stop.wait(Config.CONTENT_REFRESH_INTERVAL)


def start() -> bool:
    """
    Start the scheduler thread if Apify is configured.

    Returns:
        True if the scheduler was started, False if skipped.
    """
    global _thread
    if not Config.APIFY_API_TOKEN:
        logger.info("Content scheduler disabled (APIFY_API_TOKEN not set)")
        return False
    if _thread and _thread.is_alive():
        return True
    _stop.clear()
    _thread = threading.Thread(target=_loop, name="content-scheduler", daemon=True)
    _thread.start()
    return True


def stop() -> None:
    """Signal the scheduler thread to exit."""
    _stop.set()
