import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { addApifyData, addApifyDataBulk, listApifyData, deleteApifyData } from "@/lib/apify-data-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Plus, Upload, Trash2, ExternalLink, ArrowLeft } from "lucide-react";

const empty = { contact_id: "seed:alex", topic: "", title: "", url: "", summary: "", source: "", image_url: "" };

function AdminData() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(empty);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulk, setBulk] = useState("");

  const fetchList = useServerFn(listApifyData);
  const addOne = useServerFn(addApifyData);
  const addMany = useServerFn(addApifyDataBulk);
  const removeOne = useServerFn(deleteApifyData);

  const load = async () => {
    setLoading(true);
    try { setItems(await fetchList()); } catch { setItems([]); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submitOne = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.contact_id.trim()) { toast.error("Title and contact_id are required"); return; }
    setBusy(true);
    try {
      const r = await addOne({ data: form });
      if (r.ok) { toast.success("Added to apify-data"); setForm((f) => ({ ...empty, contact_id: f.contact_id })); await load(); }
      else toast.error(r.error || "Failed to add");
    } catch { toast.error("Failed to add"); }
    setBusy(false);
  };

  const submitBulk = async () => {
    let parsed;
    try { parsed = JSON.parse(bulk); } catch { toast.error("Invalid JSON"); return; }
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    setBusy(true);
    try {
      const r = await addMany({ data: { items: arr } });
      if (r.ok) { toast.success(`Imported ${r.insertedCount} item(s)`); setBulk(""); setBulkOpen(false); await load(); }
      else toast.error(r.error || "Import failed");
    } catch { toast.error("Import failed"); }
    setBusy(false);
  };

  const remove = async (id) => {
    setBusy(true);
    try {
      const r = await removeOne({ data: { id } });
      if (r.ok) { toast.success("Deleted"); await load(); } else toast.error(r.error || "Delete failed");
    } catch { toast.error("Delete failed"); }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-10">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2"><ArrowLeft className="h-4 w-4" /> Back to site</Link>
        <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Populate apify-data</h1>
            <p className="text-muted-foreground text-sm mt-1">Add scraped Giftory gift items to the catalog that powers recommendations.</p>
          </div>
          <Button variant="outline" onClick={() => setBulkOpen((v) => !v)} className="gap-2"><Upload className="h-4 w-4" /> Bulk JSON</Button>
        </div>

        {bulkOpen && (
          <div className="mb-8 rounded-2xl border border-border bg-card p-5">
            <Label className="mb-2 block">Paste a JSON array of items</Label>
            <Textarea value={bulk} onChange={(e) => setBulk(e.target.value)} rows={8} placeholder='[{ "contact_id": "seed:alex", "title": "...", "topic": "cooking", "url": "...", "summary": "...", "source": "..." }]' className="font-mono text-xs" />
            <Button onClick={submitBulk} disabled={busy || !bulk.trim()} className="mt-3 gap-2"><Upload className="h-4 w-4" /> Import</Button>
          </div>
        )}

        <form onSubmit={submitOne} className="rounded-2xl border border-border bg-card p-5 mb-8 grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Contact ID *</Label>
            <Input value={form.contact_id} onChange={set("contact_id")} placeholder="seed:alex" />
          </div>
          <div className="space-y-1.5">
            <Label>Topic</Label>
            <Input value={form.topic} onChange={set("topic")} placeholder="cooking classes" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Title *</Label>
            <Input value={form.title} onChange={set("title")} placeholder="Handmade pasta making kit" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>URL</Label>
            <Input value={form.url} onChange={set("url")} placeholder="https://..." />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Summary</Label>
            <Textarea value={form.summary} onChange={set("summary")} rows={3} placeholder="Short description from the scrape" />
          </div>
          <div className="space-y-1.5">
            <Label>Source</Label>
            <Input value={form.source} onChange={set("source")} placeholder="independent shop name" />
          </div>
          <div className="space-y-1.5">
            <Label>Image URL</Label>
            <Input value={form.image_url} onChange={set("image_url")} placeholder="https://..." />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy} className="gap-2"><Plus className="h-4 w-4" /> Add item</Button>
          </div>
        </form>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">Current catalog ({items.length})</h2>
          <Button variant="ghost" onClick={load} disabled={loading} className="gap-2 text-sm"><Loader2 className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh</Button>
        </div>

        {loading ? (
          <div className="text-center py-16 text-muted-foreground"><Loader2 className="h-8 w-8 mx-auto animate-spin" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">No items yet. Add one above to populate the catalog.</div>
        ) : (
          <div className="space-y-2">
            {items.map((it) => (
              <div key={it.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground truncate">{it.title}</h3>
                    {it.topic && <Badge variant="secondary" className="capitalize">{it.topic}</Badge>}
                  </div>
                  {it.summary && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{it.summary}</p>}
                  <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-3">
                    <span>contact: <code className="text-foreground">{it.contact_id}</code></span>
                    {it.source && <span>source: {it.source}</span>}
                    {it.url && <a href={it.url} target="_blank" rel="noopener noreferrer" className="text-primary font-medium flex items-center gap-1 hover:underline">view <ExternalLink className="h-3 w-3" /></a>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" disabled={busy} onClick={() => remove(it.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_authed/admin/data")({ ssr: false, component: AdminData });