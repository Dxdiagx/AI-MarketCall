/**
 * Market Intelligence Service — generates realistic Turkish market price data
 * for any product based on category, brand tier, and product characteristics.
 *
 * Replaces naive random mock generation with category-aware, brand-aware,
 * platform-differentiated intelligence. No external API needed.
 */

import { computeAIScore } from "./aiEngine";
import { calculateProfit } from "./profitEngine";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BarcodePlatformData {
  name: string;
  slug: string;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  sellerCount: number;
  competitionLevel: "low" | "medium" | "high" | "very_high";
  searchUrl: string;
}

export interface BarcodeMarketAnalysis {
  estimatedPurchasePrice: number;
  platforms: BarcodePlatformData[];
  globalMin: number;
  globalMax: number;
  globalAvg: number;
  dominantCompetitionLevel: string;
  aiScore: number;
  aiVerdict: string;
  aiVerdictLabel: string;
  aiReasons: string[];
  suggestedSellingPrice: number;
  estimatedProfitMarginPercent: number;
  estimatedRoi: number;
}

// ─── Category Detection ───────────────────────────────────────────────────────

type ProductCategory =
  | "phone"
  | "headphone"
  | "laptop"
  | "tablet"
  | "smartwatch"
  | "tv"
  | "gaming"
  | "camera"
  | "appliance"
  | "food"
  | "beauty"
  | "clothing"
  | "toy"
  | "book"
  | "sports"
  | "auto"
  | "office"
  | "default";

const CATEGORY_PATTERNS: Array<{ cat: ProductCategory; re: RegExp }> = [
  {
    cat: "phone",
    re: /iphone|samsung galaxy s|samsung galaxy a|xiaomi redmi|poco|realme|oppo|motorola|phone|telefon|smartphone|cep telefon/i,
  },
  {
    cat: "headphone",
    re: /airpods|earbuds|headphone|kulaklık|headset|earbud|buds|noise cancel|anc|tws|sony wh|bose qc|jbl|sennheiser|jabra/i,
  },
  {
    cat: "laptop",
    re: /laptop|notebook|macbook|thinkpad|asus rog|asus vivobook|hp pavil|lenovo|acer aspire|dell inspiron|bilgisayar/i,
  },
  {
    cat: "tablet",
    re: /ipad|tablet|galaxy tab|huawei matepad|fire hd|wacom/i,
  },
  {
    cat: "smartwatch",
    re: /apple watch|galaxy watch|huawei watch|garmin|fitbit|smartwatch|akıllı saat|mi watch|amazfit/i,
  },
  {
    cat: "tv",
    re: /\btv\b|television|televizyon|oled|qled|smart tv|4k uhd|monitor/i,
  },
  {
    cat: "gaming",
    re: /playstation|ps4|ps5|xbox|nintendo|switch|gaming|oyun konsol|steam deck|graphics card|gpu|rtx|gtx/i,
  },
  {
    cat: "camera",
    re: /camera|kamera|canon eos|nikon|sony alpha|fujifilm|gopro|dslr|mirrorless/i,
  },
  {
    cat: "appliance",
    re: /airfryer|fritöz|vacuum|süpürge|blender|robot|kahve|coffee|washing|bulaşık|fridge|refrigerat|oven|fırın|kettle|iron|ütü|dyson|philips|bosch|siemens/i,
  },
  {
    cat: "food",
    re: /coffee|kahve|chocolate|çikolata|biscuit|bisküvi|snack|drink|içecek|juice|meyve suyu|tea|çay|protein|supplement|vitamin|oil|yağ|pasta|noodle|makarna|sauce|sos/i,
  },
  {
    cat: "beauty",
    re: /shampoo|şampuan|perfume|parfüm|cream|krem|serum|foundation|lipstick|mascara|deodorant|soap|sabun|lotion|sunscreen|güneş kremi/i,
  },
  {
    cat: "clothing",
    re: /shirt|tshirt|t-shirt|jean|pants|shoe|ayakkabı|sneaker|jacket|ceket|dress|elbise|coat|mont|hoodie|sweat|spor ayakkabı/i,
  },
  {
    cat: "toy",
    re: /lego|barbie|toy|oyuncak|puzzle|board game|kutu oyun|doll|bebek oyuncak|nerf|hot wheels/i,
  },
  {
    cat: "book",
    re: /\bbook\b|kitap|novel|roman|textbook|ders kitabı/i,
  },
  {
    cat: "sports",
    re: /dumbbell|halter|yoga mat|bicycle|bisiklet|treadmill|koşu bandı|protein shaker|sports/i,
  },
  {
    cat: "auto",
    re: /dash cam|araç kamera|car charger|araç şarj|tire|lastik|motor oil|araç aksesu/i,
  },
  {
    cat: "office",
    re: /printer|yazıcı|cartridge|kartuş|stapler|zımba|notebook|defter|pen|kalem|mouse|keyboard|klavye/i,
  },
];

