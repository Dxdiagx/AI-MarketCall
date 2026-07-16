import { Router } from "express";
import { db } from "@workspace/db";
import { platformsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/platforms", async (req, res) => {
  const platforms = await db
    .select()
    .from(platformsTable)
    .where(eq(platformsTable.isActive, true))
    .orderBy(platformsTable.id);

  res.json(
    platforms.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      logoUrl: p.logoUrl,
      commissionRate: p.commissionRate,
      isActive: p.isActive,
    })),
  );
});

export default router;
