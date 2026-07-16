import {
  pgTable,
  serial,
  integer,
  doublePrecision,
  text,
  boolean,
  timestamp,
  json,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { platformsTable } from "./platforms";

export const platformPricesTable = pgTable("platform_prices", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  platformId: integer("platform_id")
    .notNull()
    .references(() => platformsTable.id, { onDelete: "cascade" }),
  avgPrice: doublePrecision("avg_price").notNull(),
  minPrice: doublePrecision("min_price").notNull(),
  maxPrice: doublePrecision("max_price").notNull(),
  medianPrice: doublePrecision("median_price").notNull(),
  sellerCount: integer("seller_count").notNull().default(0),
  competitionLevel: text("competition_level").notNull().default("medium"),
  hasCampaign: boolean("has_campaign").notNull().default(false),
  priceDistribution: json("price_distribution").$type<Array<{
    rangeLabel: string;
    minPrice: number;
    maxPrice: number;
    sellerCount: number;
  }>>().notNull().default([]),
  dataSource: text("data_source").notNull().default("mock"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPlatformPriceSchema = createInsertSchema(platformPricesTable).omit({ id: true });
export type InsertPlatformPrice = z.infer<typeof insertPlatformPriceSchema>;
export type PlatformPrice = typeof platformPricesTable.$inferSelect;
