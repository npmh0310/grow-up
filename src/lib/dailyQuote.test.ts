import { expect, it } from "vitest";
import { dailyQuote, quotes } from "./dailyQuote";

it("keeps one quote all day and changes at midnight Vietnam time", () => {
  const lateEvening = new Date("2026-11-24T16:59:59Z");
  expect(dailyQuote(lateEvening)).toBe(dailyQuote(new Date("2026-11-23T17:00:00Z")));
  expect(dailyQuote(new Date("2026-11-24T17:00:00Z"))).not.toBe(dailyQuote(lateEvening));
});

it("goes through every quote before repeating, mostly from abroad", () => {
  const cycle = quotes.map((_, day) => dailyQuote(new Date(Date.UTC(2026, 10, 24 + day))));
  expect(new Set(cycle.map((quote) => quote.text)).size).toBe(30);
  expect(cycle.slice(0, 3).filter((quote) => quote.from !== "Tục ngữ Việt Nam")).toHaveLength(2);
});
