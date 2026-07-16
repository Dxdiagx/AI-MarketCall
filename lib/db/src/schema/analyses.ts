import {
  pgTable,
  serial,
  integer,
  doublePrecision,
  text,
  timestamp,
  json,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { platformsTable } from "./platforms";

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  targetPlatformId: integer("target_platform_id")
    .notNull()
    .references(() => platformsTable.id),
  // Costs
  purchasePrice: doublePrecision("purchase_price").notNull(),
  shippingCost: doublePrecision("shipping_cost").notNull().default(0),
  packagingCost: doublePrecision("packaging_cost").notNull().default(0),
  otherCosts: doublePrecision("other_costs").notNull().default(0),
  // Profit engine results
  suggestedSellingPrice: doublePrecision("suggested_selling_price"),
  estimatedNetProfit: doublePrecision("estimated_net_profit"),
  profitMarginPercent: doublePrecision("profit_margin_percent"),
  roi: doublePrecision("roi"),
  platformCommission: doublePrecision("platform_commission"),
  shippingFee: doublePrecision("shipping_fee"),
  taxReserve: doublePrecision("tax_reserve"),
  netEarnings: doublePrecision("net_earnings"),
  totalCost: doublePrecision("total_cost"),
  // AI Score
  aiScore: integer("ai_score"),
  aiVerdict: text("ai_verdict"),
  aiVerdictLabel: text("ai_verdict_label"),
  aiReasons: json("ai_reasons").$type<string[]>().default([]),
  aiConfidence: doublePrecision("ai_confidence"),
  // Risk factors
  riskFactors: json("risk_factors").$type<Array<{
    type: string;
    label: string;
    severity: string;
    description: string;
  }>>().default([]),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({ id: true, createdAt: true });
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