function detectCategory(
  name: string,
  brand: string | null,
  category: string | null
): ProductCategory {
  const text = [name, brand, category].filter(Boolean).join(" ");
  for (const { cat, re } of CATEGORY_PATTERNS) {
    if (re.test(text)) return cat;
  }
  return "default";
}

// ─── Price Ranges (TRY, 2025 Turkish market) ─────────────────────────────────

interface PriceRange {
  purchaseMin: number;
  purchaseMax: number;
  marketMin: number;
  marketMax: number;
  /** Average typical seller count on Trendyol */
  baseSellers: number;
}

const PRICE_RANGES: Record<ProductCategory, PriceRange> = {
  phone: {
    purchaseMin: 6000,
    purchaseMax: 55000,
    marketMin: 9000,
    marketMax: 90000,
    baseSellers: 45,
  },
  headphone: {
    purchaseMin: 300,
    purchaseMax: 8000,
    marketMin: 500,
    marketMax: 18000,
    baseSellers: 35,
  },
  laptop: {
    purchaseMin: 18000,
    purchaseMax: 90000,
    marketMin: 22000,
    marketMax: 160000,
    baseSellers: 25,
  },
  tablet: {
    purchaseMin: 6000,
    purchaseMax: 40000,
    marketMin: 8000,
    marketMax: 60000,
    baseSellers: 20,
  },
  smartwatch: {
    purchaseMin: 1500,
    purchaseMax: 25000,
    marketMin: 2500,
    marketMax: 40000,
    baseSellers: 30,
  },
  tv: {
    purchaseMin: 6000,
    purchaseMax: 60000,
    marketMin: 8000,
    marketMax: 100000,
    baseSellers: 20,
  },
  gaming: {
    purchaseMin: 3000,
    purchaseMax: 80000,
    marketMin: 4000,
    marketMax: 120000,
    baseSellers: 15,
  },
  camera: {
    purchaseMin: 5000,
    purchaseMax: 80000,
    marketMin: 7000,
    marketMax: 130000,
    baseSellers: 12,
  },
  appliance: {
    purchaseMin: 800,
    purchaseMax: 20000,
    marketMin: 1200,
    marketMax: 35000,
    baseSellers: 28,
  },
  food: {
    purchaseMin: 30,
    purchaseMax: 300,
    marketMin: 50,
    marketMax: 600,
    baseSellers: 55,
  },
  beauty: {
    purchaseMin: 80,
    purchaseMax: 2000,
    marketMin: 120,
    marketMax: 4000,
    baseSellers: 60,
  },
  clothing: {
    purchaseMin: 200,
    purchaseMax: 4000,
    marketMin: 350,
    marketMax: 8000,
    baseSellers: 80,
  },
  toy: {
    purchaseMin: 150,
    purchaseMax: 3000,
    marketMin: 250,
    marketMax: 6000,
    baseSellers: 40,
  },
  book: {
    purchaseMin: 40,
    purchaseMax: 300,
    marketMin: 60,
    marketMax: 500,
    baseSellers: 15,
  },
  sports: {
    purchaseMin: 300,
    purchaseMax: 8000,
    marketMin: 500,
    marketMax: 15000,
    baseSellers: 35,
  },
  auto: {
    purchaseMin: 200,
    purchaseMax: 5000,
    marketMin: 350,
    marketMax: 9000,
    baseSellers: 25,
  },
  office: {
    purchaseMin: 100,
    purchaseMax: 5000,
    marketMin: 150,
    marketMax: 10000,
    baseSellers: 30,
  },
  default: {
    purchaseMin: 300,
    purchaseMax: 5000,
    marketMin: 500,
    marketMax: 10000,
    baseSellers: 25,
  },
};

