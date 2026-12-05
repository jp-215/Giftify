import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchApifyDocs, fetchUserDocs, fetchIntelligence, fetchTrendDocs, getAgentApiUrl } from "@/lib/mongo.server";

// Reads the scraped Giftory catalog from MongoDB Atlas (giftify.apify-data)
// over the official Node `mongodb` driver via MONGODB_URI (see mongo.server.js).
// The built-in Experience entity is the fallback only if the driver call fails.

const num = (v) => (v === undefined || v === null || v === "" ? 0 : Number(v) || 0);
const str = (v) => (v === undefined || v === null ? "" : String(v));

const VIBE_KEYWORDS = [
  ["foodie", ["cook", "pasta", "chef", "bake", "recipe", "kitchen", "culinary", "foodie", "dining", "dinner", "restaurant", "tasting", "food", "sushi", "gourmet", "chocolate", "cheese", "coffee", "bakery", "wine", "cocktail"]],
  ["social", ["cocktail", "drink", "bar", "wine", "brunch", "beer", "whiskey", "party", "group", "social", "playful", "celebrate", "mixology", "tasting", "friends"]],
  ["cozy", ["movie", "film", "cinema", "popcorn", "cabin", "cozy", "getaway", "weekend", "retreat", "nature", "woods", "fireplace", "candle", "book", "blanket"]],
  ["thrilling", ["car", "drive", "race", "speed", "supercar", "track", "adrenaline", "adventure", "extreme", "climb", "skydive", "fly", "ride", "atv", "kart", "horseback", "hike"]],
  ["romantic", ["date", "romantic", "love", "anniversary", "couple", "intimate", "honeymoon", "valentine", "sweetheart"]],
  ["luxury", ["luxury", "luxe", "fancy", "spa", "pamper", "vip", "premium", "five star", "refined", "elegant", "massage", "wellness", "boutique"]],
  ["scenic", ["cruise", "sail", "boat", "ocean", "water", "scenic", "sunset", "harbor", "yacht", "lake", "river", "tour", "sightseeing"]],
];
function deriveVibe(parts) {
  const text = (parts || []).filter(Boolean).join(" ").toLowerCase();
  const hits = VIBE_KEYWORDS.filter(([, kw]) => kw.some((k) => text.includes(k))).map(([v]) => v);
  return hits.length ? hits.join(", ") : "unique";
}

function mapApifyDoc(d) {
  const title = str(d.title || d.name);
  const topic = str(d.topic);
  const summary = str(d.summary || d.description);
  return {
    id: str(d._id?.toString?.() || d.id),
    contact_id: str(d.contact_id),
    topic,
    title,
    summary,
    source: str(d.source),
    url: str(d.url || d.link),
    scraped_at: str(d.scraped_at),
    vibe: deriveVibe([topic, title, summary]),
    location: str(d.source),
    image_url: str(d.image_url || d.image),
    price: num(d.price),
    original_price: num(d.original_price),
    rating: num(d.rating),
    reviews_count: num(d.reviews_count),
  };
}

function dedupe(mapped) {
  const seen = new Set();
  const unique = [];
  for (const d of mapped) {
    const key = (d.url || d.title || "").toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(d);
  }
  return unique;
}

async function fetchGifts(contact_id) {
  const docs = await fetchApifyDocs(contact_id);
  return Array.isArray(docs) ? docs : [];
}

export const listExperiences = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  try {
    const docs = await fetchGifts();
    const unique = dedupe(docs.map(mapApifyDoc).filter((d) => d.title));
    if (unique.length > 0) return unique;
  } catch {
    // fall through to the built-in fallback
  }
  return await context.getBase44().entities.Experience.list();
});

// All profiled contacts from the Atlas `user` collection, for the GiftFinder
// contact picker. Falls back to [] (never sample data) so the UI can show an
// honest empty state.
export const listUsers = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const docs = await fetchUserDocs();
    return docs
      .map((u) => ({
        contact_id: str(u.contact_id || u._id),
        summary: str(u.summary),
        gift_ideas: Array.isArray(u.gift_ideas) ? u.gift_ideas.slice(0, 5).map(str) : [],
        updated_at: str(u.updated_at),
      }))
      .filter((u) => u.contact_id);
  } catch {
    return [];
  }
});

// Global trending gift ideas distilled by the trend agent from TikTok/IG
// hashtag scrapes. Hottest first.
export const listTrends = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const docs = await fetchTrendDocs();
    // Social CDN covers (signed TikTok/IG URLs) reject browser hotlinking, so
    // route them through the agent's /image proxy.
    const agentUrl = getAgentApiUrl();
    const proxied = (u) =>
      u && /tiktokcdn|cdninstagram|fbcdn/.test(u)
        ? `${agentUrl}/image?url=${encodeURIComponent(u)}`
        : u;
    return docs
      .map((t) => ({
        id: str(t._id),
        idea: str(t.idea),
        description: str(t.description),
        platform: str(t.platform),
        hashtag: str(t.hashtag),
        heat: num(t.heat),
        example_url: str(t.example_url),
        image_url: proxied(str(t.image_url)),
        stats: str(t.stats),
        scraped_at: num(t.scraped_at),
      }))
      .filter((t) => t.idea)
      .sort((a, b) => b.heat - a.heat);
  } catch {
    return [];
  }
});

// One contact's stored intelligence: Claude-built summary, interests with
// confidence + evidence, personality traits, and profile gift ideas.
export const getIntelligence = createServerFn({ method: "GET" })
  .validator(z.object({ contact_id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const intel = await fetchIntelligence(data.contact_id);
    const user = intel.user || {};
    return {
      summary: str(user.summary),
      relationship: str(user.relationship_context),
      gift_ideas: Array.isArray(user.gift_ideas) ? user.gift_ideas.map(str) : [],
      social_profiles: Array.isArray(user.social_profiles) ? user.social_profiles : [],
      interests: (intel.interests || []).map((i) => ({
        topic: str(i.topic),
        confidence: num(i.confidence),
        evidence: Array.isArray(i.evidence) ? i.evidence.slice(0, 3).map(str) : [],
        source: str(i.source),
      })),
      personality: (intel.personality || []).map((t) => ({
        trait: str(t.trait),
        confidence: num(t.confidence),
      })),
    };
  });

export const listGiftsByContact = createServerFn({ method: "GET" })
  .validator(z.object({ contact_id: z.string() }))
  .handler(async ({ data, context }) => {
    if (data.contact_id) {
      try {
        const docs = await fetchGifts(data.contact_id);
        const mapped = docs.map(mapApifyDoc).filter((d) => d.title);
        if (mapped.length > 0) return mapped;
      } catch {
        // fall through to fallback
      }
    }
    return await context.getBase44().entities.Experience.list();
  });