/** The one rounding rule for every amount rendered or emitted by invoicing. */
export function money(value: string | number | null | undefined): string {
  return (Math.round(Number(value ?? 0) * 100) / 100).toFixed(2);
}
