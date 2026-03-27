/**
 * Harcama tutarını en yakın 5'in katına yuvarlar (yukarı).
 * Örn: 124 → 125, 312 → 315, 847 → 850
 */
export function roundUpToNearest5(amount: number): number {
  return Math.ceil(amount / 5) * 5;
}

/**
 * Bir harcamanın küsüratını hesaplar.
 */
export function getRoundingDiff(amount: number): number {
  return roundUpToNearest5(amount) - amount;
}

/**
 * Harcama listesindeki toplam küsürat birikimini hesaplar.
 */
export function calculateTotalRounding(amounts: number[]): {
  total: number;
  rounded: number;
  saved: number;
} {
  const total = amounts.reduce((sum, a) => sum + a, 0);
  const rounded = amounts.reduce((sum, a) => sum + roundUpToNearest5(a), 0);
  return {
    total,
    rounded,
    saved: rounded - total,
  };
}

/**
 * TL formatı: 1234.5 → "1.234,50 TL"
 */
export function formatTL(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