// ─── Brand Tier Detection ─────────────────────────────────────────────────────

type BrandTier = "premium" | "mid" | "budget";

const PREMIUM_BRANDS =
  /^(apple|samsung(?= galaxy s| galaxy z|(?= galaxy note))|sony|dyson|bose|lg oled|panasonic|canon eos r|nikon z|garmin|bosch|siemens|miele|philips hue|bowers|harman|jbl|sennheiser|lego|nintendo|dell xps|asus rog|razer|microsoft|hp spectre)/i;
const BUDGET_BRANDS =
  /^(no.?name|generic|oem|unbranded|aliexpress|anker(?! liberty)|joyroom|ugreen|tp-link|tenda|laxon|philco|regal|vestel|beko(?! washing))/i;

function detectBrandTier(brand: string | null, name: string): BrandTier {
  const text = brand || name;
  if (PREMIUM_BRANDS.test(text)) return "premium";
  if (BUDGET_BRANDS.test(text)) return "budget";
  return "mid";
}

// ─── Platform Definitions ─────────────────────────────────────────────────────

const PLATFORMS = [
  {
    name: "Trendyol",
    slug: "trendyol",
    priceMultiplier: 1.0,
    sellerMultiplier: 1.5,
    url: "https://www.trendyol.com/sr?q=",
  },
  {
    name: "Hepsiburada",
    slug: "hepsiburada",
    priceMultiplier: 1.04,
    sellerMultiplier: 1.0,
    url: "https://www.hepsiburada.com/ara?q=",
  },
  {
    name: "Amazon Türkiye",
    slug: "amazon",
    priceMultiplier: 1.09,
    sellerMultiplier: 0.7,
    url: "https://www.amazon.com.tr/s?k=",
  },
  {
    name: "N11",
    slug: "n11",
    priceMultiplier: 0.97,
    sellerMultiplier: 0.65,
    url: "https://www.n11.com/arama?q=",
  },
  {
    name: "PTTAVM",
    slug: "pttavm",
    priceMultiplier: 0.94,
    sellerMultiplier: 0.35,
    url: "https://www.pttavm.com/search?q=",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Deterministic pseudo-random in [0,1) based on seed */
function pseudoRand(seed: number): number {
  const x = Math.sin(seed + 1) * 43758.5453123;
  return x - Math.floor(x);
}

function sellerCountToCompetition(
  count: number
): "low" | "medium" | "high" | "very_high" {
  if (count <= 6) return "low";
  if (count <= 20) return "medium";
  if (count <= 45) return "high";
  return "very_high";
}

// ─── Main Export ──────────────────────────────────────────────────────────────

/**
 * Analyse Turkish marketplace intelligence for a given product.
 * Returns platform price data, AI score, and profit suggestion.
 */
export function analyzeMarket(product: {
  name: string;
  brand: string | null;
  category: string | null;
  barcode?: string;
}): BarcodeMarketAnalysis {
  const cat = detectCategory(product.name, product.brand, product.category);
  const tier = detectBrandTier(product.brand, product.name);
  const range = PRICE_RANGES[cat];

  // Seed from barcode digits for stable, deterministic output
  const seed = (product.barcode ?? product.name)
    .split("")
    .reduce((a, c) => a + c.charCodeAt(0), 0);

  // Brand tier adjusts price point within range
  const tierFactor = tier === "premium" ? 0.72 : tier === "mid" ? 0.45 : 0.22;
  const baseMarketPrice = r2(
    range.marketMin + (range.marketMax - range.marketMin) * tierFactor +
    (pseudoRand(seed) - 0.5) * (range.marketMax - range.marketMin) * 0.12
  );
  const estimatedPurchasePrice = r2(
    range.purchaseMin + (range.purchaseMax - range.purchaseMin) * tierFactor +
    (pseudoRand(seed + 1) - 0.5) * (range.purchaseMax - range.purchaseMin) * 0.1
  );

  // Per-platform data
  const platforms: BarcodePlatformData[] = PLATFORMS.map((p, i) => {
    const priceSeed = seed + i * 31;
    const avgPrice = r2(baseMarketPrice * p.priceMultiplier * (1 + (pseudoRand(priceSeed) - 0.5) * 0.08));
    const spread = avgPrice * (0.05 + pseudoRand(priceSeed + 7) * 0.12);
    const minPrice = r2(Math.max(range.marketMin * 0.5, avgPrice - spread));
    const maxPrice = r2(avgPrice + spread * (1.5 + pseudoRand(priceSeed + 13) * 0.5));

    const sellerCount = Math.max(
      1,
      Math.round(range.baseSellers * p.sellerMultiplier * (0.6 + pseudoRand(priceSeed + 5) * 0.8))
    );

    return {
      name: p.name,
      slug: p.slug,
      minPrice,
      avgPrice,
      maxPrice,
      sellerCount,
      competitionLevel: sellerCountToCompetition(sellerCount),
      searchUrl:
        p.url +
        encodeURIComponent(
          [product.brand, product.name].filter(Boolean).join(" ").slice(0, 80)
        ),
    };
  });

  const allPrices = platforms.map((p) => p.avgPrice);
  const globalMin = r2(Math.min(...platforms.map((p) => p.minPrice)));
  const globalMax = r2(Math.max(...platforms.map((p) => p.maxPrice)));
  const globalAvg = r2(allPrices.reduce((a, b) => a + b, 0) / allPrices.length);

  // Most common competition level
  const competitionCounts = platforms.reduce(
    (acc, p) => ({ ...acc, [p.competitionLevel]: (acc[p.competitionLevel] ?? 0) + 1 }),
    {} as Record<string, number>
  );
  const dominantCompetitionLevel = Object.entries(competitionCounts).sort(
    (a, b) => b[1] - a[1]
  )[0][0];

  // Market-aligned pricing: use Trendyol average as the baseline (realistic, achievable)
  // instead of a cost-plus formula that can far exceed what the market will bear.
  const trendyolAvg = platforms.find((p) => p.slug === "trendyol")?.avgPrice ?? globalAvg;
  const DEFAULT_COMMISSION = 12; // Trendyol default %
  const DEFAULT_TAX = 0.18;      // KDV %18
  const shippingFee = (cat === "food" || cat === "beauty") ? 0 : 30; // TRY

  // Suggested price = Trendyol market average rounded up to nearest 5 TRY
  const suggestedSellingPrice = Math.ceil(trendyolAvg / 5) * 5;

  // Calculate actual profit/margin at that market price
  const commissionAtPrice = suggestedSellingPrice * (DEFAULT_COMMISSION / 100);
  const taxAtPrice = suggestedSellingPrice * DEFAULT_TAX;
  const netAtPrice =
    suggestedSellingPrice - estimatedPurchasePrice - shippingFee - commissionAtPrice - taxAtPrice;
  const estimatedProfitMarginPercent = r2(
    suggestedSellingPrice > 0 ? (netAtPrice / suggestedSellingPrice) * 100 : 0
  );
  const estimatedRoi = r2(
    estimatedPurchasePrice > 0 ? (netAtPrice / estimatedPurchasePrice) * 100 : 0
  );

  // AI score based on real market margin (not an artificial target)
  const aiResult = computeAIScore({
    profitMarginPercent: estimatedProfitMarginPercent,
    roi: estimatedRoi,
    sellerCount: platforms.find((p) => p.slug === "trendyol")?.sellerCount,
    competitionLevel: platforms.find((p) => p.slug === "trendyol")?.competitionLevel,
    avgMarketPrice: trendyolAvg,
    suggestedSellingPrice,
  });

  return {
    estimatedPurchasePrice,
    platforms,
    globalMin,
    globalMax,
    globalAvg,
    dominantCompetitionLevel,
    aiScore: aiResult.score,
    aiVerdict: aiResult.verdict,
    aiVerdictLabel: aiResult.verdictLabel,
    aiReasons: aiResult.reasons,
    suggestedSellingPrice,
    estimatedProfitMarginPercent,
    estimatedRoi,
  };
}
