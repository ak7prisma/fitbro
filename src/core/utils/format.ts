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
