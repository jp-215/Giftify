"""
Giftify iMessage Bridge Server (port 5001).

Runs on macOS to send iMessages via AppleScript and read recent messages
from chat.db. Nothing in the intelligence pipeline auto-replies; this bridge
exists for future outbound features (e.g. sending a gift suggestion).
"""
import os
import sqlite3
import subprocess
from contextlib import asynccontextmanager
from datetime import datetime
from threading import Lock
from typing import Any, Dict, List, Optional, Union

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

DB_PATH = os.path.join(os.path.dirname(__file__), "imessage_log.db")
MESSAGES_DB = os.path.expanduser("~/Library/Messages/chat.db")
APPLE_EPOCH_OFFSET = 978307200

db_lock = Lock()


def init_db() -> None:
    """Initialize the sent-message log database."""
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                recipient TEXT NOT NULL,
                message TEXT NOT NULL,
                sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status TEXT DEFAULT 'sent',
                error TEXT
            )
            """
        )
        conn.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the log database on startup."""
    init_db()
    yield


app = FastAPI(title="Giftify iMessage Bridge", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _escape_applescript_string(text: str) -> str:
    """
    Escape a string for safe embedding in an AppleScript double-quoted string.

    Backslashes must be escaped first, then double quotes, then newlines are
    converted to AppleScript's return character concatenation syntax.

    Args:
        text: Raw string to escape.

    Returns:
        Escaped string safe to embed between AppleScript double quotes.
    """
    text = text.replace('\\', '\\\\')
    text = text.replace('"', '\\"')
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    text = text.replace('\n', '" & return & "')
    return text


def send_imessage(phone_number: str, message: str) -> Dict[str, Any]:
    """
    Send an iMessage using AppleScript.

    Args:
        phone_number: Recipient's phone number or email.
        message: Message content to send.

    Returns:
        Dict with success status and any error information.
    """
    escaped_message = _escape_applescript_string(message)
    escaped_phone = phone_number.replace('"', '\\"')

    applescript = f'''tell application "Messages"
    set targetService to 1st account whose service type = iMessage
    set targetBuddy to participant "{escaped_phone}" of targetService
    send "{escaped_message}" to targetBuddy
end tell'''

    try:
        result = subprocess.run(
            ['osascript', '-e', applescript],
            capture_output=True,
            text=True,
            timeout=10,
        )

        if result.returncode == 0:
            with db_lock:
                with sqlite3.connect(DB_PATH) as conn:
                    conn.execute(
                        'INSERT INTO messages (recipient, message, status) VALUES (?, ?, ?)',
                        (phone_number, message, 'sent'),
                    )
                    conn.commit()
            return {
                'success': True,
                'recipient': phone_number,
                'message': message,
                'sent_at': datetime.now().isoformat(),
            }

        error_msg = result.stderr or 'Unknown error'
        with db_lock:
            with sqlite3.connect(DB_PATH) as conn:
                conn.execute(
                    'INSERT INTO messages (recipient, message, status, error) VALUES (?, ?, ?, ?)',
                    (phone_number, message, 'failed', error_msg),
                )
                conn.commit()
        return {'success': False, 'error': error_msg}

    except subprocess.TimeoutExpired:
        return {'success': False, 'error': 'AppleScript execution timed out'}
    except Exception as e:
        return {'success': False, 'error': str(e)}


def get_recent_messages(limit: int = 50) -> Union[List[Dict[str, Any]], Dict[str, str]]:
    """
    Read recent iMessages from the Messages database.

    Args:
        limit: Number of recent messages to retrieve.

    Returns:
        List of message dictionaries, or an error dict if chat.db is unreadable.
    """
    if not os.path.exists(MESSAGES_DB):
        return {'error': 'Messages database not found'}

    try:
        conn = sqlite3.connect(MESSAGES_DB)
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT
                message.ROWID,
                message.text,
                message.date,
                message.is_from_me,
                handle.id as sender
            FROM message
            LEFT JOIN handle ON message.handle_id = handle.ROWID
            ORDER BY message.date DESC
            LIMIT ?
            """,
            (limit,),
        )
        rows = cursor.fetchall()
        conn.close()

        messages = []
        for row in rows:
            mac_time = row[2] / 1000000000  # nanoseconds to seconds
            messages.append({
                'id': row[0],
                'text': row[1],
                'timestamp': mac_time + APPLE_EPOCH_OFFSET,
                'is_from_me': bool(row[3]),
                'sender': row[4],
            })
        return messages

    except Exception as e:
        return {'error': str(e)}


# ── Pydantic models ────────────────────────────────────────────────────

class SendMessageRequest(BaseModel):
    recipient: str
    message: str


class MessageResponse(BaseModel):
    success: bool
    recipient: Optional[str] = None
    message: Optional[str] = None
    sent_at: Optional[str] = None
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: str


# ── Endpoints ──────────────────────────────────────────────────────────

@app.get('/health', response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        status='healthy',
        service='giftify-imessage-bridge',
        timestamp=datetime.now().isoformat(),
    )


@app.post('/send', response_model=MessageResponse)
async def send_message(request: SendMessageRequest) -> MessageResponse:
    """
    Send an iMessage.

    Request body: {"recipient": "+1234567890", "message": "Hello!"}
    """
    result = send_imessage(request.recipient, request.message)
    if not result['success']:
        raise HTTPException(status_code=500, detail=result.get('error', 'Failed to send message'))
    return MessageResponse(**result)


@app.get('/messages')
async def get_messages(limit: int = 50) -> Dict[str, Any]:
    """Get recent iMessages from chat.db (requires Full Disk Access)."""
    messages = get_recent_messages(limit)
    return {
        'messages': messages,
        'count': len(messages) if isinstance(messages, list) else 0,
    }


@app.get('/logs')
async def get_logs(limit: int = 100) -> Dict[str, Any]:
    """Get send logs from the bridge's own database."""
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            'SELECT * FROM messages ORDER BY sent_at DESC LIMIT ?',
            (limit,),
        )
        columns = [description[0] for description in cursor.description]
        rows = cursor.fetchall()
        logs = [dict(zip(columns, row)) for row in rows]
    return {'logs': logs, 'count': len(logs)}


if __name__ == '__main__':
    import uvicorn

    print("Giftify iMessage Bridge starting on port 5001...")
    print("Make sure Full Disk Access is granted to Terminal for /messages.")
    uvicorn.run(app, host='0.0.0.0', port=5001)
