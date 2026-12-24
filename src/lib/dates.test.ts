import { expect, it } from "vitest";
import { isDay } from "./dates";

it("accepts only real calendar days", () => {
  expect(isDay("2026-12-23")).toBe(true);
  for (const bad of ["2026-02-30", "2026-13-01", "23/12/2026", "", "2026-12-23x"]) expect(isDay(bad)).toBe(false);
});
