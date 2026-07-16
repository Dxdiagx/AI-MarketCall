import { Router } from "express";
import { db, analysesTable, productsTable, platformsTable, comparisonsTable } from "@workspace/db";
import { eq, inArray, desc } from "drizzle-orm";
import {
  CreateComparisonBody,
  GetComparisonParams,
} from "@workspace/api-zod";

const router = Router();

// GET /comparisons
router.get("/comparisons", async (req, res) => {
  const comparisons = await db
    .select()
    .from(comparisonsTable)
    .orderBy(desc(comparisonsTable.createdAt))
    .limit(50);

  res.json(
    comparisons.map((c) => ({
      id: c.id,
      title: c.title,
      analysisCount: (c.analysisIds as number[]).length,
      winnerId: c.winnerId,
      createdAt: c.createdAt.toISOString(),
    })),
  );
});

// POST /comparisons
router.post("/comparisons", async (req, res) => {
  const parsed = CreateComparisonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { analysisIds, title } = parsed.data;

  if (analysisIds.length < 2 || analysisIds.length > 20) {
    res.status(400).json({ error: "Between 2 and 20 analyses required" });
    return;
  }

  // Fetch all analyses
  const analyses = await db
    .select({ analysis: analysesTable })
    .from(analysesTable)
    .where(inArray(analysesTable.id, analysisIds));

  if (analyses.length < 2) {
    res.status(400).json({ error: "Could not find enough valid analyses" });
    return;
  }

  // Rank by AI score (desc)
  const ranked = [...analyses].sort(
    (a, b) => (b.analysis.aiScore ?? 0) - (a.analysis.aiScore ?? 0),
  );
  const rankedIds = ranked.map((r) => r.analysis.id);
  const winnerId = rankedIds[0] ?? null;

  const [comparison] = await db
    .insert(comparisonsTable)
    .values({
      title: title ?? null,
      analysisIds,
      winnerId,
      rankedIds,
    })
    .returning();

  res.status(201).json({
    id: comparison.id,
    title: comparison.title,
    analysisCount: analysisIds.length,
    winnerId: comparison.winnerId,
    createdAt: comparison.createdAt.toISOString(),
  });
});

// GET /comparisons/:comparisonId
router.get("/comparisons/:comparisonId", async (req, res) => {
  const parsed = GetComparisonParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid comparison ID" });
    return;
  }
  const { comparisonId } = parsed.data;

  const [comparison] = await db
    .select()
    .from(comparisonsTable)
    .where(eq(comparisonsTable.id, comparisonId));

  if (!comparison) {
    res.status(404).json({ error: "Comparison not found" });
    return;
  }

  const analysisIds = comparison.analysisIds as number[];

  const rows = await db
    .select({
      analysis: analysesTable,
      product: productsTable,
      platform: platformsTable,
    })
    .from(analysesTable)
    .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
    .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
    .where(inArray(analysesTable.id, analysisIds));

  // Sort by rankedIds order
  const rankedIds = comparison.rankedIds as number[];
  const rowMap = new Map(rows.map((r) => [r.analysis.id, r]));
  const sortedRows = rankedIds
    .map((id) => rowMap.get(id))
    .filter(Boolean) as typeof rows;

  res.json({
    id: comparison.id,
    title: comparison.title,
    analyses: sortedRows.map(({ analysis, product, platform }) => ({
      id: analysis.id,
      productName: product.name,
      productImageUrl: product.imageUrl,
      targetPlatformName: platform.name,
      aiScore: analysis.aiScore,
      verdict: analysis.aiVerdict,
      profitMarginPercent: analysis.profitMarginPercent,
      createdAt: analysis.createdAt.toISOString(),
    })),
    winnerId: comparison.winnerId,
    rankedIds,
    createdAt: comparison.createdAt.toISOString(),
  });
});

export default router;
