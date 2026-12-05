import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { listExperiences } from "@/lib/experiences-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Star, Sparkles, MessageCircle, Brain, Gift, MapPin, Users, Check, Mail, ShieldCheck, Infinity as InfinityIcon, Zap, RefreshCw, Heart, Send, BadgeCheck, ChevronRight, ChevronLeft, Search } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";
const HERO_IMG = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/c5d25d2697554761af571f5a9b6d2394_generated_8cb09a98.jpg";
const XMAS_IMG = "https://media.base44.com/files/public/6b147be044208ac385d3f5c0/ce2134725cb17afed9f7e209741cb0ab_www_giftory_com_HP-2026_xmas-1_desktop_0f94ded3-c805-4fcc-b77c-97e363497151_8cd5e64e.avif";

// Mandatory Scroll Reveal Component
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
      if (entry.isIntersecting) { 
        clearTimeout(fallback); 
        setTimeout(() => setIsVisible(true), delay); 
        observer.unobserve(el); 
      }
    }, { threshold: 0.05, rootMargin: "0px 0px 100px 0px" });
    observer.observe(el);
    return () => { observer.disconnect(); clearTimeout(fallback); };
  }, [delay]);
  return (
    <div ref={ref} className={`transition-all duration-1000 ease-out ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"} ${className || ""}`}>
      {children}
    </div>
  );
};

