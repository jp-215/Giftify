import { Link } from "@tanstack/react-router";
import { Mail, Phone, Star, Facebook, Instagram, Twitter, Gift } from "lucide-react";

const LOGO = "https://media.base44.com/images/public/6b147be044208ac385d3f5c0/d66e92cdbfe405c901ebc7517b1522e9_www_giftory_com_giftory-logo_bf61779a.svg";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2 space-y-4">
          <Link to="/" className="inline-flex items-center">
            <img
              src={LOGO}
              alt="Giftory"
              onError={(e) => { e.target.style.display = "none"; e.target.nextElementSibling.style.display = "inline"; }}
              className="h-9 w-auto object-contain"
            />
            <span className="font-bold text-2xl" style={{ display: "none" }}>Giftory</span>
          </Link>
          <a href="#" className="flex items-center gap-2 text-sm hover:opacity-80"><Mail className="h-4 w-4" />Contact Us</a>
          <a href="tel:2027190385" className="flex items-center gap-2 text-sm hover:opacity-80"><Phone className="h-4 w-4" />(202) 719-0385</a>
          <div className="flex gap-3">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="h-9 w-9 rounded-full bg-primary-foreground/15 flex items-center justify-center hover:bg-primary-foreground/30 transition-colors"><Facebook className="h-4 w-4" /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="h-9 w-9 rounded-full bg-primary-foreground/15 flex items-center justify-center hover:bg-primary-foreground/30 transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="h-9 w-9 rounded-full bg-primary-foreground/15 flex items-center justify-center hover:bg-primary-foreground/30 transition-colors"><Twitter className="h-4 w-4" /></a>
          </div>
          <a href="#" className="inline-flex items-center gap-2 bg-primary-foreground text-primary font-semibold rounded-full px-5 py-2 text-sm hover:scale-105 transition-transform"><Gift className="h-4 w-4" />Received a Gift?</a>
          <div className="flex items-center gap-2 text-sm">
            <div className="flex">{[...Array(4)].map((_, i) => <Star key={i} className="h-4 w-4 fill-primary-foreground" />)}</div>
            <span>TrustScore <strong>4.2</strong> &middot; 1,491 reviews</span>
          </div>
        </div>

        <div>
          <p className="font-bold mb-3">Gift Ideas</p>
          <ul className="space-y-2 text-sm opacity-90">
            <li><a href="#" className="hover:underline">Giftory Gift Cards</a></li>
            <li><a href="#" className="hover:underline">Birthday Gifts</a></li>
            <li><a href="#" className="hover:underline">Wedding Gifts</a></li>
            <li><a href="#" className="hover:underline">Anniversary Gifts</a></li>
            <li><a href="#" className="hover:underline">Graduation Gifts</a></li>
            <li><a href="#" className="hover:underline">Gifts For Couples</a></li>
            <li><a href="#" className="hover:underline">Gifts For Him</a></li>
            <li><a href="#" className="hover:underline">Gifts for Her</a></li>
            <li><a href="#" className="hover:underline">Gifts for Kids</a></li>
            <li><a href="#" className="hover:underline">Christmas Gifts</a></li>
            <li><a href="#" className="hover:underline">Last Minute Gifts</a></li>
          </ul>
        </div>
        <div>
          <p className="font-bold mb-3">Shop by Experience</p>
          <ul className="space-y-2 text-sm opacity-90">
            <li><a href="#" className="hover:underline">Cooking Classes</a></li>
            <li><a href="#" className="hover:underline">Hotel Getaways</a></li>
            <li><a href="#" className="hover:underline">Dining &amp; Scenic Cruises</a></li>
            <li><a href="#" className="hover:underline">Food &amp; Drink</a></li>
            <li><a href="#" className="hover:underline">Entertainment &amp; Culture</a></li>
            <li><a href="#" className="hover:underline">Tours &amp; Sightseeing</a></li>
            <li><a href="#" className="hover:underline">Driving</a></li>
            <li><a href="#" className="hover:underline">Flying</a></li>
            <li><a href="#" className="hover:underline">Beauty &amp; Wellness</a></li>
            <li><Link to="/Experiences" className="hover:underline">Shop All Experiences</Link></li>
            <li><a href="#" className="hover:underline">New Experiences</a></li>
          </ul>
        </div>
        <div>
          <p className="font-bold mb-3">Shop by Location</p>
          <ul className="space-y-2 text-sm opacity-90">
            <li><a href="#" className="hover:underline">New York City</a></li>
            <li><a href="#" className="hover:underline">Los Angeles</a></li>
            <li><a href="#" className="hover:underline">Chicago</a></li>
            <li><a href="#" className="hover:underline">Miami</a></li>
            <li><a href="#" className="hover:underline">San Diego</a></li>
            <li><a href="#" className="hover:underline">Philadelphia</a></li>
            <li><a href="#" className="hover:underline">Houston</a></li>
            <li><a href="#" className="hover:underline">Washington DC</a></li>
            <li><a href="#" className="hover:underline">Shop by State</a></li>
            <li><a href="#" className="hover:underline">Shop by City</a></li>
            <li><a href="#" className="hover:underline">Shop by Category</a></li>
          </ul>
        </div>
        <div>
          <p className="font-bold mb-3">Company Info</p>
          <ul className="space-y-2 text-sm opacity-90">
            <li><a href="#" className="hover:underline">Help &amp; Support</a></li>
            <li><a href="#" className="hover:underline">About Us</a></li>
            <li><a href="#" className="hover:underline">Work With Us</a></li>
            <li><a href="#" className="hover:underline">Giftory Price Promise</a></li>
            <li><a href="#" className="hover:underline">Privacy Policy</a></li>
            <li><a href="#" className="hover:underline">Terms &amp; Conditions</a></li>
            <li><a href="#" className="hover:underline">Do not sell my data</a></li>
            <li><a href="#" className="hover:underline">Customer Data Request</a></li>
            <li><a href="#" className="hover:underline">Corporate</a></li>
            <li><a href="#" className="hover:underline">Blog</a></li>
            <li><Link to="/GiftFinder" className="hover:underline">Gift Finder</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-5 text-sm opacity-90 text-center">&copy; 2026 Giftory, Inc. All rights reserved</div>
      </div>
    </footer>
  );
}