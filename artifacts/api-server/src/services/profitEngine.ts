/**
 * Profit Engine — calculates suggested selling price, margins, ROI, commission, tax.
 * All amounts in TRY.
 */

export interface CostInput {
  purchasePrice: number;
  shippingCost: number;
  packagingCost: number;
  otherCosts: number;
  commissionRate: number; // e.g. 12.5 (percent)
}

export interface ProfitResult {
  suggestedSellingPrice: number;
  estimatedNetProfit: number;
  profitMarginPercent: number;
  roi: number;
  platformCommission: number;
  shippingFee: number;
  taxReserve: number;
  netEarnings: number;
  totalCost: number;
}

const SHIPPING_FEE = 30; // flat outgoing shipping fee in TRY
const TAX_RATE = 0.18; // KDV 18%
const TARGET_MARGIN = 0.25; // 25% net margin target

export function calculateProfit(input: CostInput): ProfitResult {
  const totalCost =
    input.purchasePrice +
    input.shippingCost +
    input.packagingCost +
    input.otherCosts;

  // Iterative solving: suggestedSellingPrice must cover cost + commission + shipping fee + tax + target margin
  // price = totalCost + commission(price) + shippingFee + tax(price) + price * margin
  // price = totalCost + price * commissionRate/100 + shippingFee + price * taxRate + price * margin
  // price * (1 - commissionRate/100 - taxRate - margin) = totalCost + shippingFee
  // price = (totalCost + shippingFee) / (1 - commissionRate/100 - taxRate - margin)

  const divisor =
    1 - input.commissionRate / 100 - TAX_RATE - TARGET_MARGIN;

  const suggestedSellingPrice =
    divisor > 0.05
      ? Math.ceil(((totalCost + SHIPPING_FEE) / divisor) / 5) * 5 // round up to nearest 5 TRY
      : Math.ceil((totalCost + SHIPPING_FEE) * 2.5 / 5) * 5;

  const platformCommission = (suggestedSellingPrice * input.commissionRate) / 100;
  const taxReserve = suggestedSellingPrice * TAX_RATE;
  const shippingFee = SHIPPING_FEE;
  const netEarnings =
    suggestedSellingPrice -
    totalCost -
    platformCommission -
    shippingFee -
    taxReserve;

  const profitMarginPercent =
    suggestedSellingPrice > 0
      ? (netEarnings / suggestedSellingPrice) * 100
      : 0;

  const roi = totalCost > 0 ? (netEarnings / totalCost) * 100 : 0;

  return {
    suggestedSellingPrice: round2(suggestedSellingPrice),
    estimatedNetProfit: round2(netEarnings),
    profitMarginPercent: round2(profitMarginPercent),
    roi: round2(roi),
    platformCommission: round2(platformCommission),
    shippingFee: round2(shippingFee),
    taxReserve: round2(taxReserve),
    netEarnings: round2(netEarnings),
    totalCost: round2(totalCost),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
