/**
 * Barcode Lookup Route
 * POST /barcode/lookup — live multi-provider barcode lookup + Turkish market analysis
 */
import { Router } from "express";
import { LookupBarcodeBody } from "@workspace/api-zod";
import { lookupBarcode } from "../services/barcodeService";
import { analyzeMarket } from "../services/marketIntelligenceService";
import { db, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import pino from "pino";

const router = Router();
const logger = pino({ name: "barcode-route" });

/** Turkish GS1 country prefix — no free international API covers these */
function isTurkishBarcode(barcode: string): boolean {
  return /^869/.test(barcode);
}

/** Save or retrieve product from DB */
async function upsertProduct(opts: {
  name: string;
  barcode: string;
  brand: string | null;
  model: string | null;
  category: string | null;
  imageUrl: string | null;
  description: string | null;
}): Promise<number | null> {
  try {
    const [existing] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.barcode, opts.barcode))
      .limit(1);

    if (existing) return existing.id;

    const [saved] = await db
      .insert(productsTable)
      .values(opts)
      .returning({ id: productsTable.id });
    return saved?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * POST /barcode/lookup
 *
 * Two modes:
 *  A) Normal mode (productName not provided):
 *     Query provider chain (UPCitemDB → OpenFoodFacts → OpenBeautyFacts → Barcode.Monster)
 *     If Turkish barcode (869 prefix) and nothing found → return hint "turkish_product"
 *  B) Manual override mode (productName provided):
 *     Skip provider chain. Use given name for market intelligence directly.
 *     Useful for Turkish products not in international databases.
 */
router.post("/barcode/lookup", async (req, res) => {
  const parsed = LookupBarcodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Geçersiz barkod formatı" });
    return;
  }

  const { barcode, productName } = parsed.data;
  logger.info({ barcode, hasProductName: !!productName }, "Barcode lookup started");

  try {
    // ── Mode B: Manual name override ──────────────────────────────────────────
    if (productName && productName.trim().length > 0) {
      const name = productName.trim();
      logger.info({ barcode, name }, "Manual product name override");

      const marketAnalysis = analyzeMarket({ name, brand: null, category: null, barcode });
      const savedProductId = await upsertProduct({
        name,
        barcode,
        brand: null,
        model: null,
        category: null,
        imageUrl: null,
        description: null,
      });

      res.json({
        found: true,
        source: "manual",
        hint: null,
        product: {
          name,
          normalizedName: name,
          brand: null,
          model: null,
          category: null,
          imageUrl: null,
          description: null,
          barcode,
        },
        marketAnalysis: {
          estimatedPurchasePrice: marketAnalysis.estimatedPurchasePrice,
          platforms: marketAnalysis.platforms,
          globalMin: marketAnalysis.globalMin,
          globalMax: marketAnalysis.globalMax,
          globalAvg: marketAnalysis.globalAvg,
          dominantCompetitionLevel: marketAnalysis.dominantCompetitionLevel,
          aiScore: marketAnalysis.aiScore,
          aiVerdict: marketAnalysis.aiVerdict,
          aiVerdictLabel: marketAnalysis.aiVerdictLabel,
          aiReasons: marketAnalysis.aiReasons,
          suggestedSellingPrice: marketAnalysis.suggestedSellingPrice,
          estimatedProfitMarginPercent: marketAnalysis.estimatedProfitMarginPercent,
          estimatedRoi: marketAnalysis.estimatedRoi,
        },
        savedProductId,
      });
      return;
    }

    // ── Mode A: Live provider lookup ──────────────────────────────────────────
    const turkish = isTurkishBarcode(barcode);
    const barcodeProduct = await lookupBarcode(barcode);

    if (!barcodeProduct) {
      logger.info({ barcode, turkish }, "Barcode not found in any provider");
      res.json({
        found: false,
        source: turkish ? "turkish_no_data" : "not_found",
        hint: turkish ? "turkish_product" : null,
        product: null,
        marketAnalysis: null,
        savedProductId: null,
      });
      return;
    }

    logger.info({ barcode, source: barcodeProduct.source, name: barcodeProduct.name }, "Barcode found");

    const marketAnalysis = analyzeMarket({
      name: barcodeProduct.normalizedName,
      brand: barcodeProduct.brand,
      category: barcodeProduct.category,
      barcode,
    });

    const savedProductId = await upsertProduct({
      name: barcodeProduct.normalizedName,
      barcode,
      brand: barcodeProduct.brand,
      model: barcodeProduct.model,
      category: barcodeProduct.category,
      imageUrl: barcodeProduct.imageUrl,
      description: barcodeProduct.description,
    });

    res.json({
      found: true,
      source: barcodeProduct.source,
      hint: null,
      product: {
        name: barcodeProduct.name,
        normalizedName: barcodeProduct.normalizedName,
        brand: barcodeProduct.brand,
        model: barcodeProduct.model,
        category: barcodeProduct.category,
        imageUrl: barcodeProduct.imageUrl,
        description: barcodeProduct.description,
        barcode,
      },
      marketAnalysis: {
        estimatedPurchasePrice: marketAnalysis.estimatedPurchasePrice,
        platforms: marketAnalysis.platforms,
        globalMin: marketAnalysis.globalMin,
        globalMax: marketAnalysis.globalMax,
        globalAvg: marketAnalysis.globalAvg,
        dominantCompetitionLevel: marketAnalysis.dominantCompetitionLevel,
        aiScore: marketAnalysis.aiScore,
        aiVerdict: marketAnalysis.aiVerdict,
        aiVerdictLabel: marketAnalysis.aiVerdictLabel,
        aiReasons: marketAnalysis.aiReasons,
        suggestedSellingPrice: marketAnalysis.suggestedSellingPrice,
        estimatedProfitMarginPercent: marketAnalysis.estimatedProfitMarginPercent,
        estimatedRoi: marketAnalysis.estimatedRoi,
      },
      savedProductId,
    });
  } catch (err) {
    logger.error({ err, barcode }, "Barcode lookup failed");
    res.status(500).json({ error: "Barkod sorgusu sırasında hata oluştu" });
  }
});

export default router;
