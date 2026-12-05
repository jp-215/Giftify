// Server-only MongoDB access for the giftify database.
//
// The official Node `mongodb` driver is loaded with a dynamic import inside
// withCollection: a static top-level import breaks the bundle on this
// Cloudflare Workers runtime (the driver pulls `punycode/` via a CJS require
// the bundler can't resolve), which would crash any route that imports this
// module. Dynamic import keeps module load safe; if the driver can't load or
// connect, callers' try/catch falls back to the built-in Experience entity.
//
// Secret: MONGODB_URI — full mongodb+srv:// connection string WITH credentials.
// Database name comes from MONGODB_DB (default "giftify"). Collections (all
// joined by contact_id, treated read-only by callers): user, interests,
// personality, apify-data.
import { secrets } from "base44:runtime";

export function getUri() {
  return secrets.get("MONGODB_URI") || secrets.get("MONGODB_DATA_API_URL") || "";
}

export function getDbName() {
  return secrets.get("MONGODB_DB") || "giftify";
}

// Coerce a string id to a BSON ObjectId when valid (falls back to the raw
// value). Driver is loaded dynamically so this stays off the client bundle.
export async function toObjectId(id) {
  const { ObjectId } = await import("mongodb");
  return ObjectId.isValid(id) ? new ObjectId(id) : id;
}

// The Giftify Agent API (agent/main.py in the Giftify repo) exposes the same
// Atlas collections over plain HTTP, which works in every runtime — including
// workerd, where the Mongo driver's mongodb+srv SRV lookup (dns.resolveSrv)
// is not implemented and the driver connect fails. Used as the read fallback.
export function getAgentApiUrl() {
  return (secrets.get("AGENT_API_URL") || "http://127.0.0.1:5002").replace(/\/$/, "");
}

async function fetchApifyDocsHttp(contact_id) {
  const base = getAgentApiUrl();
  const url = contact_id
    ? `${base}/content/${encodeURIComponent(contact_id)}`
    : `${base}/content`;
  const res = await fetch(url, {
    signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(8000) : undefined,
  });
  if (!res.ok) throw new Error(`Agent API returned ${res.status}`);
  const body = await res.json();
  return Array.isArray(body?.content) ? body.content : [];
}

// Read apify-data docs for one contact (or all when contact_id is falsy).
// Tries the Mongo driver first; when the driver can't run in this runtime or
// the connection fails, falls back to the Giftify Agent API over HTTP.
export async function fetchApifyDocs(contact_id) {
  try {
    const filter = contact_id ? { contact_id } : {};
    const docs = await withCollection("apify-data", (col) =>
      col.find(filter).limit(200).toArray(),
    );
    if (Array.isArray(docs) && docs.length > 0) return docs;
  } catch {
    // driver unavailable or connect failed — use the HTTP path
  }
  return fetchApifyDocsHttp(contact_id);
}

// Read all user docs (the profiled contacts). Driver first, Agent API fallback.
export async function fetchUserDocs() {
  try {
    const docs = await withCollection("user", (col) => col.find({}).limit(200).toArray());
    if (Array.isArray(docs) && docs.length > 0) return docs;
  } catch {
    // driver unavailable or connect failed — use the HTTP path
  }
  const res = await fetch(`${getAgentApiUrl()}/users`, {
    signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(8000) : undefined,
  });
  if (!res.ok) throw new Error(`Agent API returned ${res.status}`);
  const body = await res.json();
  return Array.isArray(body?.users) ? body.users : [];
}

// Read one contact's full intelligence (user doc + interests + personality).
// Driver first, Agent API /intelligence fallback.
export async function fetchIntelligence(contact_id) {
  try {
    const [user, interests, personality] = await Promise.all([
      withCollection("user", (col) => col.findOne({ _id: contact_id })),
      withCollection("interests", (col) => col.find({ contact_id }).toArray()),
      withCollection("personality", (col) => col.find({ contact_id }).toArray()),
    ]);
    if (user || (interests && interests.length > 0)) {
      return { user: user || {}, interests: interests || [], personality: personality || [] };
    }
  } catch {
    // driver unavailable — use the HTTP path
  }
  const res = await fetch(`${getAgentApiUrl()}/intelligence/${encodeURIComponent(contact_id)}`, {
    signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(8000) : undefined,
  });
  if (!res.ok) throw new Error(`Agent API returned ${res.status}`);
  return await res.json();
}

// Read the global trending gift ideas. Driver first, Agent API /trends fallback.
export async function fetchTrendDocs() {
  try {
    const docs = await withCollection("trends", (col) => col.find({}).limit(100).toArray());
    if (Array.isArray(docs) && docs.length > 0) return docs;
  } catch {
    // driver unavailable — use the HTTP path
  }
  const res = await fetch(`${getAgentApiUrl()}/trends`, {
    signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(8000) : undefined,
  });
  if (!res.ok) throw new Error(`Agent API returned ${res.status}`);
  const body = await res.json();
  return Array.isArray(body?.trends) ? body.trends : [];
}

// Run `fn` against a MongoDB collection. Loads the driver dynamically, opens a
// fresh client for the call, yields the collection handle, and always closes
// the client afterwards. Throws if the driver can't load or the connect fails.
export async function withCollection(name, fn) {
  const uri = getUri();
  const dbName = getDbName();
  if (!uri) throw new Error("MONGODB_URI not set");
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  try {
    await client.connect();
    const col = client.db(dbName).collection(name);
    return await fn(col);
  } finally {
    await client.close().catch(() => {});
  }
}