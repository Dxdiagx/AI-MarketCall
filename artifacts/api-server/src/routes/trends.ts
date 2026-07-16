/**
 * GET /trends — Kategori bazlı pazar trendleri
 * Analyses tablosundaki verileri ürün kategorisine göre gruplandırır.
 */
import { Router } from "express";
import { db, analysesTable, productsTable, platformsTable } from "@workspace/db";
import { eq, sql, avg, count } from "drizzle-orm";

const router = Router();

// Kategori adını normalleştir (üst kategoriyi al)
function parentCategory(cat: string | null): string {
  if (!cat) return "Diğer";
  const parts = cat.split(">");
  return parts[0].trim();
}

router.get("/trends", async (req, res) => {
  // Analizler + ürün kategorileri join
  const rows = await db
    .select({
      category: productsTable.category,
      aiScore: analysesTable.aiScore,
      aiVerdict: analysesTable.aiVerdict,
      platformName: platformsTable.name,
      profitMargin: analysesTable.profitMarginPercent,
    })
    .from(analysesTable)
    .innerJoin(productsTable, eq(analysesTable.productId, productsTable.id))
    .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id));

  // Kategoriye göre grupla
  const catMap = new Map<string, {
    count: number;
    totalScore: number;
    totalMargin: number;
    verdicts: Record<string, number>;
    platforms: Record<string, number>;
  }>();

  for (const row of rows) {
    const cat = parentCategory(row.category);
    if (!catMap.has(cat)) {
      catMap.set(cat, { count: 0, totalScore: 0, totalMargin: 0, verdicts: {}, platforms: {} });
    }
    const entry = catMap.get(cat)!;
    entry.count++;
    entry.totalScore += row.aiScore ?? 0;
    entry.totalMargin += Number(row.profitMargin ?? 0);
    const v = row.aiVerdict ?? "unknown";
    entry.verdicts[v] = (entry.verdicts[v] ?? 0) + 1;
    const p = row.platformName;
    entry.platforms[p] = (entry.platforms[p] ?? 0) + 1;
  }

  const categories = Array.from(catMap.entries())
    .map(([name, data]) => {
      const avgScore = data.count > 0 ? Math.round(data.totalScore / data.count) : 0;
      const avgMargin = data.count > 0 ? Math.round((data.totalMargin / data.count) * 10) / 10 : 0;
      const recommended = (data.verdicts["very_recommended"] ?? 0) + (data.verdicts["recommended"] ?? 0);
      const risky = (data.verdicts["risky"] ?? 0) + (data.verdicts["do_not_buy"] ?? 0);
      const topPlatform = Object.entries(data.platforms).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

      let trend: "rising" | "stable" | "falling";
      if (avgScore >= 70) trend = "rising";
      else if (avgScore >= 45) trend = "stable";
      else trend = "falling";

      return {
        name,
        analysisCount: data.count,
        avgScore,
        avgMarginPercent: avgMargin,
        recommendedCount: recommended,
        riskyCount: risky,
        topPlatform,
        trend,
      };
    })
    .sort((a, b) => b.analysisCount - a.analysisCount);

  // Platform bazlı istatistikler
  const platformStats = await db
    .select({
      platformName: platformsTable.name,
      count: sql<number>`count(*)::int`,
      avgScore: sql<number>`avg(${analysesTable.aiScore})::int`,
    })
    .from(analysesTable)
    .innerJoin(platformsTable, eq(analysesTable.targetPlatformId, platformsTable.id))
    .groupBy(platformsTable.name)
    .orderBy(sql`count(*) desc`)
    .limit(10);

  // Global özet
  const totalAnalyses = rows.length;
  const globalAvgScore = totalAnalyses > 0
    ? Math.round(rows.reduce((sum, r) => sum + (r.aiScore ?? 0), 0) / totalAnalyses)
    : 0;

  res.json({
    categories,
    platformStats: platformStats.map(p => ({
      name: p.platformName,
      analysisCount: p.count,
      avgScore: p.avgScore ?? 0,
    })),
    summary: {
      totalAnalyses,
      totalCategories: categories.length,
      globalAvgScore,
      topCategory: categories[0]?.name ?? null,
    },
  });
});

export default router;
