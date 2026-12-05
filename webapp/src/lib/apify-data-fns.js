import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { withCollection, toObjectId, fetchApifyDocs } from "@/lib/mongo.server";

// Server functions that POPULATE the giftify.apify-data collection (the
// scraped Giftory gift catalog). These are the only writes from this app to
// that ingestion collection; all reads elsewhere treat it as read-only.
// Gated behind requireUser so only a signed-in user can write. Reached with
// the official Node `mongodb` driver over MONGODB_URI.

const str = (v) => (v === undefined || v === null ? "" : String(v));

const GiftInput = z.object({
  contact_id: z.string().min(1).max(120),
  topic: z.string().max(200).optional().default(""),
  title: z.string().min(1).max(300),
  url: z.string().max(2000).optional().default(""),
  summary: z.string().max(2000).optional().default(""),
  source: z.string().max(200).optional().default(""),
  image_url: z.string().max(2000).optional().default(""),
});

export const addApifyData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(GiftInput)
  .handler(async ({ data }) => {
    const doc = { ...data, scraped_at: new Date().toISOString() };
    try {
      const res = await withCollection("apify-data", (col) => col.insertOne(doc));
      return { ok: true, insertedId: res.insertedId?.toString?.() ?? String(res.insertedId ?? ""), error: null };
    } catch (e) {
      return { ok: false, insertedId: null, error: String(e?.message || e).slice(0, 200) };
    }
  });

export const addApifyDataBulk = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ items: z.array(GiftInput).min(1).max(200) }))
  .handler(async ({ data }) => {
    const now = new Date().toISOString();
    const docs = data.items.map((d) => ({ ...d, scraped_at: now }));
    try {
      const res = await withCollection("apify-data", (col) => col.insertMany(docs));
      return { ok: true, insertedCount: res.insertedCount ?? docs.length, error: null };
    } catch (e) {
      return { ok: false, insertedCount: 0, error: String(e?.message || e).slice(0, 200) };
    }
  });

function mapDoc(d) {
  return {
    id: str(d._id?.toString?.() || d._id),
    contact_id: str(d.contact_id),
    topic: str(d.topic),
    title: str(d.title),
    url: str(d.url),
    summary: str(d.summary),
    source: str(d.source),
    image_url: str(d.image_url),
    scraped_at: str(d.scraped_at),
  };
}

export const listApifyData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async () => {
    try {
      const docs = await fetchApifyDocs(null);
      return docs.slice(0, 100).map(mapDoc);
    } catch {
      return [];
    }
  });

export const deleteApifyData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    try {
      const _id = await toObjectId(data.id);
      const res = await withCollection("apify-data", (col) => col.deleteOne({ _id }));
      return { ok: true, deletedCount: res.deletedCount ?? 0, error: null };
    } catch (e) {
      return { ok: false, deletedCount: 0, error: String(e?.message || e).slice(0, 200) };
    }
  });