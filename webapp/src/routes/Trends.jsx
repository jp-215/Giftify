import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { listTrends } from "@/lib/experiences-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Flame, TrendingUp, ExternalLink, Sparkles, Loader2, ArrowRight, Hash, Gift, SlidersHorizontal, Play } from "lucide-react";

function trendImage(t) {
  if (t.image_url) return t.image_url;
  if (t.example_url) return `https://s0.wp.com/mshots/v1/${encodeURIComponent(t.example_url)}?w=600&h=450`;
  return null;
}

function heatBadge(heat) {
  if (heat >= 0.8) return { label: "🔥 Blazing", cls: "bg-red-500 text-white" };
  if (heat >= 0.6) return { label: "Hot", cls: "bg-primary text-primary-foreground" };
  if (heat >= 0.4) return { label: "Rising", cls: "bg-amber-500 text-white" };
  return { label: "Simmering", cls: "bg-muted text-muted-foreground" };
}

const PLATFORMS = ["all", "tiktok", "instagram", "both"];
const HEAT_FILTERS = [
  { key: "all", label: "Any heat", min: 0 },
  { key: "hot", label: "Hot · 60%+", min: 0.6 },
  { key: "blazing", label: "🔥 Blazing · 80%+", min: 0.8 },
];

function Trends() {
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [platform, setPlatform] = useState("all");
  const [heatKey, setHeatKey] = useState("all");
  const [hashtag, setHashtag] = useState("all");
  const [sort, setSort] = useState("heat");

  const fetchTrends = useServerFn(listTrends);
  useEffect(() => {
    fetchTrends().then(setTrends).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const hashtags = useMemo(
    () => [...new Set(trends.map((t) => t.hashtag).filter(Boolean))],
    [trends],
  );

  const filtered = useMemo(() => {
    const minHeat = HEAT_FILTERS.find((h) => h.key === heatKey)?.min ?? 0;
    let list = trends.filter(
      (t) =>
        (platform === "all" || t.platform === platform) &&
        (hashtag === "all" || t.hashtag === hashtag) &&
        t.heat >= minHeat,
    );
    if (sort === "newest") list = [...list].sort((a, b) => b.scraped_at - a.scraped_at);
    else list = [...list].sort((a, b) => b.heat - a.heat);
    return list;
  }, [trends, platform, hashtag, heatKey, sort]);

  const FilterBlock = ({ title, children }) => (
    <div className="border-b border-border pb-4 mb-4">
      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">{title}</p>
      {children}
    </div>
  );

  const FilterLink = ({ active, onClick, children }) => (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full text-left text-sm py-1 transition-colors ${active ? "font-bold text-primary" : "text-foreground hover:text-primary"}`}
    >
      {children}
    </button>
  );

  return (
    <div className="bg-background">
      {/* Compact header strip, eBay-results style */}
      <section className="border-b border-border bg-muted/40">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Trending gift ideas</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Distilled by the trend agent from a pre-scraped corpus of TikTok & Instagram gift posts, refreshed hourly.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-4 md:px-8 py-6">
        {/* Results toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-foreground">{filtered.length}</span> results
            {platform !== "all" && <> · {platform}</>}
            {hashtag !== "all" && <> · #{hashtag}</>}
          </p>
          <div className="flex items-center gap-2 text-sm">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-card border border-border rounded-md px-3 py-1.5 text-card-foreground text-sm">
              <option value="heat">Sort: Trend heat</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>
        </div>

        <div className="flex items-start gap-6 pt-5">
          {/* Left filter rail */}
          <aside className="hidden lg:block w-52 shrink-0 sticky top-20">
            <FilterBlock title="Platform">
              {PLATFORMS.map((p) => (
                <FilterLink key={p} active={platform === p} onClick={() => setPlatform(p)}>
                  {p === "all" ? "All platforms" : p}
                </FilterLink>
              ))}
            </FilterBlock>
            <FilterBlock title="Trend heat">
              {HEAT_FILTERS.map((h) => (
                <FilterLink key={h.key} active={heatKey === h.key} onClick={() => setHeatKey(h.key)}>
                  {h.label}
                </FilterLink>
              ))}
            </FilterBlock>
            <FilterBlock title="Hashtag">
              <FilterLink active={hashtag === "all"} onClick={() => setHashtag("all")}>All hashtags</FilterLink>
              {hashtags.map((h) => (
                <FilterLink key={h} active={hashtag === h} onClick={() => setHashtag(h)}>#{h}</FilterLink>
              ))}
            </FilterBlock>
            <div className="rounded-xl bg-muted/60 border border-border p-4 text-xs text-muted-foreground">
              <p className="font-bold text-foreground mb-1 flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-primary" /> How heat works</p>
              Repetition across posts, play counts, and recency in the scraped corpus set each idea's score.
            </div>
          </aside>

          {/* Main column: mobile chips + listing grid */}
          <div className="flex-1 min-w-0">
            <div className="lg:hidden flex gap-2 overflow-x-auto pb-3 -mx-4 px-4">
              {PLATFORMS.map((p) => (
                <button key={p} onClick={() => setPlatform(p)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold border ${platform === p ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border"}`}>
                  {p === "all" ? "All" : p}
                </button>
              ))}
            </div>
            {loading && (
              <div className="py-20 text-center">
                <Loader2 className="h-10 w-10 mx-auto text-primary animate-spin" />
                <p className="mt-4 text-muted-foreground">Loading trends from Atlas...</p>
              </div>
            )}

            {!loading && trends.length === 0 && (
              <div className="py-20 text-center text-muted-foreground">
                <Flame className="h-10 w-10 mx-auto" />
                <p className="mt-4 font-bold text-foreground">No trends collected yet</p>
                <p className="mt-1 text-sm max-w-md mx-auto">
                  The trend agent runs each hourly cycle. Trigger it now with:
                  <code className="block mt-2 bg-muted rounded-lg px-3 py-2 text-xs text-foreground">curl -X POST localhost:5002/trends/refresh</code>
                </p>
              </div>
            )}

            {!loading && filtered.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((t, i) => {
                  const badge = heatBadge(t.heat);
                  return (
                    <motion.div key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, 0.5), duration: 0.45 }} className="group rounded-lg bg-card border border-border overflow-hidden hover:shadow-lg hover:border-primary/40 transition-all duration-300 flex flex-col">
                      <a href={t.example_url || "#"} target="_blank" rel="noopener noreferrer" className="block relative aspect-square overflow-hidden bg-muted">
                        {trendImage(t) ? (
                          <img src={trendImage(t)} alt={t.idea} loading="lazy" onError={(e) => { e.target.style.display = "none"; }} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10"><Gift className="h-10 w-10 text-primary/40" /></div>
                        )}
                        <span className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded ${badge.cls}`}>{badge.label}</span>
                        {t.example_url && (
                          <span className="absolute bottom-2 right-2 bg-background/90 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"><Play className="h-3.5 w-3.5 text-primary" /></span>
                        )}
                      </a>
                      <div className="p-3 flex flex-col flex-1">
                        <h3 className="text-sm font-semibold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">{t.idea}</h3>
                        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{t.description}</p>
                        {/* eBay-style "price" line: the trend's numbers */}
                        <p className="mt-2 text-base font-bold text-foreground">{Math.round(t.heat * 100)}% <span className="text-xs font-semibold text-muted-foreground">trend heat</span></p>
                        {t.stats && <p className="text-[11px] text-muted-foreground line-clamp-1">{t.stats}</p>}
                        <div className="mt-auto pt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-0.5 font-semibold truncate"><Hash className="h-3 w-3 shrink-0" />{t.hashtag} · {t.platform}</span>
                          {t.example_url && (
                            <a href={t.example_url} target="_blank" rel="noopener noreferrer" className="font-bold text-primary flex items-center gap-1 hover:underline shrink-0">See post <ExternalLink className="h-3 w-3" /></a>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {!loading && trends.length > 0 && filtered.length === 0 && (
              <div className="py-16 text-center text-muted-foreground text-sm">
                No trends match these filters.{" "}
                <button className="text-primary font-semibold" onClick={() => { setPlatform("all"); setHeatKey("all"); setHashtag("all"); }}>Reset filters</button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-muted/40 py-12">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Match a trend to someone you know</h2>
          <p className="mt-2 text-sm text-muted-foreground">The Gift Finder crosses these trends with each contact's profiled interests.</p>
          <Link to="/GiftFinder" className="inline-block mt-5">
            <Button className="rounded-full px-7 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20">
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Open Gift Finder <ArrowRight className="h-4 w-4" /></span>
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

export const Route = createFileRoute("/Trends")({ component: Trends, ssr: false });
