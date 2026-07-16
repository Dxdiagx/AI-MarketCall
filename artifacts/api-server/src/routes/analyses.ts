import { Router } from "express";
import {
  db,
  productsTable,
  platformsTable,
  analysesTable,
  platformPricesTable,
} from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import {
  CreateAnalysisBody,
  ListAnalysesQueryParams,
  GetRecentAnalysesQueryParams,
  GetAnalysisParams,
  DeleteAnalysisParams,
  GetAnalysisAlternativesParams,
} from "@workspace/api-zod";
import { calculateProfit } from "../services/profitEngine";
import { computeAIScore, generateMockPlatformPrices } from "../services/aiEngine";

const router = Router();

// GET /analyses
router.get("/analyses", async (req, res) => {
  const parsed = ListAnalysesQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const offset = parsed.success ? (parsed.data.offset ?? 0) : 0;

  const [items, countResult] = await Promise.all([
    db
      .select({
        analysis: analysesTable,
        product: productsTable,
        platform: platformsTable,
      })
      .from(analysesTable)
      .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
      .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
      .orderBy(desc(analysesTable.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(analysesTable),
  ]);

  res.json({
    items: items.map(({ analysis, product, platform }) => ({
      id: analysis.id,
      productName: product.name,
      productImageUrl: product.imageUrl,
      targetPlatformName: platform.name,
      aiScore: analysis.aiScore,
      verdict: analysis.aiVerdict,
      profitMarginPercent: analysis.profitMarginPercent,
      createdAt: analysis.createdAt.toISOString(),
    })),
    total: countResult[0]?.count ?? 0,
  });
});

// POST /analyses
router.post("/analyses", async (req, res) => {
  const parsed = CreateAnalysisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { productId, purchasePrice, shippingCost, packagingCost, otherCosts, targetPlatformId } =
    parsed.data;

  // Validate product and platform
  const [[product], [platform]] = await Promise.all([
    db.select().from(productsTable).where(eq(productsTable.id, productId)),
    db.select().from(platformsTable).where(eq(platformsTable.id, targetPlatformId)),
  ]);

  if (!product) {
    res.status(400).json({ error: "Product not found" });
    return;
  }
  if (!platform) {
    res.status(400).json({ error: "Platform not found" });
    return;
  }

  // Run profit engine
  const profit = calculateProfit({
    purchasePrice,
    shippingCost,
    packagingCost,
    otherCosts,
    commissionRate: platform.commissionRate,
  });

  // Get market price for the target platform (for AI scoring)
  const [storedPrice] = await db
    .select()
    .from(platformPricesTable)
    .where(
      sql`${platformPricesTable.productId} = ${productId} AND ${platformPricesTable.platformId} = ${targetPlatformId}`,
    )
    .limit(1);

  const mockPrices = storedPrice
    ? null
    : generateMockPlatformPrices(purchasePrice * 2.5, targetPlatformId);

  const avgMarketPrice = storedPrice?.avgPrice ?? mockPrices?.avgPrice;
  const sellerCount = storedPrice?.sellerCount ?? mockPrices?.sellerCount;
  const competitionLevel =
    storedPrice?.competitionLevel ?? mockPrices?.competitionLevel ?? "medium";

  // Run AI score engine
  const aiResult = computeAIScore({
    profitMarginPercent: profit.profitMarginPercent,
    roi: profit.roi,
    sellerCount,
    competitionLevel,
    avgMarketPrice,
    suggestedSellingPrice: profit.suggestedSellingPrice,
  });

  // Persist analysis
  const [analysis] = await db
    .insert(analysesTable)
    .values({
      productId,
      targetPlatformId,
      purchasePrice,
      shippingCost,
      packagingCost,
      otherCosts,
      ...profit,
      aiScore: aiResult.score,
      aiVerdict: aiResult.verdict,
      aiVerdictLabel: aiResult.verdictLabel,
      aiReasons: aiResult.reasons,
      aiConfidence: aiResult.confidence,
      riskFactors: aiResult.riskFactors,
      status: "completed",
    })
    .returning();

  res.status(201).json(formatAnalysis(analysis, product, platform));
});

// GET /analyses/recent — MUST be before /:analysisId
router.get("/analyses/recent", async (req, res) => {
  const parsed = GetRecentAnalysesQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 10) : 10;

  const items = await db
    .select({
      analysis: analysesTable,
      product: productsTable,
      platform: platformsTable,
    })
    .from(analysesTable)
    .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
    .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
    .orderBy(desc(analysesTable.createdAt))
    .limit(limit);

  res.json(
    items.map(({ analysis, product, platform }) => ({
      id: analysis.id,
      productName: product.name,
      productImageUrl: product.imageUrl,
      targetPlatformName: platform.name,
      aiScore: analysis.aiScore,
      verdict: analysis.aiVerdict,
      profitMarginPercent: analysis.profitMarginPercent,
      createdAt: analysis.createdAt.toISOString(),
    })),
  );
});

// GET /analyses/:analysisId
router.get("/analyses/:analysisId", async (req, res) => {
  const parsed = GetAnalysisParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid analysis ID" });
    return;
  }
  const { analysisId } = parsed.data;

  const [row] = await db
    .select({
      analysis: analysesTable,
      product: productsTable,
      platform: platformsTable,
    })
    .from(analysesTable)
    .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
    .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
    .where(eq(analysesTable.id, analysisId));

  if (!row) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  const { analysis, product, platform } = row;

  // Get platform prices for this product
  const activePlatforms = await db
    .select()
    .from(platformsTable)
    .where(eq(platformsTable.isActive, true));

  const storedPrices = await db
    .select({ price: platformPricesTable, plat: platformsTable })
    .from(platformPricesTable)
    .innerJoin(platformsTable, eq(platformPricesTable.platformId, platformsTable.id))
    .where(eq(platformPricesTable.productId, analysis.productId));

  const platformPrices =
    storedPrices.length > 0
      ? storedPrices.map(({ price, plat }) => ({
          platformId: plat.id,
          platformName: plat.name,
          platformSlug: plat.slug,
          avgPrice: price.avgPrice,
          minPrice: price.minPrice,
          maxPrice: price.maxPrice,
          medianPrice: price.medianPrice,
          sellerCount: price.sellerCount,
          competitionLevel: price.competitionLevel,
          hasCampaign: price.hasCampaign,
          priceDistribution: price.priceDistribution,
          dataSource: price.dataSource,
          updatedAt: price.updatedAt.toISOString(),
        }))
      : activePlatforms.map((plat) => {
          const mock = generateMockPlatformPrices(
            analysis.suggestedSellingPrice ?? analysis.purchasePrice * 2.5,
            plat.id,
          );
          return {
            platformId: plat.id,
            platformName: plat.name,
            platformSlug: plat.slug,
            ...mock,
            dataSource: "mock",
            updatedAt: new Date().toISOString(),
          };
        });

  res.json({
    ...formatAnalysis(analysis, product, platform),
    product: {
      id: product.id,
      name: product.name,
      barcode: product.barcode,
      brand: product.brand,
      model: product.model,
      category: product.category,
      imageUrl: product.imageUrl,
      description: product.description,
      createdAt: product.createdAt.toISOString(),
    },
    platformPrices,
  });
});

