import { vietnamDate } from "./dates";

export const QUOTE_SOURCE = "https://vi.wikiquote.org/wiki/Tục_ngữ_Việt_Nam";
const QUOTE_API = "https://vi.wikiquote.org/w/api.php?action=parse&page=T%E1%BB%A5c_ng%E1%BB%AF_Vi%E1%BB%87t_Nam&prop=wikitext&format=json&formatversion=2";

// shortcut: nine reviewed traditional proverbs; expand the allowlist when a longer rotation is needed.
export const fallbackQuotes = [
  "Có chí thì nên",
  "Chân cứng đá mềm",
  "Chớ thấy sóng cả mà ngã tay chèo",
  "Có công mài sắt, có ngày nên kim",
  "Có đi mới đến, có học mới hay",
  "Dao có mài có sắc, người có học mới khôn",
  "Đi một ngày đàng, học một sàng khôn",
  "Học một biết mười",
  "Học phải đi đôi với hành",
];

export function parseProverbs(payload: unknown): string[] {
  if (!payload || typeof payload !== "object" || !("parse" in payload)) return [];
  const parsed = payload.parse;
  if (!parsed || typeof parsed !== "object" || !("wikitext" in parsed) || typeof parsed.wikitext !== "string") return [];
  if (parsed.wikitext.length > 500_000) return [];
  const lines = new Set(parsed.wikitext.split("\n")
    .filter((line) => /^\*\s*/.test(line))
    .map((line) => line.replace(/^\*\s*/, "").trim()));
  // Only show the reviewed positive collection, never arbitrary upstream markup or new topics.
  return fallbackQuotes.filter((quote) => lines.has(quote));
}

export function selectDailyQuote(quotes: string[], date: Date) {
  const pool = quotes.length ? quotes : fallbackQuotes;
  const day = Math.floor(Date.parse(`${vietnamDate(date)}T00:00:00Z`) / 86_400_000);
  // A deterministic shuffle: a refresh keeps today's quote; the next calendar day advances it.
  const index = ((day * 7 + 19) % pool.length + pool.length) % pool.length;
  return pool[index];
}

export async function getDailyQuote(date = new Date()) {
  let quotes: string[] = [];
  try {
    const response = await fetch(QUOTE_API, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(2500),
      headers: { "User-Agent": "GrowUp/0.1 (daily Vietnamese proverbs; cached 24h)" },
    });
    if (response.ok) quotes = parseProverbs(await response.json());
  } catch {
    // A source timeout must not prevent the home screen from opening.
  }
  const text = selectDailyQuote(fallbackQuotes, date);
  return { text, source: QUOTE_SOURCE, date: vietnamDate(date), offline: !quotes.includes(text) };
}
