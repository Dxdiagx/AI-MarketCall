/**
 * Barcode Service — multi-provider live lookup with automatic fallback.
 *
 * Provider chain (in order):
 *   1. UPCitemDB   — best for electronics, general retail (EAN/UPC)
 *   2. Open Food Facts — food & beverages
 *   3. Open Beauty Facts — cosmetics & personal care
 *   4. Barcode.Monster  — fallback general database
 *
 * No API keys required for any provider.
 */

export interface BarcodeProduct {
  name: string;
  normalizedName: string;
  brand: string | null;
  model: string | null;
  category: string | null;
  imageUrl: string | null;
  description: string | null;
  barcode: string;
  source: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Normalize raw product name to clean Turkish e-commerce format */
export function normalizeProductName(raw: string): string {
  if (!raw) return raw;
  const trimmed = raw.trim().replace(/\s+/g, " ");

  // If ALL CAPS → title-case it
  const isAllCaps = /^[A-Z0-9\s\-.,()&]+$/.test(trimmed) && /[A-Z]/.test(trimmed);
  if (isAllCaps) {
    return trimmed
      .toLowerCase()
      .replace(/(?:^|\s|[-/(])(\S)/g, (m) => m.toUpperCase());
  }

  // First char uppercase
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Clean category string from API tags like "en:beverages" → "Beverages" */
function cleanCategory(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return raw
    .replace(/^[a-z]{2}:/, "")        // strip "en:" prefix
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || null;
}

/** Safe fetch with timeout */
async function fetchJSON(url: string, timeoutMs = 6000): Promise<unknown | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "MarketMindAI/2.0 (barcode-lookup)",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ─── Provider 1: UPCitemDB ─────────────────────────────────────────────────────

async function tryUPCitemDB(barcode: string): Promise<BarcodeProduct | null> {
  const data = await fetchJSON(
    `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(barcode)}`
  ) as Record<string, unknown> | null;

  if (!data || (data.code as string) !== "OK") return null;
  const items = data.items as Array<Record<string, unknown>> | undefined;
  if (!items?.length) return null;

  const item = items[0];
  const title = (item.title as string | undefined)?.trim();
  if (!title) return null;

  return {
    name: title,
    normalizedName: normalizeProductName(title),
    brand: (item.brand as string | null) || null,
    model: (item.model as string | null) || null,
    category: cleanCategory(item.category as string | null),
    imageUrl: ((item.images as string[] | undefined)?.[0]) ?? null,
    description: (item.description as string | null) || null,
    barcode,
    source: "upcitemdb",
  };
}

// ─── Provider 2: Open Food Facts ───────────────────────────────────────────────

async function tryOpenFoodFacts(barcode: string): Promise<BarcodeProduct | null> {
  const data = await fetchJSON(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json` +
    `?fields=product_name,brands,categories_tags,image_url,generic_name,quantity`
  ) as Record<string, unknown> | null;

  if (!data || (data.status as number) !== 1) return null;
  const p = data.product as Record<string, unknown> | undefined;
  const name = (p?.product_name as string | undefined)?.trim();
  if (!name) return null;

  const brandsRaw = (p?.brands as string | undefined)?.split(",")[0]?.trim() || null;
  const catTag = (p?.categories_tags as string[] | undefined)?.[0] || null;
  const quantity = (p?.quantity as string | undefined) || null;
  const fullName = quantity ? `${name} ${quantity}` : name;

  return {
    name: fullName,
    normalizedName: normalizeProductName(fullName),
    brand: brandsRaw,
    model: null,
    category: cleanCategory(catTag) ? `Gıda > ${cleanCategory(catTag)}` : "Gıda",
    imageUrl: (p?.image_url as string | null) || null,
    description: (p?.generic_name as string | null) || null,
    barcode,
    source: "openfoodfacts",
  };
}

// ─── Provider 3: Open Beauty Facts ────────────────────────────────────────────

async function tryOpenBeautyFacts(barcode: string): Promise<BarcodeProduct | null> {
  const data = await fetchJSON(
    `https://world.openbeautyfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json` +
    `?fields=product_name,brands,categories_tags,image_url`
  ) as Record<string, unknown> | null;

  if (!data || (data.status as number) !== 1) return null;
  const p = data.product as Record<string, unknown> | undefined;
  const name = (p?.product_name as string | undefined)?.trim();
  if (!name) return null;

  const catTag = (p?.categories_tags as string[] | undefined)?.[0] || null;
  const brand = (p?.brands as string | undefined)?.split(",")[0]?.trim() || null;

  return {
    name,
    normalizedName: normalizeProductName(name),
    brand,
    model: null,
    category: cleanCategory(catTag)
      ? `Kişisel Bakım > ${cleanCategory(catTag)}`
      : "Kişisel Bakım",
    imageUrl: (p?.image_url as string | null) || null,
    description: null,
    barcode,
    source: "openbeautyfacts",
  };
}

// ─── Provider 4: Barcode.Monster ─────────────────────────────────────────────

async function tryBarcodeMonster(barcode: string): Promise<BarcodeProduct | null> {
  const data = await fetchJSON(
    `https://barcode.monster/api/${encodeURIComponent(barcode)}`
  ) as Record<string, unknown> | null;

  const description = (data?.description as string | undefined)?.trim();
  if (!description) return null;

  return {
    name: description,
    normalizedName: normalizeProductName(description),
    brand: (data?.brand as string | null) || null,
    model: null,
    category: null,
    imageUrl: null,
    description,
    barcode,
    source: "barcode.monster",
  };
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Look up a barcode across multiple live providers with automatic fallback.
 * Returns the first successful result, or null if all providers fail.
 */
export async function lookupBarcode(barcode: string): Promise<BarcodeProduct | null> {
  // UPCitemDB first — best general coverage
  const upc = await tryUPCitemDB(barcode);
  if (upc) return upc;

  // Run remaining providers in parallel for speed
  const [food, beauty, monster] = await Promise.all([
    tryOpenFoodFacts(barcode),
    tryOpenBeautyFacts(barcode),
    tryBarcodeMonster(barcode),
  ]);

  return food ?? beauty ?? monster ?? null;
}
