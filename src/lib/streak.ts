import { shiftDay, type Day } from "@/store/model";

/** Days in a row from which the flame takes its next colour. */
export const LEVELS = [
  { from: 1, name: "Lửa cam" }, { from: 7, name: "Lửa hồng" }, { from: 30, name: "Lửa ngọc" }, { from: 100, name: "Lửa xanh" }, { from: 365, name: "Lửa tím" },
];
/** 0 while there is no streak, then 1 to 5. */
export const levelOf = (streak: number) => LEVELS.filter((level) => streak >= level.from).length;

export const NUDGES = ["Dậy làm đi nào", "Đừng để lửa tắt", "Tới lượt bạn đó", "Một việc nhỏ thôi mà"];
export const NUDGES_A_DAY = 3;
export const SAVES_A_MONTH = 2;

/**
 * `both`: days on which the two finished something. `saved`: missed days they rescued; those hold the streak but add nothing.
 * Today still open does not break it. `rescue` is what comes back when yesterday, the only day missed, is rescued.
 * `base`: the streak as it stood at the end of an earlier day; days up to it are not looked at again.
 */
export function streakOf(both: Day[], saved: Day[], today: Day, base?: { day: Day; streak: number } | null) {
  const done = new Set(both), kept = new Set([...both, ...saved]);
  const back = (from: Day) => {
    let days = 0;
    for (let day = from; ; day = shiftDay(day, -1)) {
      if (day === base?.day) return days + base.streak;
      if (!kept.has(day)) return days;
      if (done.has(day)) days++;
    }
  };
  const yesterday = shiftDay(today, -1);
  return { streak: back(done.has(today) ? today : yesterday), rescue: kept.has(yesterday) ? 0 : back(shiftDay(today, -2)) };
}
/** The streak at the end of a day that can no longer change. */
export const settledStreak = (both: Day[], saved: Day[], day: Day, base?: { day: Day; streak: number } | null) =>
  both.includes(day) || saved.includes(day) ? streakOf(both, saved, day, base).streak : 0;