// DELETE /analyses/:analysisId
router.delete("/analyses/:analysisId", async (req, res) => {
  const parsed = DeleteAnalysisParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid analysis ID" });
    return;
  }
  const { analysisId } = parsed.data;

  const [deleted] = await db
    .delete(analysesTable)
    .where(eq(analysesTable.id, analysisId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.status(204).send();
});

// GET /analyses/:analysisId/alternatives
router.get("/analyses/:analysisId/alternatives", async (req, res) => {
  const parsed = GetAnalysisAlternativesParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid analysis ID" });
    return;
  }
  const { analysisId } = parsed.data;

  const [row] = await db
    .select({ analysis: analysesTable, product: productsTable })
    .from(analysesTable)
    .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
    .where(eq(analysesTable.id, analysisId));

  if (!row) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  // Placeholder: suggest other products from the same category
  const alternatives = await db
    .select()
    .from(productsTable)
    .where(
      row.product.category
        ? eq(productsTable.category, row.product.category)
        : sql`true`,
    )
    .limit(5);

  const filtered = alternatives.filter((p) => p.id !== row.product.id);

  res.json(
    filtered.map((p) => {
      const mockMargin = 20 + (p.id % 20);
      const mockScore = 50 + (p.id % 40);
      return {
        productId: p.id,
        name: p.name,
        brand: p.brand,
        imageUrl: p.imageUrl,
        avgMarketPrice: row.analysis.suggestedSellingPrice
          ? round2(row.analysis.suggestedSellingPrice * (0.8 + (p.id % 4) * 0.1))
          : 299,
        estimatedMargin: mockMargin,
        aiScore: mockScore,
        reason:
          mockScore >= 70
            ? "Dusuk rekabet ve yuksek kar marji ile avantajli urun"
            : "Benzer kategoride daha istikrarli fiyat yapisi",
      };
    }),
  );
});

function formatAnalysis(
  analysis: typeof analysesTable.$inferSelect,
  product: typeof productsTable.$inferSelect,
  platform: typeof platformsTable.$inferSelect,
) {
  return {
    id: analysis.id,
    productId: analysis.productId,
    productName: product.name,
    targetPlatformId: analysis.targetPlatformId,
    targetPlatformName: platform.name,
    costs: {
      purchasePrice: analysis.purchasePrice,
      shippingCost: analysis.shippingCost,
      packagingCost: analysis.packagingCost,
      otherCosts: analysis.otherCosts,
      targetPlatformId: analysis.targetPlatformId,
    },
    profitResult:
      analysis.suggestedSellingPrice != null
        ? {
            suggestedSellingPrice: analysis.suggestedSellingPrice,
            estimatedNetProfit: analysis.estimatedNetProfit ?? 0,
            profitMarginPercent: analysis.profitMarginPercent ?? 0,
            roi: analysis.roi ?? 0,
            platformCommission: analysis.platformCommission ?? 0,
            shippingFee: analysis.shippingFee ?? 0,
            taxReserve: analysis.taxReserve ?? 0,
            netEarnings: analysis.netEarnings ?? 0,
            totalCost: analysis.totalCost ?? 0,
          }
        : undefined,
    aiScore:
      analysis.aiScore != null
        ? {
            score: analysis.aiScore,
            verdict: analysis.aiVerdict as string,
            verdictLabel: analysis.aiVerdictLabel as string,
            reasons: analysis.aiReasons ?? [],
            confidence: analysis.aiConfidence ?? 0.75,
          }
        : undefined,
    risks: analysis.riskFactors ?? [],
    status: analysis.status,
    createdAt: analysis.createdAt.toISOString(),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export default router;
