/**
 * AI Score Engine — computes a 0-100 product opportunity score.
 * Abstract service: currently uses rule-based heuristics as placeholder.
 * Can be swapped for an LLM or ML model in the future.
 */

export interface AIScoreInput {
  profitMarginPercent: number;
  roi: number;
  sellerCount?: number;
  competitionLevel?: string; // low | medium | high | very_high
  avgMarketPrice?: number;
  suggestedSellingPrice?: number;
}

export interface AIScoreOutput {
  score: number; // 0-100
  verdict: "very_recommended" | "recommended" | "risky" | "do_not_buy";
  verdictLabel: string;
  reasons: string[];
  confidence: number;
  riskFactors: Array<{
    type: string;
    label: string;
    severity: "low" | "medium" | "high";
    description: string;
  }>;
}

const VERDICT_LABELS: Record<string, string> = {
  very_recommended: "Çok Alınır",
  recommended: "Alınır",
  risky: "Riskli",
  do_not_buy: "Kesinlikle Alma",
};

export function computeAIScore(input: AIScoreInput): AIScoreOutput {
  let score = 50; // base score
  const reasons: string[] = [];
  const riskFactors: AIScoreOutput["riskFactors"] = [];

  // --- Profit margin scoring (0-35 pts) ---
  if (input.profitMarginPercent >= 30) {
    score += 35;
    reasons.push("Çok yüksek kâr marjı — platform kesintilerinden sonra güçlü kazanç");
  } else if (input.profitMarginPercent >= 20) {
    score += 25;
    reasons.push("Sağlıklı kâr marjı — sektör ortalamasının üzerinde");
  } else if (input.profitMarginPercent >= 10) {
    score += 10;
    reasons.push("Makul kâr marjı, optimize edilebilir");
  } else if (input.profitMarginPercent >= 0) {
    score -= 5;
    reasons.push("Düşük kâr marjı — maliyet yapısını gözden geçirin");
    riskFactors.push({
      type: "low_margin",
      label: "Düşük Kâr Marjı",
      severity: "high",
      description: `%${input.profitMarginPercent.toFixed(1)} kâr marjı riskli — hedefiniz en az %20 olmalı`,
    });
  } else {
    score -= 25;
    reasons.push("Zarar — satış fiyatı maliyetleri karşılamıyor");
    riskFactors.push({
      type: "low_margin",
      label: "Zarar Eden Ürün",
      severity: "high",
      description: "Bu fiyatla satış yapıldığında zarar edilmektedir",
    });
  }

  // --- ROI scoring (0-20 pts) ---
  if (input.roi >= 40) {
    score += 20;
    reasons.push("Çok yüksek ROI — yatırım hızla geri dönüyor");
  } else if (input.roi >= 20) {
    score += 12;
    reasons.push("İyi ROI — yatırım makul sürede geri dönüyor");
  } else if (input.roi >= 10) {
    score += 5;
  } else if (input.roi < 0) {
    score -= 15;
    riskFactors.push({
      type: "low_margin",
      label: "Negatif ROI",
      severity: "high",
      description: "Yatırım geri dönmüyor — fiyatlama stratejisini yeniden değerlendirin",
    });
  }

  // --- Competition scoring (0-20 pts) ---
  if (input.competitionLevel === "low") {
    score += 20;
    reasons.push("Düşük rekabet — az satıcı, pazar açık");
  } else if (input.competitionLevel === "medium") {
    score += 10;
    reasons.push("Orta rekabet — pazar dengeli");
  } else if (input.competitionLevel === "high") {
    score -= 5;
    reasons.push("Yüksek rekabet — fiyat savaşına dikkat");
    riskFactors.push({
      type: "competition",
      label: "Yüksek Rekabet",
      severity: "medium",
      description: "Çok sayıda satıcı aynı ürünü satıyor, fiyat baskısı oluşabilir",
    });
  } else if (input.competitionLevel === "very_high") {
    score -= 15;
    reasons.push("Çok yüksek rekabet — pazar doymuş");
    riskFactors.push({
      type: "competition",
      label: "Doymuş Pazar",
      severity: "high",
      description: "Piyasada çok fazla satıcı mevcut — kâr marjı erimesi riski yüksek",
    });
    riskFactors.push({
      type: "price_war",
      label: "Fiyat Savaşı Riski",
      severity: "high",
      description: "Bu rekabet ortamında fiyat savaşına girilmesi kaçınılmaz olabilir",
    });
  }

  // --- Seller count scoring ---
  if (input.sellerCount !== undefined) {
    if (input.sellerCount <= 5) {
      score += 10;
      reasons.push(`Sadece ${input.sellerCount} satıcı — pazar fırsat sunuyor`);
    } else if (input.sellerCount <= 20) {
      // neutral
    } else if (input.sellerCount <= 50) {
      score -= 5;
      riskFactors.push({
        type: "too_many_sellers",
        label: "Fazla Satıcı",
        severity: "medium",
        description: `${input.sellerCount} satıcı bulunuyor — piyasa hareketli`,
      });
    } else {
      score -= 15;
      riskFactors.push({
        type: "too_many_sellers",
        label: "Çok Fazla Satıcı",
        severity: "high",
        description: `${input.sellerCount} satıcı ile dolu piyasada öne çıkmak zor`,
      });
    }
  }

  // --- Price positioning ---
  if (
    input.avgMarketPrice !== undefined &&
    input.suggestedSellingPrice !== undefined
  ) {
    const priceDiff =
      (input.suggestedSellingPrice - input.avgMarketPrice) /
      input.avgMarketPrice;
    if (priceDiff < -0.1) {
      score += 8;
      reasons.push("Önerilen fiyat piyasa ortalamasının altında — rekabetçi konumlanma");
    } else if (priceDiff < 0.05) {
      score += 4;
      reasons.push("Önerilen fiyat piyasa ile uyumlu");
    } else if (priceDiff > 0.2) {
      score -= 10;
      riskFactors.push({
        type: "return_risk",
        label: "Yüksek Fiyat Riski",
        severity: "medium",
        description:
          "Önerilen fiyat piyasa ortalamasının belirgin şekilde üzerinde — müşteri çekme güçleşebilir",
      });
    }
  }

  // Clamp to 0-100
  score = Math.max(0, Math.min(100, Math.round(score)));

  let verdict: AIScoreOutput["verdict"];
  if (score >= 75) verdict = "very_recommended";
  else if (score >= 55) verdict = "recommended";
  else if (score >= 35) verdict = "risky";
  else verdict = "do_not_buy";

  // Add generic positive reasons for high scores
  if (score >= 75 && reasons.length < 3) {
    reasons.push("Genel piyasa koşulları bu ürün için olumlu");
  }

  return {
    score,
    verdict,
    verdictLabel: VERDICT_LABELS[verdict],
    reasons: reasons.slice(0, 5),
    confidence: 0.75,
    riskFactors,
  };
}

