import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, Search, Sparkles } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";

// Search box that actually searches: submits to /Experiences?q=…, which the
// Experiences route reads to pre-filter the live Atlas catalog.
function CatalogSearch({ className, inputClassName, onNavigate }) {
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    navigate({ to: "/Experiences", search: term.trim() ? { q: term.trim() } : {} });
    onNavigate?.();
  };
  return (
    <form onSubmit={submit} className={className}>
      <Input
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Search the scraped gift catalog..."
        className={inputClassName}
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 top-1 h-8 w-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-md"
      >
        <Search className="h-4 w-4" />
      </button>
    </form>
  );
}

export default function Header() {
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 w-full shadow-sm">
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

            <CatalogSearch
              className="hidden sm:flex flex-1 max-w-xl relative group"
              inputClassName="h-10 w-full rounded-full bg-background text-foreground pr-12 border-0 focus-visible:ring-2 focus-visible:ring-secondary shadow-inner transition-all"
            />
          </div>

          {/* Desktop nav: only routes that exist */}
          <nav className="hidden sm:flex items-center gap-6 text-sm font-semibold">
            <Link to="/Experiences" className="hover:text-secondary/90 transition-colors">Experiences</Link>
            <Link to="/Trends" className="hover:text-secondary/90 transition-colors">Trends</Link>
            <Link
              to="/GiftFinder"
              className="flex items-center gap-1.5 bg-primary-foreground/15 px-4 py-2 rounded-full hover:bg-primary-foreground/25 transition-all"
            >
              <Sparkles className="h-4 w-4" /> Gift Finder
            </Link>
          </nav>

          {/* Mobile menu */}
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild className="sm:hidden">
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/15">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-background text-foreground w-[300px] border-l-0">
              <CatalogSearch
                className="mt-6 mb-8 relative"
                inputClassName="h-12 rounded-xl bg-muted border-0 pr-12"
                onNavigate={() => setSheetOpen(false)}
              />
              <nav className="flex flex-col gap-5 text-lg font-semibold">
                <Link to="/" onClick={() => setSheetOpen(false)} className="hover:text-primary transition-colors">Home</Link>
                <Link to="/Experiences" onClick={() => setSheetOpen(false)} className="hover:text-primary transition-colors">Experiences</Link>
                <Link to="/Trends" onClick={() => setSheetOpen(false)} className="hover:text-primary transition-colors">Trends</Link>
                <Link to="/GiftFinder" onClick={() => setSheetOpen(false)} className="flex items-center gap-2 text-primary">
                  <Sparkles className="h-5 w-5" /> Gift Finder
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
