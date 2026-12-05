"""
Local document store with a MongoDB-shaped interface.

Backed by a single SQLite file so the service has zero external dependencies.
When the real MongoDB schema lands, this is the ONLY file that changes:
swap the SQLite implementation for pymongo while keeping the same
collection(...).insert_one / find / find_one / replace_one / update_one API.
"""
import json
import os
import sqlite3
from threading import Lock
from typing import Any, Dict, List, Optional

DB_PATH = os.getenv(
    "GIFTIFY_DB_PATH",
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "giftify.db"),
)

_lock = Lock()


def _connect() -> sqlite3.Connection:
    """
    Open a connection to the SQLite backing file, creating the schema if needed.

    Returns:
        An open sqlite3 connection.

    Raises:
        sqlite3.OperationalError: If the database file cannot be created or opened.
    """
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS documents (
            collection TEXT NOT NULL,
            _id TEXT NOT NULL,
            doc TEXT NOT NULL,
            PRIMARY KEY (collection, _id)
        )
        """
    )
    return conn


def _matches(doc: Dict[str, Any], filter: Optional[Dict[str, Any]]) -> bool:
    """
    Check whether a document matches an equality filter.

    Args:
        doc: The document to test.
        filter: Mapping of field name to required value. None/{} matches all.

    Returns:
        True if every filter field equals the document's value.
    """
    if not filter:
        return True
    return all(doc.get(key) == value for key, value in filter.items())


class Collection:
    """A named document collection, mirroring pymongo's Collection API subset."""

    def __init__(self, name: str):
        self.name = name

    def insert_one(self, doc: Dict[str, Any]) -> bool:
        """
        Insert a document. Fails silently (returns False) if _id already exists,
        which gives us idempotent ingest keyed on chat.db ROWID.

        Args:
            doc: Document with a required "_id" field.

        Returns:
            True if inserted, False if a document with the same _id exists.

        Raises:
            ValueError: If the document has no _id field.
        """
        if "_id" not in doc:
            raise ValueError(f"insert_one into '{self.name}' requires an _id field")
        with _lock:
            conn = _connect()
            try:
                conn.execute(
                    "INSERT INTO documents (collection, _id, doc) VALUES (?, ?, ?)",
                    (self.name, str(doc["_id"]), json.dumps(doc)),
                )
                conn.commit()
                return True
            except sqlite3.IntegrityError:
                return False
            finally:
                conn.close()

    def replace_one(self, _id: str, doc: Dict[str, Any]) -> bool:
        """
        Insert or fully replace the document with the given _id (upsert).

        Args:
            _id: Document id.
            doc: Full replacement document ("_id" is forced to match).

        Returns:
            True on success.
        """
        doc = {**doc, "_id": str(_id)}
        with _lock:
            conn = _connect()
            try:
                conn.execute(
                    "INSERT INTO documents (collection, _id, doc) VALUES (?, ?, ?) "
                    "ON CONFLICT(collection, _id) DO UPDATE SET doc = excluded.doc",
                    (self.name, str(_id), json.dumps(doc)),
                )
                conn.commit()
                return True
            finally:
                conn.close()

    def update_one(self, _id: str, fields: Dict[str, Any]) -> bool:
        """
        Merge fields into an existing document.

        Args:
            _id: Document id.
            fields: Fields to set on the document.

        Returns:
            True if the document existed and was updated, False otherwise.
        """
        with _lock:
            conn = _connect()
            try:
                row = conn.execute(
                    "SELECT doc FROM documents WHERE collection = ? AND _id = ?",
                    (self.name, str(_id)),
                ).fetchone()
                if row is None:
                    return False
                doc = json.loads(row[0])
                doc.update(fields)
                doc["_id"] = str(_id)
                conn.execute(
                    "UPDATE documents SET doc = ? WHERE collection = ? AND _id = ?",
                    (json.dumps(doc), self.name, str(_id)),
                )
                conn.commit()
                return True
            finally:
                conn.close()

    def find_one(self, filter: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """
        Return the first document matching an equality filter, or None.

        Args:
            filter: Equality filter; {"_id": ...} is served via the primary key.

        Returns:
            The matching document, or None if no document matches.
        """
        if filter and set(filter.keys()) == {"_id"}:
            with _lock:
                conn = _connect()
                try:
                    row = conn.execute(
                        "SELECT doc FROM documents WHERE collection = ? AND _id = ?",
                        (self.name, str(filter["_id"])),
                    ).fetchone()
                    return json.loads(row[0]) if row else None
                finally:
                    conn.close()
        results = self.find(filter)
        return results[0] if results else None

    def find(self, filter: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """
        Return all documents matching an equality filter.

        Args:
            filter: Mapping of field name to required value. None returns all.

        Returns:
            List of matching documents (empty list if none).
        """
        with _lock:
            conn = _connect()
            try:
                rows = conn.execute(
                    "SELECT doc FROM documents WHERE collection = ?",
                    (self.name,),
                ).fetchall()
            finally:
                conn.close()
        docs = [json.loads(row[0]) for row in rows]
        return [doc for doc in docs if _matches(doc, filter)]

    def count(self, filter: Optional[Dict[str, Any]] = None) -> int:
        """
        Count documents matching an equality filter.

        Args:
            filter: Mapping of field name to required value. None counts all.

        Returns:
            Number of matching documents.
        """
        if not filter:
            with _lock:
                conn = _connect()
                try:
                    row = conn.execute(
                        "SELECT COUNT(*) FROM documents WHERE collection = ?",
                        (self.name,),
                    ).fetchone()
                    return int(row[0])
                finally:
                    conn.close()
        return len(self.find(filter))

    def max_int_id(self) -> int:
        """
        Return the largest _id interpreted as an integer (0 if empty).

        Used for the ingest watermark, where _id is the chat.db ROWID.

        Returns:
            Max integer _id in this collection, or 0.
        """
        with _lock:
            conn = _connect()
            try:
                row = conn.execute(
                    "SELECT MAX(CAST(_id AS INTEGER)) FROM documents WHERE collection = ?",
                    (self.name,),
                ).fetchone()
                return int(row[0]) if row and row[0] is not None else 0
            finally:
                conn.close()


class Database:
    """Mongo-shaped database handle: db.collection(name) returns a Collection."""

    def collection(self, name: str) -> Collection:
        """
        Get a handle to a named collection.

        Args:
            name: Collection name (e.g. "messages", "contacts", "profiles").

        Returns:
            Collection instance bound to that name.
        """
        return Collection(name)


db = Database()
