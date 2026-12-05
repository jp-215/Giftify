import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { listExperiences } from "@/lib/experiences-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Star, Users, Heart, ArrowRight, SlidersHorizontal, Gift } from "lucide-react";
import { itemImage } from "@/lib/images";

const AnimatedElement = ({ children, className, delay = 0 }) => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) { setIsVisible(true); return; }
    const fallback = setTimeout(() => setIsVisible(true), 800 + delay);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { clearTimeout(fallback); setTimeout(() => setIsVisible(true), delay); observer.unobserve(el); }
    }, { threshold: 0.05, rootMargin: "0px 0px 200px 0px" });
    observer.observe(el);
    return () => { observer.disconnect(); clearTimeout(fallback); };
  }, [delay]);
  return (
    <div ref={ref} className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className || ""}`}>
      {children}
    </div>
  );
};

const fallback = [
  { id: 1, title: "Romantic Cooking Class Date Night for Two", location: "Nationwide", rating: 4.8, reviews_count: 1765, group_size: "2 People", price: 104.3, original_price: 149, badge: "Save 30%", vibe: "Romantic, foodie, hands-on", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/786d802e83bd77bf2cf596daed7d5b5e_media_giftory_com_romantic-cooking-class-date-night-c8f5c0bb-23e1-4ae1-a924-d7232a2155e6jpegjpeg_ee69ed36.webp" },
  { id: 2, title: "Movie Date Night for two with drinks and popcorn", location: "Nationwide", rating: 4.9, reviews_count: 1593, group_size: "2 People", price: 42, original_price: 60, badge: "Save 30%", vibe: "Cozy, casual, cinephile", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/c833fc81c16696c03fc674f8a16e68dc_media_giftory_com_new-amc-and-regal-date-ad7e0b19-2217-4b34-bd2f-6162a8d3c142jpegjpeg_75a44d06.webp" },
  { id: 3, title: "NYC 5-Course Dinner Cruise with Live Music", location: "New York City, NY", rating: 4.6, reviews_count: 14, group_size: "1 - 6 People", price: 170, original_price: 198, badge: "Customer Favorite", vibe: "Elegant, scenic, celebratory", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/6d44276ca56ac69c25701d657f60712c_media_giftory_com_friends_group_outside_deck-e0800fba-db8d-468a-af65-dc284d30d0bfjpegjpeg_a5a07e17.webp" },
  { id: 4, title: "Supercar Racing Experience at MetLife Stadium", location: "East Rutherford, NJ", rating: 4.8, reviews_count: 16, group_size: "1 - 4 People", price: 145, original_price: 182, badge: "Customer Favorite", vibe: "Thrilling, adrenaline, speed", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/cbf7be2609042abb686789d0387c88d0_media_giftory_com_man-standing-with-orange-super-car-965a7574-6f44-414d-8ea8-759d1d0bef44jpegjpeg_2294c435.webp" },
];

const vibes = ["All", "Romantic", "Foodie", "Thrilling", "Cozy", "Social"];

function Experiences() {
  const { q } = Route.useSearch();
  const [exps, setExps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(q || "");
  useEffect(() => { setQuery(q || ""); }, [q]);
  const [vibe, setVibe] = useState("All");
  const [sort, setSort] = useState("popular");

  const fetchExperiences = useServerFn(listExperiences);
  useEffect(() => {
    fetchExperiences().then(setExps).catch(() => {}).finally(() => setLoading(false));
  }, []);

  let items = exps.length > 0 ? exps : fallback;
  items = items.filter((e) => {
    const q = query.trim().toLowerCase();
    const matchQ = !q || e.title.toLowerCase().includes(q) || (e.location || "").toLowerCase().includes(q);
    const matchV = vibe === "All" || (e.vibe || "").toLowerCase().includes(vibe.toLowerCase());
    return matchQ && matchV;
  });
  items = [...items].sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : (b.reviews_count || 0) - (a.reviews_count || 0));

  return (
    <div>
      <section className="relative bg-muted overflow-hidden min-h-[40vh] flex items-center">
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] bg-primary/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-[360px] h-[360px] bg-accent/15 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute top-10 right-[12%] h-16 w-16 rounded-2xl bg-primary/20 pointer-events-none" style={{ animation: "floatA 8s ease-in-out infinite" }} />
        <div className="absolute bottom-10 left-[10%] h-10 w-10 rounded-full bg-accent/30 pointer-events-none" style={{ animation: "floatB 6s ease-in-out 2s infinite" }} />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: "easeOut" }} className="relative max-w-7xl mx-auto px-4 md:px-8 py-16 w-full">
          <p className="text-sm font-bold tracking-widest text-primary uppercase">{exps.length || fallback.length} experiences</p>
          <h1 className="mt-2 text-4xl sm:text-6xl font-bold tracking-tighter text-foreground">
            Bestselling <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-gradient-x">experience gifts</span>
          </h1>
          <div className="mt-8 max-w-xl relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search an experience, location or occasion..." className="h-14 pl-12 rounded-full bg-card shadow-lg" />
          </div>
        </motion.div>
      </section>

      <section className="bg-background py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <AnimatedElement className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex flex-wrap gap-2">
              {vibes.map((v) => (
                <button key={v} onClick={() => setVibe(v)} className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${vibe === v ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-foreground"}`}>{v}</button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-card border border-border rounded-full px-4 py-2 text-card-foreground">
                <option value="popular">Most popular</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </div>
          </AnimatedElement>

          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 transition-opacity ${loading ? "opacity-0" : "opacity-100"}`}>
            {items.map((item, i) => (
              <AnimatedElement key={item.id || i} delay={i * 60} className="h-full">
                <div className="group h-full rounded-2xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1.5 transition-all duration-500 flex flex-col">
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    {itemImage(item) ? (
                      <img src={itemImage(item)} alt={item.title} loading="lazy" onError={(e) => { e.target.style.display = "none"; }} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10"><Gift className="h-10 w-10 text-primary/40" /></div>
                    )}
                    {item.badge && item.badge.startsWith("Customer") && (
                      <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"><Heart className="h-3 w-3" />{item.badge}</span>
                    )}
                    {item.topic && <span className="absolute top-3 right-3 bg-background/90 text-foreground text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border border-border">{item.topic}</span>}
                    {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-3 bg-background/90 text-primary text-xs font-bold px-2.5 py-1 rounded-full border border-border flex items-center gap-1 hover:bg-background">View <ArrowRight className="h-3 w-3" /></a>}
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="font-bold text-foreground leading-snug line-clamp-2">{item.title}</h3>
                    {item.summary && <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{item.summary}</p>}
                    <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
                      {item.location && <span className="flex items-center gap-1 truncate"><MapPin className="h-3.5 w-3.5 shrink-0" />{item.location}</span>}
                      {item.rating > 0 && <span className="flex items-center gap-1 shrink-0"><Star className="h-3.5 w-3.5 fill-primary text-primary" />{item.rating} ({item.reviews_count})</span>}
                    </div>
                    {item.group_size ? <div className="mt-2 text-sm text-muted-foreground flex items-center gap-1"><Users className="h-3.5 w-3.5" />{item.group_size}</div> : null}
                    {item.vibe ? <p className="mt-2 text-xs text-accent font-semibold capitalize">{item.vibe}</p> : null}
                    <div className="mt-auto pt-4 flex items-end justify-between">
                      {item.price > 0 ? (
                        <div>
                          <span className="text-lg font-bold text-foreground">${item.price}</span>
                          {item.original_price > 0 && <span className="ml-2 text-sm text-muted-foreground line-through">${item.original_price}</span>}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">from {item.source || "independent shop"}</span>
                      )}
                      {item.badge && !item.badge.startsWith("Customer") && (
                        <span className="text-xs font-bold bg-primary text-primary-foreground px-2.5 py-1 rounded-full">{item.badge}</span>
                      )}
                    </div>
                  </div>
                </div>
              </AnimatedElement>
            ))}
          </div>
          {items.length === 0 && (
            <div className="text-center py-20 text-muted-foreground">
              No experiences match your search.{" "}
              <button className="text-primary font-semibold" onClick={() => { setQuery(""); setVibe("All"); }}>Reset filters</button>
            </div>
          )}
        </div>
      </section>

      <section className="relative bg-muted py-16 overflow-hidden">
        <div className="absolute inset-x-0 -bottom-20 mx-auto w-[500px] h-[250px] bg-primary/15 rounded-full blur-[110px] pointer-events-none" />
        <AnimatedElement className="relative max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">Not sure what they'd love?</h2>
          <p className="mt-3 text-muted-foreground">Let our gift engine read the conversation and pick for you.</p>
          <a href="/GiftFinder">
            <Button size="lg" className="relative overflow-hidden mt-6 rounded-full px-8 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/30">
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_3s_ease-in-out_infinite] bg-[length:200%_100%]" />
              <span className="relative flex items-center gap-2">Try the Gift Finder <ArrowRight className="h-4 w-4" /></span>
            </Button>
          </a>
        </AnimatedElement>
      </section>
    </div>
  );
}

export const Route = createFileRoute("/Experiences")({
  component: Experiences,
  ssr: false,
  validateSearch: (search) => ({ q: typeof search.q === "string" ? search.q : undefined }),
});