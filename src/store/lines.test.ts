import { expect, it, vi } from "vitest";
import { birthdayAt, lifeWeek, linesOnThisDay, photosOf, weeksLived, type AppState } from "./model";
import { emptyState } from "./seed";
import { parseState } from "./storage";
import { syncOnce, writeLink } from "./sync";

it("places a day on the life map by birthday, leap days included", () => {
  expect(lifeWeek("2002-04-10", "2002-04-10")).toEqual({ age: 0, week: 0 });
  expect(lifeWeek("2002-04-10", "2026-04-09")).toEqual({ age: 23, week: 51 });
  expect(lifeWeek("2002-04-10", "2026-04-17")).toEqual({ age: 24, week: 1 });
  expect(birthdayAt("2004-02-29", 1)).toBe("2005-03-01");
  expect(lifeWeek("2004-02-29", "2005-02-28")).toEqual({ age: 0, week: 51 });
  expect(lifeWeek("2004-02-29", "2008-02-29")).toEqual({ age: 4, week: 0 });
  expect(lifeWeek("2026-05-01", "2026-04-01").age).toBe(-1);
  expect(weeksLived("2026-12-01", "2026-12-08")).toBe(2);
});
it("finds this day in earlier years and keeps photos of lines", () => {
  const state = { ...emptyState(), lines: [{ id: "2024-12-24", text: "a" }, { id: "2025-12-24", text: "b", photo: "p" }, { id: "2026-12-24", text: "c" }, { id: "2025-12-23", text: "d" }] };
  expect(linesOnThisDay(state, "2026-12-24").map((line) => line.text)).toEqual(["b", "a"]);
  expect(photosOf(state)).toEqual(["p"]);
});
it("opens data saved before lines existed", () => {
  const { lines, ...old } = emptyState();
  expect(lines).toEqual([]);
  expect(parseState(JSON.stringify(old))).toEqual(emptyState());
});
it("keeps the birth date when joining a copy without one", async () => {
  const mine = { ...emptyState(), birth: "2002-04-10", lifeYears: 90 };
  let state: AppState = mine;
  writeLink({ code: "x", version: 0, base: null });
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ version: 3, state: emptyState() }, { status: 409 }))
    .mockResolvedValue(Response.json({ version: 4 })));
  expect(await syncOnce({ state: () => state, save: (next) => { state = next; return true; } })).toBe("ok");
  expect(state).toMatchObject({ birth: "2002-04-10", lifeYears: 90 });
  vi.unstubAllGlobals();
});
