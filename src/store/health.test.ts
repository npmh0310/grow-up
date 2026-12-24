import { expect, it } from "vitest";
import { healthNumber } from "@/lib/healthNumber";
import { applyHealth, type HealthDay } from "./health";
import { dayMark, metricValue, type AppState, type Habit } from "./model";
import { emptyState } from "./seed";
import { parseState } from "./storage";

const habit: Habit = { id: "h", title: "Đi bộ", icon: "🚶", since: "2026-12-01", log: [], steps: { min: 8000, from: "2026-12-20" } };
const goal = (take: "sum" | "max") => ({ id: "g", title: "Chạy", year: 2026, status: "active" as const, metric: { start: 0, target: 100, unit: "km", health: { take, from: "2026-12-20" } } });
const day = (date: string, steps: number | null, km: number | null, at: string): HealthDay => ({ day: date, steps, km, at });
const value = (state: AppState) => metricValue(state, state.goals[0]);

it("ticks once enough steps are in, and a tick removed by hand stays removed", () => {
  const start: AppState = { ...emptyState(), habits: [habit] };
  const days = [day("2026-12-19", 9000, null, "1"), day("2026-12-20", 7999, null, "2"), day("2026-12-21", 8000, null, "3")];
  const ticked = applyHealth(start, days);
  expect(ticked.habits[0].log).toEqual(["2026-12-21"]);
  expect(applyHealth(ticked, days)).toBe(ticked);
  const removed = { ...ticked, habits: [habit] };
  expect(applyHealth(removed, days)).toBe(removed);
  expect(parseState(JSON.stringify(ticked))).toEqual(ticked);
});

it("adds distance without counting a day twice", () => {
  const start: AppState = { ...emptyState(), goals: [goal("sum")], metricLogs: [{ id: "a", goalId: "g", day: "2026-12-10", value: 10 }] };
  const once = applyHealth(start, [day("2026-12-20", null, 3, "1")]);
  expect(value(once)).toBe(13);
  const more = applyHealth(once, [day("2026-12-20", null, 5, "2"), day("2026-12-21", null, 2.5, "3")]);
  expect(value(more)).toBe(17.5);
  expect(more.metricLogs).toHaveLength(3);
});

it("keeps the longest day", () => {
  const start: AppState = { ...emptyState(), goals: [goal("max")] };
  expect(value(applyHealth(start, [day("2026-12-20", null, 6, "1"), day("2026-12-21", null, 4, "2")]))).toBe(6);
});

it("reads the ways a phone writes numbers", () => {
  expect(["7234", "7.234", "7,234", "7234.6", "", "abc", "1\n2x", "900000"].map((text) => healthNumber(text, 200_000, true))).toEqual([7234, 7234, 7234, 7235, undefined, null, null, null]);
  expect(["5,2", "5.234", null].map((text) => healthNumber(text, 500, false))).toEqual([5.2, 5.23, undefined]);
});

it("marks each day of the year grid", () => {
  const busy: Habit = { ...habit, weekdays: [1, 2, 3, 4, 5], log: ["2026-12-02"], pauses: [{ from: "2026-12-08", to: "2026-12-10" }] };
  expect(["2026-11-30", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-08", "2026-12-23", "2026-12-24"].map((date) => dayMark(busy, date, "2026-12-23"))).toEqual(["none", "done", "missed", "rest", "paused", "none", "none"]);
});
