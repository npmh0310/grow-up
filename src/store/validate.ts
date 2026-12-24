export function titleError(raw: string, max = 120): string | null {
  const title = raw.trim();
  if (title.length < 2) return "Viết ít nhất 2 ký tự nhé.";
  if (title.length > max) return `Dài quá, tối đa ${max} ký tự.`;
  return null;
}

/** Reads "3,5" or "3.5"; null when it is not a number from 0 up to a million. */
export function parseAmount(raw: string): number | null {
  const text = raw.trim().replace(",", ".");
  const value = Number(text);
  return text && Number.isFinite(value) && value >= 0 && value <= 1_000_000 ? value : null;
}
