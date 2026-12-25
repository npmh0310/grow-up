import { expect, it } from "vitest";
import { shiftDay } from "@/store/model";
import { levelOf, settledStreak, streakOf } from "./streak";

const today = "2026-12-25";
const ago = (...days: number[]) => days.map((day) => shiftDay(today, -day));

it("counts back from today, and today still open does not break it", () => {
  expect(streakOf(ago(0, 1, 2), [], today)).toEqual({ streak: 3, rescue: 0 });
  expect(streakOf(ago(1, 2), [], today)).toEqual({ streak: 2, rescue: 0 });
  expect(streakOf([], [], today)).toEqual({ streak: 0, rescue: 0 });
});
it("offers a rescue only when yesterday is the one day missed", () => {
  expect(streakOf(ago(2, 3, 4), [], today)).toEqual({ streak: 0, rescue: 3 });
  expect(streakOf(ago(0, 2, 3), [], today)).toEqual({ streak: 1, rescue: 2 });
  expect(streakOf(ago(3, 4), [], today)).toEqual({ streak: 0, rescue: 0 });
});
it("a rescued day holds the streak without adding to it", () => {
  expect(streakOf(ago(2, 3, 4), ago(1), today)).toEqual({ streak: 3, rescue: 0 });
  expect(streakOf(ago(0, 2, 3, 4), ago(1), today).streak).toBe(4);
});
it("changes colour at 1, 7, 30, 100 and 365 days", () => {
  expect([0, 1, 6, 7, 29, 30, 99, 100, 364, 365].map(levelOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
});
it("summing up older days changes nothing, whatever was missed or rescued", () => {
  let seed = 7;
  const chance = (part: number) => (seed = seed * 16807 % 2147483647) / 2147483647 < part;
  for (let round = 0; round < 300; round++) {
    const both: string[] = [], saved: string[] = [];
    for (let day = 0; day < 40; day++) if (chance(0.93)) both.push(...ago(day)); else if (chance(0.5)) saved.push(...ago(day));
    // Summed up twice, the second time on top of the first, as happens week after week.
    const [far, near] = ago(20, 7);
    const first = { day: far, streak: settledStreak(both, saved, far) };
    const recent = (days: string[], from: string) => days.filter((day) => day > from);
    const second = { day: near, streak: settledStreak(recent(both, far), recent(saved, far), near, first) };
    expect(streakOf(recent(both, near), recent(saved, near), today, second)).toEqual(streakOf(both, saved, today));
  }
});
