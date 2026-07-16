/**
 * POST /analyses/bulk — Toplu ürün analizi
 * Frontend'den gelen CSV satırlarını alır, her biri için profit+AI analizi yapar.
 */
import { Router } from "express";
import { db, productsTable, platformsTable, analysesTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import { calculateProfit } from "../services/profitEngine";
import { computeAIScore, generateMockPlatformPrices } from "../services/aiEngine";
import { logger } from "../lib/logger";

const router = Router();

interface BulkItem {
  productName: string;
  barcode?: string;
  purchasePrice: number;
  shippingCost: number;
  packagingCost: number;
  otherCosts: number;
  targetPlatformSlug: string;
}

router.post("/analyses/bulk", async (req, res) => {
  const { items }: { items: BulkItem[] } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: "En az 1 ürün gereklidir" });
    return;
  }

  if (items.length > 100) {
    res.status(400).json({ error: "Tek seferde en fazla 100 ürün analiz edilebilir" });
    return;
  }

  // Load all platforms once
  const allPlatforms = await db.select().from(platformsTable).where(eq(platformsTable.isActive, true));
  const platformBySlug = new Map(allPlatforms.map((p) => [p.slug, p]));

  const results: Array<{
    row: number;
    status: "ok" | "error";
    productId?: number;
    productName: string;
    analysisId?: number;
    aiScore?: number;
    aiVerdict?: string;
    profitMarginPercent?: number;
    suggestedSellingPrice?: number;
    error?: string;
  }> = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    try {
      // Validate
      if (!item.productName?.trim()) {
        results.push({ row: i + 1, status: "error", productName: item.productName ?? "", error: "Ürün adı eksik" });
        continue;
      }
      if (!item.purchasePrice || item.purchasePrice <= 0) {
        results.push({ row: i + 1, status: "error", productName: item.productName, error: "Geçersiz satın alma fiyatı" });
        continue;
      }

      // Find platform
      const platform = platformBySlug.get(item.targetPlatformSlug) ?? allPlatforms[0];

      // Find or create product
      let product = await db
        .select()
        .from(productsTable)
        .where(ilike(productsTable.name, item.productName.trim()))
        .limit(1)
        .then((r) => r[0] ?? null);

      if (!product) {
        if (item.barcode) {
          product = await db
            .select()
            .from(productsTable)
            .where(eq(productsTable.barcode, item.barcode))
            .limit(1)
            .then((r) => r[0] ?? null);
        }
      }

      if (!product) {
        [product] = await db
          .insert(productsTable)
          .values({ name: item.productName.trim(), barcode: item.barcode ?? null })
          .returning();
      }

      // Generate market price data
      const mockPrices = generateMockPlatformPrices(item.purchasePrice * 1.35, platform.id);

      // Compute profit
      const profitResult = calculateProfit({
        purchasePrice: item.purchasePrice,
        shippingCost: item.shippingCost ?? 0,
        packagingCost: item.packagingCost ?? 0,
        otherCosts: item.otherCosts ?? 0,
        commissionRate: platform.commissionRate ?? 12,
      });

      // Compute AI score
      const aiResult = computeAIScore({
        profitMarginPercent: profitResult.profitMarginPercent,
        roi: profitResult.roi,
        sellerCount: mockPrices.sellerCount,
        competitionLevel: mockPrices.competitionLevel,
        avgMarketPrice: mockPrices.avgPrice,
        suggestedSellingPrice: profitResult.suggestedSellingPrice,
      });

      // Save analysis
      const [analysis] = await db
        .insert(analysesTable)
        .values({
          productId: product.id,
          targetPlatformId: platform.id,
          purchasePrice: String(item.purchasePrice),
          shippingCost: String(item.shippingCost ?? 0),
          packagingCost: String(item.packagingCost ?? 0),
          otherCosts: String(item.otherCosts ?? 0),
          suggestedSellingPrice: String(profitResult.suggestedSellingPrice),
          estimatedNetProfit: String(profitResult.estimatedNetProfit),
          profitMarginPercent: String(profitResult.profitMarginPercent),
          roi: String(profitResult.roi),
          breakEvenPrice: String(profitResult.suggestedSellingPrice * 0.8),
          totalCost: String(profitResult.totalCost),
          aiScore: aiResult.score,
          aiVerdict: aiResult.verdict,
          aiVerdictLabel: aiResult.verdictLabel,
          aiReasons: aiResult.reasons,
          aiConfidence: String(aiResult.confidence),
          riskFactors: aiResult.riskFactors,
          status: "completed",
        })
        .returning();

      results.push({
        row: i + 1,
        status: "ok",
        productId: product.id,
        productName: product.name,
        analysisId: analysis.id,
        aiScore: aiResult.score,
        aiVerdict: aiResult.verdict,
        profitMarginPercent: profitResult.profitMarginPercent,
        suggestedSellingPrice: profitResult.suggestedSellingPrice,
      });
    } catch (err) {
      logger.error({ err, item }, "Bulk analysis item failed");
      results.push({ row: i + 1, status: "error", productName: item.productName ?? "", error: "Analiz sırasında hata oluştu" });
    }
  }

  const successCount = results.filter((r) => r.status === "ok").length;
  const errorCount = results.filter((r) => r.status === "error").length;

  res.json({ successCount, errorCount, total: items.length, results });
});

export default router;
