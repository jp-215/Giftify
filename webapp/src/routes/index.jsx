import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useServerFn } from "@tanstack/react-start";
import { listExperiences } from "@/lib/experiences-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Star, Sparkles, MessageCircle, Brain, Gift, MapPin, Users, Check, Mail, ShieldCheck, Infinity as InfinityIcon, Zap, RefreshCw, Heart, Send, BadgeCheck, ChevronRight, ChevronLeft, Search } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";
const HERO_IMG = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/c5d25d2697554761af571f5a9b6d2394_generated_8cb09a98.jpg";
const XMAS_IMG = "https://media.base44.com/files/public/6b147be044208ac385d3f5c0/ce2134725cb17afed9f7e209741cb0ab_www_giftory_com_HP-2026_xmas-1_desktop_0f94ded3-c805-4fcc-b77c-97e363497151_8cd5e64e.avif";
const BOX_IMG = "https://media.base44.com/files/public/6b147be044208ac385d3f5c0/acab9bedff2688faecd50c2665c7bb15_www_giftory_com_Giftory_Box_and_Gift_Email_Mockup_23614bb4.avif";
const CARD_IMG = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/48c37f306773a7bc052e465b945a04f9_www_giftory_com_giftory-gift-card-floating_98ebefd4.png";
const COLL_IMG = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/f4c81ef263be8a55b824211f76ebf7b7_www_giftory_com_gift-collection-banner_9937b9e3.png";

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
          <div className="mt-10 flex items-center gap-4 text-sm font-medium text-foreground bg-muted/50 w-fit px-4 py-2 rounded-full border border-border/50 backdrop-blur-sm">
            <div className="flex gap-0.5">
              {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-primary text-primary" />)}
            </div>
            <span>4.8 TrustScore &middot; 23,489 reviews</span>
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

function PerkBar() {
  const perks = [
    { icon: Sparkles, text: "Use code GIFT20 for 20% off" },
    { icon: InfinityIcon, text: "No expiration - our vouchers never expire" },
    { icon: Zap, text: "e-Gifts Delivered Instantly" },
  ];
  return (
    <section className="bg-secondary text-secondary-foreground border-y border-secondary-foreground/10">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-center sm:justify-around gap-4 text-sm font-bold tracking-wide">
        {perks.map((p, i) => (
          <div key={i} className="flex items-center gap-2 group cursor-default">
            <p.icon className="h-5 w-5 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
            {p.text}
          </div>
        ))}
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
            {pills.map((t, i) => (
              <a 
                key={t} 
                href="#" 
                className="px-6 py-3 rounded-full bg-foreground text-background font-bold text-sm shadow-md hover:-translate-y-1 hover:shadow-xl hover:bg-primary transition-all duration-300 flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" /> {t}
              </a>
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
  const tabs = ["Top picks", "New York", "Los Angeles", "Chicago", "Miami", "San Diego", "Philadelphia", "Seattle"];

  return (
    <section className="bg-background py-16">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Bestselling Experience Gifts</h2>
          <Link to="/Experiences" className="text-secondary font-bold flex items-center gap-2 hover:text-primary transition-colors whitespace-nowrap">
            See All in Top picks (6,400) <ArrowRight className="h-4 w-4" />
          </Link>
        </AnimatedElement>

        <AnimatedElement delay={100}>
          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-6 -mx-4 px-4 md:mx-0 md:px-0">
            {tabs.map((t, i) => (
              <button 
                key={t} 
                className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${i === 0 ? 'bg-secondary text-secondary-foreground shadow-md hover:bg-secondary/90' : 'bg-muted text-muted-foreground hover:bg-secondary/20 hover:text-foreground'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </AnimatedElement>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Mock Gift Card Element from screenshot */}
          <AnimatedElement delay={150} className="h-full hidden lg:block">
            <div className="group h-full rounded-2xl bg-foreground text-background border border-border overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col relative">
              <div className="p-8 flex flex-col items-center justify-center bg-zinc-900 aspect-[4/3]">
                <img src={LOGO} alt="Giftory" className="w-32 brightness-0 invert mb-4" />
                <p className="text-xs tracking-[0.2em] font-medium uppercase opacity-70">GIFT CARD</p>
              </div>
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-bold leading-snug text-lg">Giftory Gift Card</h3>
                <div className="mt-3 flex items-center gap-2 text-sm font-medium opacity-80">
                  <Globe className="h-4 w-4" /> Countrywide
                  <Star className="h-4 w-4 fill-primary text-primary ml-2" /> 4.8 <span className="opacity-70">(23,489)</span>
                </div>
                <div className="mt-2 text-sm font-medium opacity-80 flex items-center gap-2">
                  <Gift className="h-4 w-4" /> Use on 5,100+ gifts
                </div>
                <div className="mt-auto pt-5 border-t border-background/20 mt-4">
                  <span className="text-xs font-semibold opacity-70">From</span>
                  <div className="text-xl font-extrabold mt-1">$10</div>
                </div>
              </div>
            </div>
          </AnimatedElement>

          {items.slice(0,3).map((item, i) => (
            <AnimatedElement key={item.id || i} delay={(i + 2) * 100} className="h-full">
              <ExperienceCard item={item} />
            </AnimatedElement>
          ))}
        </div>
      </div>
    </section>
  );
}
const Globe = ({className}) => <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>


const catFallback = [
  { name: "Cooking Classes", group: "category", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/5c2e5a4fa49e630ac740485e6c959eaa_www_giftory_com_Pod_Cooking_6edffa39-2faa-4e3a-8942-e9f8938d183a_3fa1e519.jpg" },
  { name: "Hotel Getaways", group: "category", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/e58c8fd26331ba39ccb7fa4a2edc2918_www_giftory_com_hotel_getaways_c9bd3670.jpg" },
  { name: "Cruises & Sailing", group: "category", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/f16a9c828e2255a633ea901eb18b3ff4_www_giftory_com_Pod_Cruises_Sailing_94b90cf1.jpg" },
  { name: "Driving", group: "category", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d70f2bd16f431fa52aad3ad77d251a87_www_giftory_com_Frame_1000004111-min_90aef558.jpg" },
  { name: "Food & Drink", group: "category", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/6d44276ca56ac69c25701d657f60712c_media_giftory_com_friends_group_outside_deck-e0800fba-db8d-468a-af65-dc284d30d0bfjpegjpeg_a5a07e17.webp" },
  
  { name: "New York", group: "location", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/6d44276ca56ac69c25701d657f60712c_media_giftory_com_friends_group_outside_deck-e0800fba-db8d-468a-af65-dc284d30d0bfjpegjpeg_a5a07e17.webp" },
  { name: "Los Angeles", group: "location", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/c833fc81c16696c03fc674f8a16e68dc_media_giftory_com_new-amc-and-regal-date-ad7e0b19-2217-4b34-bd2f-6162a8d3c142jpegjpeg_75a44d06.webp" },
  { name: "Chicago", group: "location", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/e58c8fd26331ba39ccb7fa4a2edc2918_www_giftory_com_hotel_getaways_c9bd3670.jpg" },
  { name: "San Diego", group: "location", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/f16a9c828e2255a633ea901eb18b3ff4_www_giftory_com_Pod_Cruises_Sailing_94b90cf1.jpg" },
  { name: "Philadelphia", group: "location", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/5c2e5a4fa49e630ac740485e6c959eaa_www_giftory_com_Pod_Cooking_6edffa39-2faa-4e3a-8942-e9f8938d183a_3fa1e519.jpg" },

  { name: "Gifts for Couples", group: "recipient", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/5ae5dc37f61dbcd2bd83f4ea2fc9374a_www_giftory_com_gifts-for-couples-recipient-pod-HP_28a90fdb.jpg" },
  { name: "Gifts for Him", group: "recipient", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/99fbe77619c6d60354cc9b11995ef17a_www_giftory_com_gifts-for-him-recipient-pod-HP_0f00bad7.jpg" },
  { name: "Gifts for Her", group: "recipient", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/7940bf858211b30343e7857c8fad6ba1_www_giftory_com_gifts-for-her-recipient-pod-HP_ed5decdc.jpg" },
  { name: "Gifts for Kids", group: "recipient", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/afb6d0cb9879dfca701e35a6b41128a7_www_giftory_com_gifts-for-kids-recipient-pod-HP_1701cb5b.jpg" },
  { name: "Gifts for Parents", group: "recipient", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/118d267e51b0fbacc82555d1965ccd2b_www_giftory_com_couple-celebrating-anniversary_ce8c5c90.png" },

  { name: "Christmas Gifts", group: "occasion", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/ac2d048525f0f959f608f98e60897e8b_www_giftory_com_Joyful_Christmas_Market_Piggyback_Couple_2c50272b.png" },
  { name: "Birthday Gifts", group: "occasion", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/292892efa2b5edbd1cb93544410b13f1_www_giftory_com_birthday_celebration_9ff57700.jpg" },
  { name: "Wedding Gifts", group: "occasion", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/5ae5dc37f61dbcd2bd83f4ea2fc9374a_www_giftory_com_gifts-for-couples-recipient-pod-HP_28a90fdb.jpg" },
  { name: "Anniversary Gifts", group: "occasion", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/118d267e51b0fbacc82555d1965ccd2b_www_giftory_com_couple-celebrating-anniversary_ce8c5c90.png" },
];

function TileGrid({ title, items, cols, tint, aspect = "aspect-[4/3]" }) {
  return (
    <section className={`${tint} py-12`}>
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{title}</h2>
          <div className="hidden sm:flex gap-2">
            <button className="h-10 w-10 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"><ChevronLeft className="h-5 w-5" /></button>
            <button className="h-10 w-10 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"><ChevronRight className="h-5 w-5" /></button>
          </div>
        </AnimatedElement>
        <div className={`grid grid-cols-2 sm:grid-cols-3 ${cols} gap-4 md:gap-6`}>
          {items.map((c, i) => (
            <AnimatedElement key={c.name} delay={i * 100}>
              <a href="#" className={`group relative block ${aspect} rounded-2xl overflow-hidden shadow-md hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1.5 transition-all duration-500`}>
                <img src={c.image_url} alt={c.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 inset-x-0 p-5 flex items-center justify-between text-white">
                  <span className="font-bold text-lg leading-tight">{c.name}</span>
                  <ArrowRight className="h-5 w-5 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                </div>
              </a>
            </AnimatedElement>
          ))}
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const [cats, setCats] = useState([]);
  useEffect(() => { base44.entities.GiftCategory.list().then(setCats).catch(() => {}); }, []);
  const all = cats.length > 0 ? cats : catFallback;
  const by = (g) => all.filter((c) => c.group === g);
  
  return (
    <div className="bg-background pb-16">
      <TileGrid title="Browse Our Categories" items={by("category").slice(0, 5)} cols="lg:grid-cols-5" tint="bg-background" aspect="aspect-[4/3]" />
      <TileGrid title="Explore Our Top Locations" items={by("location").slice(0, 5)} cols="lg:grid-cols-5" tint="bg-background" aspect="aspect-[4/3]" />
      <TileGrid title="Who Are You Gifting?" items={by("recipient").slice(0, 5)} cols="lg:grid-cols-5" tint="bg-background" aspect="aspect-[4/3]" />
      <TileGrid title="Gifts For Every Occasion" items={by("occasion").slice(0, 4)} cols="lg:grid-cols-4" tint="bg-background" aspect="aspect-[16/9]" />
    </div>
  );
}

function PromoPair() {
  return (
    <section className="bg-background pb-20">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 grid md:grid-cols-2 gap-6">
        <AnimatedElement>
          <div className="relative overflow-hidden rounded-[2rem] bg-muted p-8 md:p-12 flex flex-col sm:flex-row items-center gap-8 min-h-[300px] hover:-translate-y-2 hover:shadow-2xl transition-all duration-500 group">
            <div className="flex-1 relative z-10">
              <h3 className="text-3xl font-extrabold text-foreground">Giftory Gift Cards</h3>
              <p className="mt-3 text-muted-foreground font-medium leading-relaxed">Stress-free gifting for any occasion, with personalized messages and no expiration date.</p>
              <a href="#" className="mt-6 inline-flex items-center gap-2 font-bold text-foreground bg-background px-6 py-3 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all">
                Buy a Gift Card <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <img src={CARD_IMG} alt="Giftory Gift Cards" className="w-48 sm:w-56 h-auto drop-shadow-2xl group-hover:scale-110 transition-transform duration-700" style={{ animation: "floatC 9s ease-in-out infinite" }} />
          </div>
        </AnimatedElement>
        
        <AnimatedElement delay={150}>
          <div className="relative overflow-hidden rounded-[2rem] bg-secondary text-secondary-foreground p-8 md:p-12 flex flex-col sm:flex-row items-center gap-8 min-h-[300px] hover:-translate-y-2 hover:shadow-2xl hover:shadow-secondary/20 transition-all duration-500 group">
            <div className="flex-1 relative z-10">
              <h3 className="text-3xl font-extrabold">Gift Collections</h3>
              <p className="mt-3 font-medium leading-relaxed opacity-90">From serene cruises to thrilling adventures, recipients choose their perfect experience.</p>
              <a href="#" className="mt-6 inline-flex items-center gap-2 font-bold text-secondary bg-background px-6 py-3 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all">
                Shop Gift Collections <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <img src={COLL_IMG} alt="Gift Collections" className="w-48 sm:w-56 h-auto rounded-2xl shadow-2xl group-hover:scale-110 transition-transform duration-700 rotate-3" style={{ animation: "floatA 8s ease-in-out infinite" }} />
          </div>
        </AnimatedElement>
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

function ReviewsSection() {
  const [revs, setRevs] = useState([]);
  useEffect(() => { base44.entities.Review.list().then(setRevs).catch(() => {}); }, []);
  const fallback = [
    { id: 1, product: "Go City Las Vegas All-Inclusive Pass - 2 Days", quote: "Excellent experience and absolutely worth it! We couldn't find this price on any other website. Thank you so much for offering such a great deal!", author: "SRIDEVI P", date: "2026-12-04", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/18d139530e9aab3b51aa743079f73d1f_media_giftory_com_vegas-go-city-app-015e07c7-76b4-4fe0-8e34-0f4f5c3508c1jpeg_d635f961.jpeg" },
    { id: 2, product: "LEGOLAND® California Resort & SEA LIFE Aquarium 1-Day Admission", quote: "Great price and great family experience!", author: "Eric L", date: "2026-12-03", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/ddda1e022a677a09edf98e6b7e57e53a_media_giftory_com_fam-legoland-ca-40307a41-5339-4fef-855d-58fadcb08616jpeg_0cd0395d.jpeg" },
    { id: 3, product: "New England Getaway: 1-Night Hotel Stay", quote: "Very nice experience! My son gave this to me! A+", author: "Denise C", date: "2026-12-02", image_url: "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/a1d999f1ea95d7961730983831ff6805_media_giftory_com_new-england-1-night-31dbc9e1-acb4-4980-af83-cdfdf11041bdpng_9868c5ce.png" },
  ];
  const items = (revs.length > 0 ? revs : fallback).slice(0, 3);
  
  return (
    <section className="relative bg-secondary/5 py-24 overflow-hidden border-b border-border">
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Experience Reviews</h2>
        </AnimatedElement>
        
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((r, i) => (
            <AnimatedElement key={r.id || i} delay={i * 100} className="h-full">
              <div className="h-full bg-background border border-border rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500 overflow-hidden flex flex-col sm:flex-row">
                <div className="w-full sm:w-2/5 aspect-square sm:aspect-auto">
                  <img src={r.image_url} alt={r.product} className="w-full h-full object-cover" />
                </div>
                <div className="p-6 sm:w-3/5 flex flex-col justify-center">
                  <h3 className="font-bold text-foreground leading-snug mb-3 line-clamp-2">{r.product}</h3>
                  <div className="flex mb-3 gap-0.5">
                    {[...Array(5)].map((_, k) => <Star key={k} className="h-4 w-4 fill-primary text-primary" />)}
                  </div>
                  <p className="text-muted-foreground text-sm italic font-medium leading-relaxed mb-4">&ldquo;{r.quote}&rdquo;</p>
                  <p className="mt-auto text-xs font-bold text-foreground uppercase tracking-wider">{r.author} <span className="text-muted-foreground font-medium opacity-60 ml-2">&bull; {r.date}</span></p>
                </div>
              </div>
            </AnimatedElement>
          ))}
        </div>
      </div>
    </section>
  );
}

function PartnersMarquee() {
  const partners = ["AMC THEATRES", "HUDSON YARDS", "NASCAR", "AMAZINGCO", "X EXTREME", "MICHELIN GUIDE", "GO CITY"];
  return (
    <section className="bg-background py-16 overflow-hidden border-b border-border">
      <div className="max-w-[1400px] mx-auto px-4 text-center mb-10">
         <h3 className="text-sm font-extrabold tracking-[0.2em] text-foreground uppercase">Our Featured Partners</h3>
      </div>
      <div className="relative w-full flex">
        <div className="animate-[shimmer_20s_linear_infinite] flex whitespace-nowrap">
           {[...partners, ...partners, ...partners].map((p, i) => (
             <div key={i} className="mx-8 md:mx-16 text-2xl md:text-3xl font-black text-muted-foreground/40 uppercase tracking-tighter hover:text-foreground transition-colors cursor-default">
               {p}
             </div>
           ))}
        </div>
      </div>
    </section>
  );
}

function WhyLoveUs() {
  const items = [
    { icon: RefreshCw, title: "Fully flexible", desc: "We provide free returns and exchanges, and our vouchers never expire." },
    { icon: Send, title: "Direct to inbox", desc: "Send to yourself or your loved one, with the option to schedule." },
    { icon: ShieldCheck, title: "Hand-picked", desc: "We only work with top-rated partners — ones that we'd pick ourselves." },
    { icon: BadgeCheck, title: "Price promise", desc: "Find the same experience at a lower price and we'll refund you the difference." },
  ];
  const steps = [
    { icon: Search, t: "Find", d: "Choose from 6000+ experience gifts" },
    { icon: Gift, t: "Receive", d: "The lucky recipient receives a voucher that never expires" },
    { icon: Zap, t: "Book", d: "They can choose their date/time of choice" },
  ];
  return (
    <section className="bg-background py-24">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 space-y-24">
        <AnimatedElement>
          <h2 className="text-center text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">How it Works</h2>
          <div className="mt-12 grid sm:grid-cols-3 gap-8 relative">
            <div className="hidden sm:block absolute top-10 left-[15%] right-[15%] h-px bg-border border-dashed border-t-2" />
            {steps.map((s, i) => (
              <div key={s.t} className="text-center relative z-10 group">
                <div className="mx-auto h-20 w-20 rounded-full bg-muted border-4 border-background text-foreground flex items-center justify-center font-bold shadow-md group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500">
                  <s.icon className="h-8 w-8" />
                </div>
                <h3 className="mt-6 text-xl font-extrabold text-foreground">{s.t}</h3>
                <p className="mt-2 text-muted-foreground font-medium">{s.d}</p>
              </div>
            ))}
          </div>
        </AnimatedElement>
        
        <AnimatedElement>
          <h2 className="text-center text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Why You'll Love Us</h2>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((it, i) => (
              <AnimatedElement key={it.title} delay={i * 100}>
                <div className="h-full text-center p-8 rounded-[2rem] bg-muted hover:shadow-xl hover:-translate-y-2 transition-all duration-500 group border border-transparent hover:border-border">
                  <div className="mx-auto h-16 w-16 rounded-2xl bg-background shadow-sm text-foreground flex items-center justify-center group-hover:text-primary group-hover:scale-110 transition-transform duration-500">
                    <it.icon className="h-8 w-8" />
                  </div>
                  <h3 className="mt-6 font-extrabold text-foreground text-lg">{it.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground font-medium leading-relaxed">{it.desc}</p>
                </div>
              </AnimatedElement>
            ))}
          </div>
        </AnimatedElement>
      </div>
    </section>
  );
}

function TwoWays() {
  const pts = [
    "Gift box delivered in 2-5 business days", 
    "Free e-voucher delivery, sent instantly", 
    "Schedule an e-voucher for the big day", 
    "Add a personal message to any gift"
  ];
  return (
    <section className="bg-background pb-24">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <AnimatedElement>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-muted grid md:grid-cols-2 items-center">
            <div className="p-10 md:p-16 lg:p-20 z-10">
              <p className="text-xs font-extrabold tracking-[0.2em] text-primary uppercase mb-3">Two Ways to Give</p>
              <h3 className="text-3xl md:text-4xl font-extrabold text-foreground leading-tight">Wrap it up or send it in seconds</h3>
              <ul className="mt-8 space-y-4">
                {pts.map((p) => (
                  <li key={p} className="flex items-start gap-4 text-foreground font-medium">
                    <div className="bg-primary/10 p-1 rounded-full text-primary mt-0.5 shrink-0">
                      <Check className="h-4 w-4" />
                    </div>
                    {p}
                  </li>
                ))}
              </ul>
              <Link to="/Experiences" className="inline-block mt-10">
                <Button className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 px-8 h-12 text-base font-bold hover:scale-105 active:scale-95 transition-all">
                  Find a Gift <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
            <div className="h-full relative overflow-hidden">
               <img src={BOX_IMG} alt="Giftory's Gift Box and eVoucher" className="w-full h-full object-cover absolute inset-0 md:static hover:scale-105 transition-transform duration-1000" />
            </div>
          </div>
        </AnimatedElement>
      </div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const submit = (e) => { e.preventDefault(); if (email) setDone(true); };
  return (
    <section className="relative bg-secondary/5 py-24 overflow-hidden border-t border-border">
      <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] bg-secondary/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative max-w-2xl mx-auto px-4 text-center">
        <AnimatedElement>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">Unlock 20% Off!</h2>
          <p className="mt-4 text-muted-foreground font-medium text-lg">Sign up with Giftory for exclusive discounts and early access to our latest offers and insights.</p>
          
          {done ? (
            <div className="mt-10 p-6 bg-primary/10 rounded-2xl border border-primary/20 animate-[gf-animate-in_0.5s_ease-out]">
              <p className="text-foreground font-bold">Thank you for subscribing! 🎉</p>
              <p className="text-sm text-muted-foreground mt-2">Stay tuned for exciting updates and exclusive offers.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-10 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                  type="email" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="Enter your email address" 
                  className="pl-12 h-14 rounded-full bg-background border-border shadow-sm text-base focus-visible:ring-secondary" 
                />
              </div>
              <Button type="submit" className="h-14 rounded-full px-10 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 text-base font-bold hover:scale-105 active:scale-95 transition-all">
                Sign Up
              </Button>
            </form>
          )}
        </AnimatedElement>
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
      <PerkBar />
      <HowItLearns />
      <ChristmasBanner />
      <Bestsellers />
      <Categories />
      <PromoPair />
      <ReviewsSection />
      <PartnersMarquee />
      <WhyLoveUs />
      <TwoWays />
      <Newsletter />
    </div>
  );
}

export const Route = createFileRoute("/")({ component: Home, ssr: false });