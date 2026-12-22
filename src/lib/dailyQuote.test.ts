import { vietnamDate } from "./dates";
import { describe, expect, it, vi, afterEach } from "vitest";
import { fallbackQuotes, getDailyQuote, parseProverbs, selectDailyQuote } from "./dailyQuote";

afterEach(() => vi.unstubAllGlobals());

const source = { parse: { wikitext: fallbackQuotes.map((quote) => `* ${quote}`).join("\n") } };

describe("Daily Vietnamese quote", () => {
  it("extracts only reviewed positive source lines, without duplicates or markup", () => {
    expect(parseProverbs({ parse: { wikitext: `* ${fallbackQuotes[0]}\n* ${fallbackQuotes[0]}\n* <script>bad()</script>\n* Something else` } })).toEqual([fallbackQuotes[0]]);
    for (const invalid of [null, {}, { parse: null }, { parse: { wikitext: [] } }, { parse: { wikitext: "x".repeat(500_001) } }]) {
      expect(parseProverbs(invalid)).toEqual([]);
    }
  });

  it("keeps the same quote all day and switches at midnight Vietnam time", () => {
    const before = new Date("2026-11-24T16:59:59Z");
    const after = new Date("2026-11-24T17:00:00Z");
    expect(vietnamDate(before)).toBe("2026-11-24");
    expect(vietnamDate(after)).toBe("2026-11-25");
    expect(selectDailyQuote(fallbackQuotes, before)).toBe(selectDailyQuote(fallbackQuotes, new Date("2026-11-23T17:00:00Z")));
    expect(selectDailyQuote(fallbackQuotes, before)).not.toBe(selectDailyQuote(fallbackQuotes, after));
    const cycle = Array.from({ length: 9 }, (_, day) => selectDailyQuote(fallbackQuotes, new Date(Date.UTC(2026, 10, 24 + day))));
    expect(new Set(cycle).size).toBe(9);
  });

  it("uses the source and falls back without changing today's quote on timeout, bad JSON or HTTP error", async () => {
    const date = new Date("2026-11-24T12:00:00Z");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => source }));
    const live = await getDailyQuote(date);
    expect(live.offline).toBe(false);
    for (const response of [
      () => Promise.reject(new Error("timeout")),
      () => Promise.resolve({ ok: false }),
      () => Promise.resolve({ ok: true, json: async () => { throw new Error("bad JSON"); } }),
      () => Promise.resolve({ ok: true, json: async () => ({ parse: { wikitext: "not a quote" } }) }),
    ]) {
      vi.stubGlobal("fetch", vi.fn(response));
      const fallback = await getDailyQuote(date);
      expect(fallback.text).toBe(live.text);
      expect(fallback.offline).toBe(true);
    }
  });
});
