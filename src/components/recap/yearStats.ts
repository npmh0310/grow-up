import { formatDay, goalProgress, isHabitDue, shiftDay, type AppState, type Day, type Habit } from "@/store/model";

/** January still looks back at the year that just ended. */
export const recapYear = (today: Day) => Number(today.slice(0, 4)) - (today.slice(5, 7) === "01" ? 1 : 0);
/** Năm nay offers the recap only around New Year. */
export const isRecapSeason = (today: Day) => ["12", "01"].includes(today.slice(5, 7));

/** Longest run of due days recorded inside [from, to]. */
function bestStreak(habit: Habit, from: Day, to: Day) {
  const log = new Set(habit.log);
  let best = 0, run = 0;
  for (let day = [...habit.log].filter((entry) => entry >= from).sort()[0]; day && day <= to; day = shiftDay(day, 1)) {
    if (!isHabitDue(habit, day)) continue;
    run = log.has(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** The year in numbers, from records only. */
export function yearStats(state: AppState, year: number, today: Day) {
  const from = `${year}-01-01`, end = `${year}-12-31`;
  const to = end < today ? end : today;
  const inYear = (day?: Day): day is Day => !!day && day >= from && day <= to;
  const tasks = state.tasks.map((task) => task.doneAt).filter(inYear);
  const habits = state.habits.flatMap((habit) => habit.log.filter(inYear));
  const life = state.life.filter((item) => inYear(item.doneAt));
  const months = Array.from({ length: 12 }, () => 0);
  for (const day of [...tasks, ...habits]) months[Number(day.slice(5, 7)) - 1]++;
  const top = state.habits.map((habit) => ({ title: habit.title, days: bestStreak(habit, from, to) })).sort((a, b) => b.days - a.days)[0];
  return {
    year,
    tasks: tasks.length,
    habits: habits.length,
    activeDays: new Set([...tasks, ...habits, ...life.map((item) => item.doneAt!), ...state.metricLogs.map((entry) => entry.day).filter(inYear)]).size,
    months,
    busiest: months.indexOf(Math.max(...months)),
    streak: top?.days ? top : undefined,
    goals: state.goals.filter((goal) => goal.year === year && goal.status !== "paused").map((goal) => ({ id: goal.id, title: goal.title, done: goal.status === "done", ...goalProgress(state, goal) })),
    life: life.map((item) => ({ id: item.id, title: item.title, memory: item.memory, photo: item.photo, day: formatDay(item.doneAt!) })),
  };
}
export type YearStats = ReturnType<typeof yearStats>;
