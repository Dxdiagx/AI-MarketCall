import { Router } from "express";
import { db, productsTable, platformPricesTable, platformsTable } from "@workspace/db";
import { eq, ilike, or, sql } from "drizzle-orm";
import {
  SearchProductsBody,
  ListProductsQueryParams,
  GetProductParams,
  GetProductPlatformPricesParams,
} from "@workspace/api-zod";
import { insertProductSchema } from "@workspace/db";
import { generateMockPlatformPrices } from "../services/aiEngine";

const router = Router();

// POST /products — create new product
router.post("/products", async (req, res) => {
  const parsed = insertProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const [product] = await db.insert(productsTable).values(parsed.data).returning();

  res.status(201).json({
    id: product.id,
    name: product.name,
    barcode: product.barcode,
    brand: product.brand,
    model: product.model,
    category: product.category,
    imageUrl: product.imageUrl,
    description: product.description,
    createdAt: product.createdAt.toISOString(),
  });
});

// POST /products/search
router.post("/products/search", async (req, res) => {
  const parsed = SearchProductsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { query, barcode } = parsed.data;

  if (!query && !barcode && !parsed.data.imageDescription) {
    res.status(400).json({ error: "At least one of query, barcode, or imageDescription is required" });
    return;
  }

  const conditions = [];
  if (query) conditions.push(ilike(productsTable.name, `%${query}%`));
  if (barcode) conditions.push(eq(productsTable.barcode, barcode));
  if (parsed.data.imageDescription)
    conditions.push(ilike(productsTable.name, `%${parsed.data.imageDescription}%`));

  const products =
    conditions.length > 0
      ? await db
          .select()
          .from(productsTable)
          .where(or(...conditions))
          .limit(20)
      : await db.select().from(productsTable).limit(20);

  res.json(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      barcode: p.barcode,
      brand: p.brand,
      model: p.model,
      category: p.category,
      imageUrl: p.imageUrl,
      description: p.description,
      createdAt: p.createdAt.toISOString(),
    })),
  );
});

// GET /products
router.get("/products", async (req, res) => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const offset = parsed.success ? (parsed.data.offset ?? 0) : 0;
  const q = parsed.success ? parsed.data.q : undefined;

  const baseQuery = db.select().from(productsTable);
  const filteredQuery = q ? baseQuery.where(ilike(productsTable.name, `%${q}%`)) : baseQuery;

  const [items, countResult] = await Promise.all([
    filteredQuery.limit(limit).offset(offset).orderBy(productsTable.createdAt),
    db.select({ count: sql<number>`count(*)::int` }).from(productsTable),
  ]);

  res.json({
    items: items.map((p) => ({
      id: p.id,
      name: p.name,
      barcode: p.barcode,
      brand: p.brand,
      model: p.model,
      category: p.category,
      imageUrl: p.imageUrl,
      description: p.description,
      createdAt: p.createdAt.toISOString(),
    })),
    total: countResult[0]?.count ?? 0,
  });
});

// GET /products/:productId
router.get("/products/:productId", async (req, res) => {
  const parsed = GetProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }
  const { productId } = parsed.data;

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json({
    id: product.id,
    name: product.name,
    barcode: product.barcode,
    brand: product.brand,
    model: product.model,
    category: product.category,
    imageUrl: product.imageUrl,
    description: product.description,
    createdAt: product.createdAt.toISOString(),
  });
});

// GET /products/:productId/platform-prices
router.get("/products/:productId/platform-prices", async (req, res) => {
  const parsed = GetProductPlatformPricesParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }
  const { productId } = parsed.data;

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  // Get stored prices
  const storedPrices = await db
    .select({ price: platformPricesTable, platform: platformsTable })
    .from(platformPricesTable)
    .innerJoin(platformsTable, eq(platformPricesTable.platformId, platformsTable.id))
    .where(eq(platformPricesTable.productId, productId));

  // If no stored prices, generate mock data for all active platforms
  if (storedPrices.length === 0) {
    const platforms = await db
      .select()
      .from(platformsTable)
      .where(eq(platformsTable.isActive, true));

    // Estimate base price from purchase price if no market data
    const estimatedBasePrice = 300; // default 300 TRY

    res.json(
      platforms.map((platform) => {
        const mock = generateMockPlatformPrices(estimatedBasePrice, platform.id);
        return {
          platformId: platform.id,
          platformName: platform.name,
          platformSlug: platform.slug,
          ...mock,
          dataSource: "mock",
          updatedAt: new Date().toISOString(),
        };
      }),
    );
    return;
  }

  res.json(
    storedPrices.map(({ price, platform }) => ({
      platformId: platform.id,
      platformName: platform.name,
      platformSlug: platform.slug,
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
    })),
  );
});

export default router;
