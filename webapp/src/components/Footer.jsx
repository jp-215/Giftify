import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 flex flex-col sm:flex-row items-start justify-between gap-8">
        <div className="space-y-3 max-w-sm">
          <Link to="/" className="inline-flex items-center">
            <img
              src={LOGO}
              alt="Giftory"
              onError={(e) => { e.target.style.display = "none"; e.target.nextElementSibling.style.display = "inline"; }}
              className="h-9 w-auto object-contain"
            />
            <span className="font-bold text-2xl" style={{ display: "none" }}>Giftory</span>
          </Link>
          <p className="text-sm opacity-90 leading-relaxed">
            Gift intelligence from your conversations. The engine profiles what people love
            from iMessage and matches them with gifts scraped from independent shops.
          </p>
          <p className="flex items-center gap-2 text-sm opacity-90">
            <ShieldCheck className="h-4 w-4" /> Conversations are analyzed privately and never sold.
          </p>
        </div>
        <nav className="flex flex-col gap-2 text-sm">
          <p className="font-bold mb-1">Explore</p>
          <Link to="/" className="opacity-90 hover:opacity-100 hover:underline">Home</Link>
          <Link to="/Experiences" className="opacity-90 hover:opacity-100 hover:underline">Experiences</Link>
          <Link to="/Trends" className="opacity-90 hover:opacity-100 hover:underline">Trends</Link>
          <Link to="/GiftFinder" className="opacity-90 hover:opacity-100 hover:underline">Gift Finder</Link>
        </nav>
      </div>
      <div className="border-t border-primary-foreground/20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-5 text-sm opacity-90 text-center">&copy; 2026 Giftify &middot; a hackathon build</div>
      </div>
    </footer>
  );
}
