// Content-based filtering engine for Giftory.
// Three signal sources feed the profile:
//   1. Personality  — extracted from the iMessage conversation text
//   2. Interests    — generated from the detected personality traits
//   3. Content/vibe — each experience's own content (title, vibe, location)
// Each experience is scored by content overlap with the profile, then ranked.
// Swap `analyzeConversation` for your real extraction engine later: keep the
// returned shape { traits, interests, contentVibes, dimensions } and the rest
// of the pipeline keeps working unchanged.

const TRAITS = [
  { trait: "Loves cooking", dim: "foodie", weight: 1,
    keywords: ["cook", "pasta", "chef", "bake", "recipe", "kitchen", "culinary", "foodie", "baking", "grill"],
    interests: ["cooking classes", "food & drink", "culinary experiences"],
    vibes: ["foodie", "hands-on", "creative"] },
  { trait: "Enjoys a good drink", dim: "social", weight: 1,
    keywords: ["wine", "cocktail", "drink", "bar", "mimosa", "brunch", "beer", "whiskey", "mixology", "sommelier"],
    interests: ["cocktail making", "wine tasting", "food & drink"],
    vibes: ["social", "playful", "foodie"] },
  { trait: "Cinephile", dim: "cozy", weight: 1,
    keywords: ["movie", "film", "cinema", "popcorn", "netflix", "theater", "flick"],
    interests: ["movie night", "entertainment"],
    vibes: ["cozy", "casual"] },
  { trait: "Needs for speed", dim: "thrilling", weight: 1.2,
    keywords: ["car", "drive", "race", "speed", "fast", "supercar", "track", "racing", "adrenaline"],
    interests: ["driving experiences", "supercar racing", "adventure"],
    vibes: ["thrilling", "adrenaline", "speed"] },
  { trait: "Craves cozy escapes", dim: "cozy", weight: 1,
    keywords: ["cabin", "cozy", "nature", "hike", "camp", "weekend", "woods", "fireplace", "retreat", "getaway"],
    interests: ["hotel getaways", "cabin stays", "nature tours"],
    vibes: ["cozy", "outdoorsy", "getaway"] },
  { trait: "Romantic at heart", dim: "romantic", weight: 1.1,
    keywords: ["date", "love", "romantic", "anniversary", "babe", "sweetheart", "valentine", "honeymoon", "couple"],
    interests: ["date nights", "romantic dining", "couples experiences"],
    vibes: ["romantic", "elegant", "intimate"] },
  { trait: "Food adventurer", dim: "foodie", weight: 1,
    keywords: ["dinner", "restaurant", "food", "eat", "sushi", "michelin", "tasting", "gourmet", "fine dining"],
    interests: ["fine dining", "food tours", "tasting menus"],
    vibes: ["foodie", "gourmet", "refined", "luxurious"] },
  { trait: "Social butterfly", dim: "social", weight: 1,
    keywords: ["friends", "party", "group", "fun", "birthday", "celebrate", "crowd", "gathering"],
    interests: ["group experiences", "party cruises", "social dining"],
    vibes: ["social", "playful", "celebratory"] },
  { trait: "Luxury seeker", dim: "luxury", weight: 1.2,
    keywords: ["luxury", "luxe", "fancy", "spa", "pamper", "vip", "premium", "five star"],
    interests: ["luxury getaways", "spa & wellness", "fine dining"],
    vibes: ["luxurious", "elegant", "refined"] },
  { trait: "Adventure seeker", dim: "thrilling", weight: 1.2,
    keywords: ["adventure", "extreme", "outdoor", "explore", "thrill", "climb", "skydive", "fly", "adrenaline"],
    interests: ["flying experiences", "adventure tours", "driving"],
    vibes: ["thrilling", "adventurous", "outdoorsy"] },
  { trait: "Water & scenic lover", dim: "scenic", weight: 1,
    keywords: ["cruise", "sail", "boat", "ocean", "water", "scenic", "sunset", "harbor", "yacht"],
    interests: ["scenic cruises", "sailing", "dinner cruises"],
    vibes: ["scenic", "elegant", "celebratory"] },
];

// Maps a personality dimension to the content keywords used to match experience content.
const DIM_VIBES = {
  foodie: ["foodie", "culinary", "hands-on", "gourmet", "cooking", "dining", "tasting"],
  social: ["social", "playful", "celebratory", "group", "party"],
  cozy: ["cozy", "casual", "outdoorsy", "getaway", "cabin"],
  thrilling: ["thrilling", "adrenaline", "speed", "adventurous", "racing", "driving", "flying"],
  romantic: ["romantic", "elegant", "intimate", "date", "couples"],
  luxury: ["luxurious", "elegant", "refined", "premium", "spa", "gourmet"],
  scenic: ["scenic", "elegant", "celebratory", "cruise", "sailing"],
};

// Stage 1: Personality extraction from raw conversation text.
// Replace this with your real extraction engine; return the same shape.
export function analyzeConversation(text) {
  const lower = (text || "").toLowerCase();
  const hits = TRAITS.map((t) => {
    const count = t.keywords.reduce((acc, k) => acc + Math.max(0, lower.split(k).length - 1), 0);
    return { ...t, count };
  }).filter((t) => t.count > 0);

  const detected =
    hits.length > 0
      ? hits
      : [
          { trait: "Open to anything", dim: "social", count: 1, interests: ["unique experiences"], vibes: ["social", "playful"] },
          { trait: "Enjoys quality time", dim: "romantic", count: 1, interests: ["experiences for two"], vibes: ["romantic", "intimate"] },
        ];

  const dimensions = {};
  detected.forEach((d) => {
    dimensions[d.dim] = (dimensions[d.dim] || 0) + d.count * (d.weight || 1);
  });

  return {
    traits: detected.map((d) => d.trait),
    interests: [...new Set(detected.flatMap((d) => d.interests))],
    contentVibes: [...new Set(detected.flatMap((d) => d.vibes))],
    dimensions,
  };
}

