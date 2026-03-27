import type { InvestmentRates, LockedFund, RiskLevel } from "@/types";

/**
 * Swipe sayacından risk profili belirler.
 * right_adds_risk === true olan kartları sağa kaydırmak riski artırır.
 *
 * riskScore: sağa kaydırılan "riskli" kart sayısı
 * total: toplam kart sayısı
 *
 * riskScore / total oranına göre:
 *   0.00 – 0.39 → low
 *   0.40 – 0.65 → medium
 *   0.66 – 1.00 → high
 */
export function calculateRiskLevel(
  riskSwipeCount: number,
  totalCards: number
): RiskLevel {
  const ratio = riskSwipeCount / totalCards;
  if (ratio <= 0.39) return "low";
  if (ratio <= 0.65) return "medium";
  return "high";
}

/**
 * Risk seviyesine göre investment_rates.json'dan LockedFund oluşturur.
 */
export function resolveLockedFund(
  level: RiskLevel,
  rates: InvestmentRates
): LockedFund {
  const key =
    level === "low"
      ? "low_risk"
      : level === "medium"
      ? "medium_risk"
      : "high_risk";

  return {
    level,
    multiplier: rates[key].multiplier,
    annual_return_avg_pct: rates[key].annual_return_avg_pct,
    description: rates[key].description,
    state_contribution: rates.state_contribution,
  };
}

/** Risk seviyesinin Türkçe etiketi */
export const RISK_LABELS: Record<RiskLevel, string> = {
  low: "Düşük Riskli",
  medium: "Orta Riskli",
  high: "Yüksek Riskli",
};

/** Risk seviyesinin fon adı */
export const FUND_LABELS: Record<RiskLevel, string> = {
  low: "AgeSA İstikrarlı Fon",
  medium: "AgeSA Karma Fon",
  high: "AgeSA Büyüme Fonu",
};