/**
 * Generate mock platform price data for a product.
 * Placeholder until real scraper/API is integrated.
 */
export function generateMockPlatformPrices(
  basePrice: number,
  platformId: number,
): {
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  medianPrice: number;
  sellerCount: number;
  competitionLevel: string;
  hasCampaign: boolean;
  priceDistribution: Array<{
    rangeLabel: string;
    minPrice: number;
    maxPrice: number;
    sellerCount: number;
  }>;
} {
  // Deterministic variation based on platformId
  const seed = platformId * 17;
  const variation = (seed % 30) / 100; // 0-30% variation
  const sellerBase = (seed % 40) + 5;
  const hasCampaign = seed % 3 === 0;

  const avgPrice = round2(basePrice * (1 + (((seed * 7) % 20) - 10) / 100));
  const minPrice = round2(avgPrice * (1 - variation * 0.5));
  const maxPrice = round2(avgPrice * (1 + variation));
  const medianPrice = round2((avgPrice + minPrice) / 2);
  const sellerCount = sellerBase;

  const competitionLevel =
    sellerCount <= 5
      ? "low"
      : sellerCount <= 15
        ? "medium"
        : sellerCount <= 35
          ? "high"
          : "very_high";

  // Generate 3-4 price range buckets
  const rangeSize = round2((maxPrice - minPrice) / 3);
  const priceDistribution = [
    {
      rangeLabel: `${round2(minPrice)} - ${round2(minPrice + rangeSize)} TL`,
      minPrice: round2(minPrice),
      maxPrice: round2(minPrice + rangeSize),
      sellerCount: Math.floor(sellerCount * 0.3),
    },
    {
      rangeLabel: `${round2(minPrice + rangeSize)} - ${round2(minPrice + 2 * rangeSize)} TL`,
      minPrice: round2(minPrice + rangeSize),
      maxPrice: round2(minPrice + 2 * rangeSize),
      sellerCount: Math.floor(sellerCount * 0.5),
    },
    {
      rangeLabel: `${round2(minPrice + 2 * rangeSize)} - ${round2(maxPrice)} TL`,
      minPrice: round2(minPrice + 2 * rangeSize),
      maxPrice: round2(maxPrice),
      sellerCount: Math.ceil(sellerCount * 0.2),
    },
  ];

  return {
    avgPrice,
    minPrice,
    maxPrice,
    medianPrice,
    sellerCount,
    competitionLevel,
    hasCampaign,
    priceDistribution,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