// Stage 2: Score one experience against the profile by content overlap.
export function scoreExperience(exp, profile) {
  if (!exp) return { score: 0, reasons: [] };
  const expVibes = (exp.vibe || "").toLowerCase();
  const expTitle = (exp.title || "").toLowerCase();
  const reasons = [];
  let score = 50;

  // 1. Content vibe overlap (strongest signal).
  profile.contentVibes.forEach((v) => {
    if (expVibes.includes(v)) {
      score += 16;
      reasons.push(`Matches the "${v}" vibe`);
    }
  });

  // 2. Dimension-driven content match.
  Object.entries(profile.dimensions).forEach(([dim, weight]) => {
    const dimVibes = DIM_VIBES[dim] || [];
    const hit = dimVibes.some((v) => expVibes.includes(v) || expTitle.includes(v));
    if (hit) {
      score += Math.round(6 * Math.min(weight, 2));
      reasons.push(`Fits the ${dim} personality`);
    }
  });

  // 3. Interest keyword overlap with the title.
  profile.interests.forEach((i) => {
    const tokens = i.split(/\s+/).filter((t) => t.length > 3);
    const hit = tokens.some((t) => expTitle.includes(t));
    if (hit) {
      score += 10;
      reasons.push(`Aligns with interest in ${i}`);
    }
  });

  // 4. Quality boosts.
  const rating = exp.rating || 4;
  score += Math.round((rating - 4) * 5);
  if ((exp.reviews_count || 0) > 500) score += 4;

  score = Math.min(99, Math.max(41, Math.round(score)));
  return { score, reasons: reasons.slice(0, 3) };
}

// Stage 3: Build the profile and rank all experiences by content similarity.
export function recommend(conversation, experiences) {
  const profile = analyzeConversation(conversation);
  const results = experiences
    .map((e) => ({ ...e, ...scoreExperience(e, profile) }))
    .sort((a, b) => b.score - a.score);
  return { profile, results };
}

// ── Intelligence-based ranking ─────────────────────────────────────────
// Ranks the catalog against the contact's STORED intelligence (Claude-built
// interests with confidence, personality, profile gift ideas) instead of
// keyword-matching pasted text. Optional extra text adds hints on top.

const STOPWORDS = new Set(["and", "the", "for", "with", "gifts", "gift", "ideas", "etc", "misc"]);

function tokens(text) {
  return (text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

function overlap(aTokens, bText) {
  const b = (bText || "").toLowerCase();
  return aTokens.filter((t) => b.includes(t));
}

// Score one catalog item against stored intelligence.
export function scoreWithIntelligence(item, intel, extraProfile) {
  const itemText = `${item.topic} ${item.title} ${item.summary}`;
  const reasons = [];
  let score = 35;

  // 1. Interest match, weighted by the profiler's confidence (strongest signal).
  let bestInterest = 0;
  for (const interest of intel.interests || []) {
    const hits = overlap(tokens(interest.topic), itemText);
    if (hits.length > 0) {
      const strength = interest.confidence * (hits.length > 1 ? 1 : 0.8);
      if (strength > bestInterest) bestInterest = strength;
      reasons.push(`Matches their interest in ${interest.topic} (${Math.round(interest.confidence * 100)}% confidence)`);
    }
  }
  score += Math.round(bestInterest * 45);

  // 2. Overlap with the profile's own gift ideas.
  const ideaHits = overlap(tokens((intel.gift_ideas || []).join(" ")), itemText);
  if (ideaHits.length > 0) {
    score += Math.min(12, ideaHits.length * 4);
    reasons.push(`Echoes profile gift ideas (${[...new Set(ideaHits)].slice(0, 3).join(", ")})`);
  }

  // 3. Trend bonus: items the scout flagged as currently trending.
  if (/trend|tiktok|instagram/i.test(`${item.summary} ${item.source}`)) {
    score += 5;
    reasons.push("Reflects a current social trend");
  }

  // 4. Optional extra hints typed by the gifter.
  if (extraProfile) {
    const vibeHits = (extraProfile.contentVibes || []).filter((v) => itemText.toLowerCase().includes(v));
    if (vibeHits.length > 0) {
      score += Math.min(10, vibeHits.length * 5);
      reasons.push(`Fits your hint: ${vibeHits.join(", ")}`);
    }
  }

  score = Math.min(99, Math.max(30, score));
  return { score, reasons: [...new Set(reasons)].slice(0, 3) };
}

// Rank a contact's catalog by their stored intelligence; extraText optional.
export function recommendFromIntelligence(intel, items, extraText) {
  const extraProfile = extraText && extraText.trim().length > 2 ? analyzeConversation(extraText) : null;
  const results = items
    .map((e) => ({ ...e, ...scoreWithIntelligence(e, intel, extraProfile) }))
    .sort((a, b) => b.score - a.score);
  return { results, extraProfile };
}