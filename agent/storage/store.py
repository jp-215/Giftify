"""
Document store with a MongoDB-shaped interface and two backends.

When MONGODB_URI is set (MongoDB Atlas), all collections live in Atlas via
pymongo. Otherwise everything falls back to a single local SQLite file so the
service still has zero external dependencies for local development.

Both backends expose the same API:
    db.collection(name).insert_one / replace_one / update_one /
    find_one / find / count / max_int_id

Collections used by Giftify:
    messages, contacts, profiles            — core ingest + profiling
    user, interests, personality, apify-data — intelligence collections (Atlas
    schema; one user has many interests, apify-data holds scraped gift items)
"""
import json
import logging
import os
import sqlite3
from threading import Lock
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

# Load agent/.env regardless of which module imports the store first
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

logger = logging.getLogger(__name__)

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB = os.getenv("MONGODB_DB", "giftify")

DB_PATH = os.getenv(
    "GIFTIFY_DB_PATH",
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "giftify.db"),
)

_lock = Lock()


# ── SQLite backend ─────────────────────────────────────────────────────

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


class SQLiteCollection:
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


class SQLiteDatabase:
    """SQLite-backed database handle: db.collection(name) returns a collection."""

    backend = "sqlite"

    def collection(self, name: str) -> SQLiteCollection:
        """
        Get a handle to a named collection.

        Args:
            name: Collection name (e.g. "messages", "interests", "content").

        Returns:
            SQLiteCollection instance bound to that name.
        """
        return SQLiteCollection(name)


# ── MongoDB Atlas backend ──────────────────────────────────────────────

class MongoCollection:
    """Thin adapter over a pymongo collection exposing the Giftify store API."""

    def __init__(self, col: Any):
        self._col = col
        self.name = col.name

    def insert_one(self, doc: Dict[str, Any]) -> bool:
        """
        Insert a document; returns False on duplicate _id (idempotent ingest).

        Args:
            doc: Document with a required "_id" field.

        Returns:
            True if inserted, False if a document with the same _id exists.

        Raises:
            ValueError: If the document has no _id field.
        """
        from pymongo.errors import DuplicateKeyError
        if "_id" not in doc:
            raise ValueError(f"insert_one into '{self.name}' requires an _id field")
        try:
            self._col.insert_one({**doc, "_id": str(doc["_id"])})
            return True
        except DuplicateKeyError:
            return False

    def replace_one(self, _id: str, doc: Dict[str, Any]) -> bool:
        """
        Insert or fully replace the document with the given _id (upsert).

        Args:
            _id: Document id.
            doc: Full replacement document ("_id" is forced to match).

        Returns:
            True on success.
        """
        self._col.replace_one(
            {"_id": str(_id)}, {**doc, "_id": str(_id)}, upsert=True
        )
        return True

    def update_one(self, _id: str, fields: Dict[str, Any]) -> bool:
        """
        Merge fields into an existing document.

        Args:
            _id: Document id.
            fields: Fields to set on the document.

        Returns:
            True if the document existed and was updated, False otherwise.
        """
        result = self._col.update_one({"_id": str(_id)}, {"$set": fields})
        return result.matched_count > 0

    def find_one(self, filter: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """
        Return the first document matching an equality filter, or None.

        Args:
            filter: Equality filter ({"_id": ...} uses the primary index).

        Returns:
            The matching document, or None if no document matches.
        """
        query = dict(filter) if filter else {}
        if "_id" in query:
            query["_id"] = str(query["_id"])
        return self._col.find_one(query)

    def find(self, filter: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """
        Return all documents matching an equality filter.

        Args:
            filter: Mapping of field name to required value. None returns all.

        Returns:
            List of matching documents (empty list if none).
        """
        return list(self._col.find(dict(filter) if filter else {}))

    def count(self, filter: Optional[Dict[str, Any]] = None) -> int:
        """
        Count documents matching an equality filter.

        Args:
            filter: Mapping of field name to required value. None counts all.

        Returns:
            Number of matching documents.
        """
        return self._col.count_documents(dict(filter) if filter else {})

    def max_int_id(self) -> int:
        """
        Return the largest _id interpreted as an integer (0 if empty).

        Used for the ingest watermark, where _id is the chat.db ROWID.

        Returns:
            Max integer _id in this collection, or 0.
        """
        pipeline = [
            {"$group": {
                "_id": None,
                "max_id": {"$max": {
                    "$convert": {"input": "$_id", "to": "long", "onError": 0}
                }},
            }}
        ]
        rows = list(self._col.aggregate(pipeline))
        return int(rows[0]["max_id"]) if rows and rows[0]["max_id"] is not None else 0


class MongoDatabase:
    """MongoDB Atlas database handle: db.collection(name) returns a collection."""

    backend = "mongodb"

    def __init__(self, uri: str, db_name: str):
        from pymongo import MongoClient
        self._client = MongoClient(uri, serverSelectionTimeoutMS=10000)
        self._db = self._client[db_name]

    def collection(self, name: str) -> MongoCollection:
        """
        Get a handle to a named collection.

        Args:
            name: Collection name (e.g. "messages", "interests", "content").

        Returns:
            MongoCollection instance bound to that name.
        """
        return MongoCollection(self._db[name])


def _build_db() -> Any:
    """
    Select the storage backend from the environment.

    Returns:
        MongoDatabase if MONGODB_URI is set and pymongo connects,
        otherwise SQLiteDatabase.
    """
    if MONGODB_URI:
        try:
            mongo = MongoDatabase(MONGODB_URI, MONGODB_DB)
            # Force a round-trip now so a bad URI fails at startup, not mid-ingest
            mongo._client.admin.command("ping")
            logger.info("Storage backend: MongoDB Atlas (db=%s)", MONGODB_DB)
            return mongo
        except Exception as e:
            logger.error(
                "MONGODB_URI is set but connection failed (%s). "
                "Falling back to local SQLite store.", e,
            )
    logger.info("Storage backend: local SQLite (%s)", DB_PATH)
    return SQLiteDatabase()


db = _build_db()
