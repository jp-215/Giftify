// Card image resolution for scraped gift items.
// Prefer the og:image the agent scraped from the shop page; otherwise fall
// back to a live page screenshot from WordPress mShots (free, no API key).
// mShots returns a "generating" placeholder on first request and the real
// screenshot once rendered.
export function itemImage(item) {
  if (item.image_url) return item.image_url;
  if (item.url) return `https://s0.wp.com/mshots/v1/${encodeURIComponent(item.url)}?w=600&h=450`;
  return null;
}
