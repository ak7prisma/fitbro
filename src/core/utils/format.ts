/** 1420 -> "1.420" (Indonesian thousands separator). */
export function formatThousands(value: number): string {
  const negative = value < 0;
  const digits = Math.abs(Math.round(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return negative ? `-${digits}` : digits;
}

/** 72.4 with one decimal, Indonesian comma -> "72,4". */
export function formatDecimal(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',');
}

/** Format weight without trailing decimals when whole, or 1 Indonesian decimal otherwise. */
export function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value, 1);
}

/**
 * Parse optional numeric text input (supports comma decimal separator).
 * Empty strings yield `null`; negative or non-numeric strings yield `Number.NaN`.
 */
export function parseNullableDecimal(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

/** Format nutrient amount for input fields; empty when unknown. */
export function formatNutrition(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return rounded.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
