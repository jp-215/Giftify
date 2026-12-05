import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, Search, User, ShoppingBag, HelpCircle, Gift, ChevronDown, Sparkles } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full shadow-sm">
      {/* Top Bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 flex-1">
            <Link to="/" className="flex items-center shrink-0 hover:opacity-90 transition-opacity">
              <img
                src={LOGO}
                alt="Giftory"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextElementSibling.style.display = "inline";
                }}
                className="h-8 w-auto object-contain brightness-0 invert"
              />
              <span className="font-bold text-2xl tracking-tight hidden">Giftory</span>
            </Link>

            {/* Desktop Search */}
            <div className="hidden sm:flex flex-1 max-w-xl relative group">
              <Input 
                placeholder="Search an experience, location or occasion..." 
                className="h-10 w-full rounded-full bg-background text-foreground pr-12 border-0 focus-visible:ring-2 focus-visible:ring-secondary shadow-inner transition-all" 
              />
              <button 
                aria-label="Search" 
                className="absolute right-1 top-1 h-8 w-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-md"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Desktop Actions */}
          <div className="hidden sm:flex items-center gap-6 text-sm font-semibold">
            <a href="#" className="flex items-center gap-1.5 hover:text-secondary/90 transition-colors">
              Help
            </a>
            <a href="#" className="flex items-center gap-1.5 hover:text-secondary/90 transition-colors">
              <Gift className="h-4 w-4" /> Redeem a Gift
            </a>
            <div className="flex items-center gap-4 border-l border-primary-foreground/20 pl-4">
              <a href="#" aria-label="Account" className="hover:text-secondary/90 transition-colors hover:scale-105 transform">
                <User className="h-5 w-5" />
              </a>
              <a href="#" aria-label="Cart" className="hover:text-secondary/90 transition-colors hover:scale-105 transform relative">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -top-1.5 -right-1.5 bg-background text-foreground text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center shadow-sm">0</span>
              </a>
            </div>
          </div>

          {/* Mobile Menu Trigger */}
          <Sheet>
            <SheetTrigger asChild className="sm:hidden">
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/15">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-background text-foreground w-[300px] border-l-0">
              <div className="mt-6 mb-8 relative">
                <Input placeholder="Search..." className="h-12 rounded-xl bg-muted border-0 pr-12" />
                <Button size="icon" variant="ghost" className="absolute right-1 top-1 text-muted-foreground hover:text-foreground">
                  <Search className="h-5 w-5" />
                </Button>
              </div>
              <nav className="flex flex-col gap-5 text-lg font-semibold">
                <Link to="/" className="hover:text-primary transition-colors">Home</Link>
                <Link to="/Experiences" className="hover:text-primary transition-colors">Experiences</Link>
                <Link to="/GiftFinder" className="flex items-center gap-2 text-primary">
                  <Sparkles className="h-5 w-5" /> Gift Finder
                </Link>
                <div className="h-px bg-border my-2" />
                <a href="#" className="hover:text-primary transition-colors">Christmas Gifts</a>
                <a href="#" className="hover:text-primary transition-colors">Cyber Week Deals</a>
                <a href="#" className="hover:text-primary transition-colors">Birthday Gifts</a>
                <a href="#" className="hover:text-primary transition-colors">Gift Cards</a>
                <div className="h-px bg-border my-2" />
                <a href="#" className="flex items-center gap-2 hover:text-primary transition-colors">
                  <HelpCircle className="h-5 w-5 text-muted-foreground" /> Help
                </a>
                <a href="#" className="flex items-center gap-2 hover:text-primary transition-colors">
                  <Gift className="h-5 w-5 text-muted-foreground" /> Redeem a Gift
                </a>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Secondary Nav Bar */}
      <nav className="hidden sm:block bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-12 flex items-center gap-6 text-sm font-semibold overflow-x-auto whitespace-nowrap scrollbar-hide">
          <Link to="/" className="hover:text-primary transition-colors">Home</Link>
          <a href="#" className="flex items-center gap-1 hover:text-primary transition-colors group">
            Christmas Gifts <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </a>
          <a href="#" className="hover:text-primary transition-colors">Cyber Week Deals</a>
          <a href="#" className="flex items-center gap-1 hover:text-primary transition-colors group">
            Location <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </a>
          <a href="#" className="hover:text-primary transition-colors">Birthday Gifts</a>
          <Link to="/Experiences" className="flex items-center gap-1 hover:text-primary transition-colors group">
            Experience Type <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
          <a href="#" className="flex items-center gap-1 hover:text-primary transition-colors group">
            Gift Ideas <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </a>
          <a href="#" className="flex items-center gap-1.5 hover:text-primary transition-colors">
            <Gift className="h-4 w-4" /> Gift Cards
          </a>
          <a href="#" className="hover:text-primary transition-colors">Gift Collections</a>
          <a href="#" className="hover:text-primary transition-colors">Corporate</a>
          
          <Link to="/GiftFinder" className="ml-auto flex items-center gap-1.5 text-primary bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 transition-all hover:scale-105 active:scale-95">
            <Sparkles className="h-4 w-4" /> Gift Finder
          </Link>
        </div>
      </nav>
    </header>
  );
}