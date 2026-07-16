import { Router } from "express";
import { db, analysesTable, productsTable, platformsTable, comparisonsTable } from "@workspace/db";
import { desc, sql, eq } from "drizzle-orm";

const router = Router();

router.get("/dashboard", async (req, res) => {
  const [
    analysisCount,
    productCount,
    comparisonCount,
    scoreStats,
    verdictCounts,
    recentRows,
    topPlatformRow,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(analysesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(productsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(comparisonsTable),
    db.select({ avg: sql<number>`avg(ai_score)` }).from(analysesTable),
    db
      .select({
        verdict: analysesTable.aiVerdict,
        count: sql<number>`count(*)::int`,
      })
      .from(analysesTable)
      .groupBy(analysesTable.aiVerdict),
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
      .limit(5),
    db
      .select({
        platformName: platformsTable.name,
        count: sql<number>`count(*)::int`,
      })
      .from(analysesTable)
      .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
      .groupBy(platformsTable.name)
      .orderBy(sql`count(*) desc`)
      .limit(1),
  ]);

  const verdictMap = new Map(verdictCounts.map((v) => [v.verdict, v.count]));
  const recommendedCount =
    (verdictMap.get("very_recommended") ?? 0) + (verdictMap.get("recommended") ?? 0);
  const riskyCount =
    (verdictMap.get("risky") ?? 0) + (verdictMap.get("do_not_buy") ?? 0);

  // Score distribution buckets
  const scoreDistribution = [
    { label: "Çok Alınır (75-100)", minScore: 75, maxScore: 100, count: 0 },
    { label: "Alınır (55-74)", minScore: 55, maxScore: 74, count: 0 },
    { label: "Riskli (35-54)", minScore: 35, maxScore: 54, count: 0 },
    { label: "Alma (0-34)", minScore: 0, maxScore: 34, count: 0 },
  ];

  // Count analyses per bucket via verdict counts
  scoreDistribution[0].count = verdictMap.get("very_recommended") ?? 0;
  scoreDistribution[1].count = verdictMap.get("recommended") ?? 0;
  scoreDistribution[2].count = verdictMap.get("risky") ?? 0;
  scoreDistribution[3].count = verdictMap.get("do_not_buy") ?? 0;

  res.json({
    totalAnalyses: analysisCount[0]?.count ?? 0,
    totalProducts: productCount[0]?.count ?? 0,
    totalComparisons: comparisonCount[0]?.count ?? 0,
    avgAiScore: scoreStats[0]?.avg ? Math.round(scoreStats[0].avg) : null,
    recommendedCount,
    riskyCount,
    topPlatform: topPlatformRow[0]?.platformName ?? null,
    recentAnalyses: recentRows.map(({ analysis, product, platform }) => ({
      id: analysis.id,
      productName: product.name,
      productImageUrl: product.imageUrl,
      targetPlatformName: platform.name,
      aiScore: analysis.aiScore,
      verdict: analysis.aiVerdict,
      profitMarginPercent: analysis.profitMarginPercent,
      createdAt: analysis.createdAt.toISOString(),
    })),
    scoreDistribution,
  });
});

export default router;
