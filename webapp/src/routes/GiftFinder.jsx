import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { listGiftsByContact } from "@/lib/experiences-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Brain, Sparkles, MessageCircle, Gift, Lock, Star, MapPin, Loader2, RotateCcw, ShieldCheck, Wand2, Tag, User, ExternalLink } from "lucide-react";
import { recommend } from "@/lib/contentEngine";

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

const sample = `Maya: omg that pasta place last week was unreal, I want to learn how to actually make it
Maya: we should do a date night somewhere with wine soon
Maya: my hands are freezing, I just want a cozy cabin weekend honestly
Maya: also I never get to try new cocktails, work has been so busy`;

const fallback = [
  { id: 1, title: "Romantic Cooking Class Date Night for Two", location: "Nationwide", rating: 4.8, reviews_count: 1765, price: 104.3, vibe: "Romantic, foodie, hands-on", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/786d802e83bd77bf2cf596daed7d5b5e_media_giftory_com_romantic-cooking-class-date-night-c8f5c0bb-23e1-4ae1-a924-d7232a2155e6jpegjpeg_ee69ed36.webp" },
  { id: 2, title: "Escape to a Tiny Postcard Cabin for Two", location: "US Wide", rating: 5, reviews_count: 3, price: 216.75, vibe: "Cozy, outdoorsy, getaway", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/549260bf120624aa619b28b455b3aa0a_media_giftory_com_hotel-images-postcard-cabin-21386e06-7d55-47b6-842d-58d9a8ff576fpngpng_4a9ef616.webp" },
  { id: 3, title: "NYC Cocktail Making Class with Master Mixologist", location: "Midtown East, NYC", rating: 4.9, reviews_count: 29, price: 65, vibe: "Social, playful, creative", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/907fd7b2176170a20ce02dbbbf6e79f5_media_giftory_com_mixology-class-c5927922-2fe6-4b16-b05c-fbf43668b959jpegjpeg_5b537a52.webp" },
];

function GiftFinder() {
  const [text, setText] = useState("");
  const [contactId, setContactId] = useState("seed:alex");
  const [stage, setStage] = useState("input");
  const [profile, setProfile] = useState(null);
  const [results, setResults] = useState([]);

  const fetchGifts = useServerFn(listGiftsByContact);

  const analyze = async () => {
    setStage("loading");
    try {
      const catalog = await fetchGifts({ data: { contact_id: contactId } });
      const list = catalog && catalog.length > 0 ? catalog : fallback;
      const { profile: p, results: r } = recommend(text, list);
      setProfile(p);
      setResults(r);
      setStage("done");
    } catch {
      const { profile: p, results: r } = recommend(text, fallback);
      setProfile(p);
      setResults(r);
      setStage("done");
    }
  };

  const reset = () => { setStage("input"); setText(""); setResults([]); setProfile(null); };

  return (
    <div>
      <section className="relative bg-muted overflow-hidden min-h-[40vh] flex items-center">
        <div className="absolute -top-24 -left-24 w-[420px] h-[420px] bg-primary/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-[380px] h-[380px] bg-accent/15 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute top-12 right-[15%] h-14 w-14 rounded-2xl bg-primary/20 pointer-events-none" style={{ animation: "floatA 8s ease-in-out infinite" }} />
        <div className="absolute bottom-12 left-[12%] h-9 w-9 rounded-full bg-accent/30 pointer-events-none" style={{ animation: "floatC 9s ease-in-out 3s infinite" }} />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: "easeOut" }} className="relative max-w-4xl mx-auto px-4 md:px-8 py-16 text-center">
          <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border border-primary/20 gap-1.5"><Brain className="h-3.5 w-3.5" /> Gift intelligence engine</Badge>
          <h1 className="mt-5 text-4xl sm:text-6xl font-bold tracking-tighter text-foreground">
            Let their messages <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-gradient-x">pick the gift</span>
          </h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">The engine reads personality, generates interests, and matches them against each experience's content to rank the best gifts.</p>
        </motion.div>
      </section>

      <section className="bg-background py-14">
        <div className="max-w-5xl mx-auto px-4 md:px-8">
          <AnimatedElement>
            <div className="p-px rounded-3xl bg-gradient-to-br from-primary/50 via-transparent to-accent/50">
              <div className="rounded-3xl bg-card p-6 md:p-8">
                {stage === "input" && (
                  <div>
                    <div className="flex items-center gap-2 text-foreground font-bold mb-3"><MessageCircle className="h-5 w-5 text-primary" /> Conversation</div>
                    <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder="Paste messages here..." className="rounded-2xl bg-muted resize-none" />
                    <div className="mt-4">
                      <div className="flex items-center gap-2 text-foreground font-bold mb-2"><User className="h-5 w-5 text-primary" /> Contact</div>
                      <div className="flex flex-wrap gap-2 items-center">
                        {["seed:alex", "seed:priya", "seed:jordan"].map((c) => (
                          <button key={c} type="button" onClick={() => setContactId(c)} className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${contactId === c ? "bg-primary text-primary-foreground shadow-md" : "bg-muted text-muted-foreground hover:bg-primary/10"}`}>{c}</button>
                        ))}
                        <Input value={contactId} onChange={(e) => setContactId(e.target.value)} placeholder="contact_id" className="h-9 rounded-full max-w-[220px]" />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Pulls this contact's scraped gift catalog from Atlas (apify-data) and ranks it against the conversation.</p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Button onClick={analyze} disabled={text.trim().length < 3 || !contactId.trim()} className="relative overflow-hidden rounded-full px-7 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/30">
                        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_3s_ease-in-out_infinite] bg-[length:200%_100%]" />
                        <span className="relative flex items-center gap-2"><Wand2 className="h-4 w-4" /> Analyze & match</span>
                      </Button>
                      <Button variant="outline" onClick={() => setText(sample)} className="rounded-full">Use sample conversation</Button>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto"><Lock className="h-3.5 w-3.5" /> Processed privately in your browser</span>
                    </div>
                  </div>
                )}
                {stage === "loading" && (
                  <div className="py-16 text-center">
                    <Loader2 className="h-10 w-10 mx-auto text-primary animate-spin" />
                    <p className="mt-4 font-bold text-foreground">Building the profile...</p>
                    <p className="text-sm text-muted-foreground">Reading personality, generating interests, scoring content</p>
                  </div>
                )}
                {stage === "done" && profile && (
                  <div>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-2 font-bold text-foreground"><Sparkles className="h-5 w-5 text-primary" /> Intelligence profile</div>
                      <Button variant="ghost" onClick={reset} className="rounded-full gap-2"><RotateCcw className="h-4 w-4" /> Start over</Button>
                    </div>

                    <div className="mt-6 grid sm:grid-cols-3 gap-4">
                      <SignalCard icon={Brain} label="Personality" tint="text-primary" items={profile.traits} />
                      <SignalCard icon={Tag} label="Interests" tint="text-accent" items={profile.interests} />
                      <SignalCard icon={Sparkles} label="Content / vibe" tint="text-secondary" items={profile.contentVibes} />
                    </div>

                    <h3 className="mt-8 text-2xl font-bold text-foreground flex items-center gap-2"><Gift className="h-6 w-6 text-primary" /> Top gift matches by content</h3>
                    <div className="mt-5 grid md:grid-cols-3 gap-5">
                      {results.slice(0, 3).map((r, i) => (
                        <motion.div key={r.id || i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15, duration: 0.6 }} className="group rounded-2xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1.5 transition-all duration-500">
                          <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                            {r.image_url ? (
                              <img src={r.image_url} alt={r.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10"><Gift className="h-10 w-10 text-primary/40" /></div>
                            )}
                            <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">{r.score}% match</span>
                            {r.topic && <span className="absolute top-3 left-3 bg-background/90 text-foreground text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border border-border">{r.topic}</span>}
                          </div>
                          <div className="p-4">
                            <h4 className="font-bold text-foreground leading-snug">{r.title}</h4>
                            {r.summary && <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{r.summary}</p>}
                            <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
                              {r.location && <span className="flex items-center gap-1 truncate"><MapPin className="h-3.5 w-3.5 shrink-0" />{r.location}</span>}
                              {r.rating > 0 && <span className="flex items-center gap-1 shrink-0"><Star className="h-3.5 w-3.5 fill-primary text-primary" />{r.rating}</span>}
                            </div>
                            <div className="mt-3 flex items-center justify-between">
                              {r.price > 0 ? <span className="text-lg font-bold text-foreground">${r.price}</span> : <span className="text-xs text-muted-foreground">from {r.source || "independent shop"}</span>}
                              {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">View item <ExternalLink className="h-3 w-3" /></a>}
                            </div>
                            {r.reasons?.length > 0 && (
                              <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
                                {r.reasons.map((reason, k) => (
                                  <li key={k} className="text-xs text-muted-foreground flex items-start gap-1.5"><Sparkles className="h-3 w-3 text-accent mt-0.5 shrink-0" />{reason}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </AnimatedElement>
        </div>
      </section>

      <section className="relative bg-secondary/10 py-16 overflow-hidden">
        <div className="absolute top-0 right-0 w-[400px] h-[300px] bg-primary/10 rounded-full blur-[110px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto px-4 md:px-8 grid md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, t: "Private by design", d: "Your conversations stay yours. Nothing is shared or sold." },
            { icon: Brain, t: "Three signal sources", d: "Personality, interests, and content vibes drive every match." },
            { icon: Gift, t: "Small-shop sourced", d: "Picks come from independent makers and shops scraped hourly." },
          ].map((f, i) => (
            <AnimatedElement key={f.t} delay={i * 100}>
              <div className="h-full backdrop-blur-xl bg-card/80 border border-border/60 rounded-2xl p-6 shadow-lg hover:-translate-y-1.5 hover:shadow-xl transition-all duration-500">
                <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><f.icon className="h-6 w-6" /></div>
                <h3 className="mt-4 font-bold text-foreground">{f.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
              </div>
            </AnimatedElement>
          ))}
        </div>
      </section>
    </div>
  );
}

function SignalCard({ icon: Icon, label, tint, items }) {
  return (
    <div className="rounded-2xl bg-muted/60 border border-border/60 p-4">
      <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-3 ${tint}`}>
        <Icon className="h-4 w-4" /> {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {items.length > 0 ? (
          items.map((it) => <Badge key={it} variant="outline" className="bg-card font-medium">{it}</Badge>)
        ) : (
          <span className="text-sm text-muted-foreground">No signals detected</span>
        )}
      </div>
    </div>
  );
}

export const Route = createFileRoute("/GiftFinder")({ component: GiftFinder, ssr: false });