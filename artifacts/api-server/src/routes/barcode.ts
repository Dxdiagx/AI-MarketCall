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

/**
 * POST /barcode/lookup
 * 1. Query live barcode APIs (UPCitemDB → OpenFoodFacts → OpenBeautyFacts → Barcode.Monster)
 * 2. Generate Turkish market intelligence if product found
 * 3. Optionally cache product in DB for future reference
 */
router.post("/barcode/lookup", async (req, res) => {
  const parsed = LookupBarcodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Geçersiz barkod formatı" });
    return;
  }

  const { barcode } = parsed.data;
  logger.info({ barcode }, "Barcode lookup started");

  try {
    // ── Live barcode lookup ──
    const barcodeProduct = await lookupBarcode(barcode);

    if (!barcodeProduct) {
      logger.info({ barcode }, "Barcode not found in any provider");
      res.json({
        found: false,
        source: "not_found",
        product: null,
        marketAnalysis: null,
        savedProductId: null,
      });
      return;
    }

    logger.info({ barcode, source: barcodeProduct.source, name: barcodeProduct.name }, "Barcode found");

    // ── Market intelligence ──
    const marketAnalysis = analyzeMarket({
      name: barcodeProduct.normalizedName,
      brand: barcodeProduct.brand,
      category: barcodeProduct.category,
      barcode,
    });

    // ── Optional DB cache: upsert product so it's available for analysis ──
    let savedProductId: number | null = null;
    try {
      // Check if this barcode already exists in DB
      const [existing] = await db
        .select({ id: productsTable.id })
        .from(productsTable)
        .where(eq(productsTable.barcode, barcode))
        .limit(1);

      if (existing) {
        savedProductId = existing.id;
      } else {
        // Save new product to DB for future analysis workflow
        const [saved] = await db
          .insert(productsTable)
          .values({
            name: barcodeProduct.normalizedName,
            barcode,
            brand: barcodeProduct.brand,
            model: barcodeProduct.model,
            category: barcodeProduct.category,
            imageUrl: barcodeProduct.imageUrl,
            description: barcodeProduct.description,
          })
          .returning({ id: productsTable.id });
        savedProductId = saved?.id ?? null;
      }
    } catch (dbErr) {
      // Non-fatal — market intelligence still works without DB save
      logger.warn({ dbErr }, "Failed to cache product in DB");
    }

    res.json({
      found: true,
      source: barcodeProduct.source,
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