function HeroSection() {
  const [msgIdx, setMsgIdx] = useState(0);
  const signals = [
    { from: "Maya", text: "ugh I'm obsessed with that pasta place, we need to take a class someday", tag: "Loves cooking" },
    { from: "Maya", text: "can't wait for the Napa trip, wine is life", tag: "Wine lover" },
    { from: "Maya", text: "my hands are always freezing, honestly need a cabin weekend", tag: "Cozy escapes" },
  ];
  useEffect(() => {
    const t = setInterval(() => setMsgIdx((i) => (i + 1) % signals.length), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative bg-background">
      {/* Decorative Orbs */}
      <div className="absolute -top-32 -right-32 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" style={{ animation: "floatA 10s ease-in-out infinite" }} />
      <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] bg-secondary/15 rounded-full blur-[120px] pointer-events-none" style={{ animation: "floatB 8s ease-in-out infinite" }} />
      
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8 py-16 md:py-24 grid lg:grid-cols-2 gap-16 items-center">
        {/* Left Column: Copy */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="z-10">
          <Badge className="bg-primary/10 text-primary hover:bg-primary/15 border border-primary/20 mb-6 gap-1.5 px-3 py-1 text-sm font-semibold rounded-full shadow-sm backdrop-blur-sm">
            <Sparkles className="h-4 w-4" /> Gift intelligence, powered by conversations
          </Badge>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] text-foreground">
            Unwrap something{" "}
            <span className="relative inline-block">
              <span className="bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-[shimmer_4s_ease-in-out_infinite] bg-[length:200%_auto]">
                unforgettable.
              </span>
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-xl leading-relaxed">
            Giftory reads the room. Connect your iMessage threads and our engine learns what makes someone light up, then recommends the perfect experience gift this Christmas.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link to="/GiftFinder">
              <Button size="lg" className="h-14 relative overflow-hidden bg-primary text-primary-foreground hover:bg-primary/90 shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 rounded-full px-8 text-base font-bold group">
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-out" />
                <span className="relative flex items-center gap-2">Find the perfect gift <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" /></span>
              </Button>
            </Link>
            <Link to="/Experiences">
              <Button size="lg" variant="outline" className="h-14 rounded-full px-8 text-base font-bold border-2 hover:-translate-y-1 hover:bg-muted transition-all duration-300">
                Browse experiences
              </Button>
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-2 text-sm font-medium text-muted-foreground w-fit px-4 py-2 rounded-full border border-border/50 bg-muted/50 backdrop-blur-sm">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Analyzed privately — your conversations never leave your setup</span>
          </div>
        </motion.div>

        {/* Right Column: Visual */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }} className="relative z-10">
          <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl ring-1 ring-border/50">
            <img src={HERO_IMG} alt="Holiday gifts" className="w-full aspect-[4/3] object-cover hover:scale-105 transition-transform duration-1000" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent pointer-events-none" />
          </div>
          
          {/* Floating Glass Chat Card */}
          <div className="absolute -bottom-8 -left-4 sm:-left-10 w-[90%] sm:w-[80%] backdrop-blur-xl bg-background/80 border border-border/60 rounded-3xl shadow-2xl p-5" style={{ animation: "floatC 7s ease-in-out infinite" }}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
              <MessageCircle className="h-4 w-4 text-primary animate-pulse" /> Reading messages...
            </div>
            <div className="bg-muted/80 rounded-2xl p-3 shadow-inner relative overflow-hidden">
              <p key={msgIdx} className="text-sm text-foreground animate-[gf-animate-in_0.5s_ease-out_both]">
                <span className="font-bold text-primary">{signals[msgIdx].from}:</span> {signals[msgIdx].text}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/50 pt-3">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Brain className="h-4 w-4 text-secondary" />
                <span className="text-muted-foreground">Interest detected:</span>
              </div>
              <Badge className="bg-secondary/10 text-secondary hover:bg-secondary/20 border-0 shadow-none font-bold">
                {signals[msgIdx].tag}
              </Badge>
            </div>
          </div>

          {/* Floating Match Badge */}
          <div className="absolute top-6 -right-4 sm:-right-8 bg-background border border-border/50 rounded-2xl shadow-xl px-5 py-3 flex items-center gap-3 backdrop-blur-md" style={{ animation: "floatD 6s ease-in-out 2s infinite" }}>
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Gift className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium leading-none mb-1">Confidence</p>
              <span className="text-sm font-bold text-foreground leading-none">97% Match</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function ChristmasBanner() {
  const pills = [
    "Couples Christmas Gifts", 
    "Christmas Gifts for Her", 
    "Christmas Gifts for Him"
  ];
  
  return (
    <section className="bg-background pt-16 pb-8">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement>
          <Link to="/Experiences" className="block group relative rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-border">
            <img src={XMAS_IMG} alt="Shop Christmas" className="w-full h-auto transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
          </Link>
          
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {pills.map((t) => (
              <Link
                key={t}
                to="/Experiences"
                search={{ q: t }}
                className="px-6 py-3 rounded-full bg-foreground text-background font-bold text-sm shadow-md hover:-translate-y-1 hover:shadow-xl hover:bg-primary transition-all duration-300 flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" /> {t}
              </Link>
            ))}
          </div>
        </AnimatedElement>
      </div>
    </section>
  );
}

const expFallback = [
  { id: 1, title: "Romantic Cooking Class Date Night for Two", location: "Nationwide", rating: 4.8, reviews_count: 1765, group_size: "2 People", price: 104.3, original_price: 149, badge: "Save 30%", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/786d802e83bd77bf2cf596daed7d5b5e_media_giftory_com_romantic-cooking-class-date-night-c8f5c0bb-23e1-4ae1-a924-d7232a2155e6jpegjpeg_ee69ed36.webp" },
  { id: 2, title: "Movie Date Night for two with drinks and popcorn", location: "Nationwide", rating: 4.9, reviews_count: 1593, group_size: "2 People", price: 42, original_price: 60, badge: "Save 30%", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/c833fc81c16696c03fc674f8a16e68dc_media_giftory_com_new-amc-and-regal-date-ad7e0b19-2217-4b34-bd2f-6162a8d3c142jpegjpeg_75a44d06.webp" },
  { id: 3, title: "NYC 5-Course Dinner Cruise with Live Music", location: "New York City, NY", rating: 4.6, reviews_count: 14, group_size: "1 - 6 People", price: 170, original_price: 198, badge: "Customer Favorite", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/6d44276ca56ac69c25701d657f60712c_media_giftory_com_friends_group_outside_deck-e0800fba-db8d-468a-af65-dc284d30d0bfjpegjpeg_a5a07e17.webp" },
  { id: 4, title: "NYC Cocktail Making Class with Master Mixologist", location: "Midtown East, NYC", rating: 4.9, reviews_count: 29, group_size: "1 - 6 People", price: 65, original_price: 93, badge: "Save 30%", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/907fd7b2176170a20ce02dbbbf6e79f5_media_giftory_com_mixology-class-c5927922-2fe6-4b16-b05c-fbf43668b959jpegjpeg_5b537a52.webp" },
];

export function ExperienceCard({ item }) {
  const isCustomerFav = item.badge?.toLowerCase().includes("customer");
  const isSave = item.badge?.toLowerCase().includes("save");

  return (
    <div className="group h-full rounded-2xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-primary/10 hover:-translate-y-2 transition-all duration-500 flex flex-col relative">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {item.image_url ? (
          <img src={item.image_url} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10"><Gift className="h-10 w-10 text-primary/40" /></div>
        )}
        {item.topic && (
          <span className="absolute top-3 right-3 bg-background/90 text-foreground text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border border-border">{item.topic}</span>
        )}
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-3 bg-background/90 text-primary text-xs font-bold px-2.5 py-1 rounded-full border border-border flex items-center gap-1 hover:bg-background">View <ArrowRight className="h-3 w-3" /></a>
        )}
        {isCustomerFav && (
          <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-[10px] uppercase tracking-wider font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
            <Heart className="h-3 w-3 fill-current" /> {item.badge}
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-bold text-foreground leading-snug line-clamp-2 text-lg group-hover:text-primary transition-colors">{item.title}</h3>
        {item.summary && <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{item.summary}</p>}
        
        <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground font-medium">
          {item.location && <span className="flex items-center gap-1.5 truncate"><MapPin className="h-4 w-4 shrink-0 text-secondary" />{item.location}</span>}
          {item.rating > 0 && <span className="flex items-center gap-1.5 shrink-0"><Star className="h-4 w-4 fill-primary text-primary" />{item.rating} <span className="opacity-70">({item.reviews_count})</span></span>}
        </div>
        
        {item.group_size && (
          <div className="mt-2 text-sm text-muted-foreground font-medium flex items-center gap-1.5">
            <Users className="h-4 w-4 text-secondary" />{item.group_size}
          </div>
        )}
        
        <div className="mt-auto pt-5 flex items-end justify-between border-t border-border mt-4">
          {item.price > 0 ? (
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground font-semibold mb-0.5">From</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-foreground">${item.price}</span>
                {item.original_price > 0 && <span className="text-sm text-muted-foreground line-through font-medium">${item.original_price}</span>}
              </div>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">from {item.source || "independent shop"}</span>
          )}
          {isSave && (
            <span className="text-[10px] font-extrabold uppercase tracking-wide bg-destructive text-destructive-foreground px-2.5 py-1.5 rounded-md shadow-sm">
              {item.badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Bestsellers() {
  const [exps, setExps] = useState([]);
  const fetchExperiences = useServerFn(listExperiences);
  useEffect(() => { fetchExperiences().then(setExps).catch(() => {}); }, []);
  const items = (exps.length > 0 ? exps : expFallback).slice(0, 4);

  return (
    <section className="bg-background py-16">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Fresh from the gift catalog</h2>
          <Link to="/Experiences" className="text-secondary font-bold flex items-center gap-2 hover:text-primary transition-colors whitespace-nowrap">
            See all experiences <ArrowRight className="h-4 w-4" />
          </Link>
        </AnimatedElement>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item, i) => (
            <AnimatedElement key={item.id || i} delay={(i + 1) * 100} className="h-full">
              <ExperienceCard item={item} />
            </AnimatedElement>
          ))}
        </div>
      </div>
    </section>
  );
}



function HowItLearns() {
  const steps = [
    { icon: MessageCircle, title: "Connect", desc: "Securely link an iMessage thread. Everything is analyzed privately, on your terms." },
    { icon: Brain, title: "Understand", desc: "Our engine extracts personality, passions, in-jokes, and wish-list hints from real conversation." },
    { icon: Gift, title: "Recommend", desc: "Get ranked experience gifts matched to who they truly are, ready to send in seconds." },
  ];
  return (
    <section className="relative bg-muted py-24 overflow-hidden border-y border-border">
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement className="text-center max-w-3xl mx-auto">
          <p className="text-sm font-extrabold tracking-[0.2em] text-primary uppercase mb-3">The Intelligence Engine</p>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">Gifts that feel like you were listening</h2>
        </AnimatedElement>
        <div className="mt-16 grid md:grid-cols-3 gap-8">
          {steps.map((s, i) => (
            <AnimatedElement key={s.title} delay={i * 150}>
              <div className="p-px rounded-[2rem] bg-gradient-to-br from-border via-transparent to-border h-full hover:-translate-y-2 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 group">
                <div className="rounded-[2rem] bg-background p-8 md:p-10 h-full flex flex-col items-center text-center">
                  <div className="h-16 w-16 rounded-2xl bg-muted text-foreground flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-500 shadow-inner">
                    <s.icon className="h-8 w-8" />
                  </div>
                  <div className="text-xs font-extrabold text-muted-foreground mb-2 tracking-widest">STEP {i + 1}</div>
                  <h3 className="text-2xl font-extrabold text-foreground mb-3">{s.title}</h3>
                  <p className="text-muted-foreground font-medium leading-relaxed">{s.desc}</p>
                </div>
              </div>
            </AnimatedElement>
          ))}
        </div>
      </div>
    </section>
  );
}

function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Global Animations Definition */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes floatA { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-20px) rotate(2deg); } }
        @keyframes floatB { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-15px) rotate(-2deg); } }
        @keyframes floatC { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-10px) scale(1.02); } }
        @keyframes floatD { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(10px) scale(1.05); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
        @keyframes gf-animate-in { 0% { opacity: 0; transform: translateY(10px) scale(0.98); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      `}} />
      
      <HeroSection />
      <HowItLearns />
      <ChristmasBanner />
      <Bestsellers />
    </div>
  );
}

export const Route = createFileRoute("/")({ component: Home, ssr: false });