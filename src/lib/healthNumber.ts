/** A number as Shortcuts writes it: "7234", "7234.5", "5,2" or "7.234" steps. Undefined when missing, null when unreadable. */
export function healthNumber(text: string | null, max: number, whole: boolean): number | null | undefined {
  const raw = text?.replace(/[\s\u00a0]/g, "");
  if (!raw) return undefined;
  const plain = whole && /^\d{1,3}([.,]\d{3})+$/.test(raw) ? raw.replace(/[.,]/g, "") : raw.replace(",", ".");
  const value = /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
  if (!(value <= max)) return null;
  return whole ? Math.round(value) : Math.round(value * 100) / 100;
}
