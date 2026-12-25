/** Calendar day in Vietnam time, YYYY-MM-DD. */
export type Day = string;

export interface Goal {
  id: string;
  title: string;
  why?: string;
  year: number;
  status: "active" | "paused" | "done";
  /** Omitted: the goal is simply done or not. */
  metric?: { start: number; target: number; unit: string; /** Fills itself from the phone's distance, days from `from` on. */ health?: { take: "sum" | "max"; from: Day } };
  lifeId?: string;
  /** Shared with friends: they see `name` and progress, nothing else. `me` proves which row is ours and is never shown to them. */
  together?: { code: string; me: string; name: string };
}
/** Order inside `AppState.milestones` is the order of the route. */
export interface Milestone { id: string; goalId: string; title: string; doneAt?: Day }
export interface MetricLog { id: string; goalId: string; day: Day; value: number; note?: string; /** Distance of that day already counted in `value`; only on entries made by health.ts. */ km?: number }
export interface Task {
  id: string;
  title: string;
  note?: string;
  /** Planned day; omitted means not scheduled yet. */
  day?: Day;
  doneAt?: Day;
  focus: boolean;
  goalId?: string;
  milestoneId?: string;
}
export interface Habit {
  id: string;
  title: string;
  icon: string;
  /** Omitted means every day; 0 is Sunday. */
  weekdays?: number[];
  goalId?: string;
  /** Ticks itself on days from `from` on with at least `min` steps. */
  steps?: { min: number; from: Day };
  since: Day;
  log: Day[];
  /** Paused spans, `to` exclusive; an open span means paused now. */
  pauses?: { from: Day; to?: Day }[];
}
export interface LifeItem { id: string; title: string; area?: string; doneAt?: Day; memory?: string; /** Id in photoStore and /api/photo. */ photo?: string }
/** One sentence about a day, keyed by that day. */
export interface Line { id: Day; text: string; photo?: string }
/** To oneself, unreadable in the app before `opensOn`. */
export interface Letter { id: string; text: string; photo?: string; writtenOn: Day; opensOn: Day; openedAt?: Day }
/** Someone to keep a streak with. They see `name`, today's habits and how many tasks, never a task's text. `me` proves which side is ours. */
export interface Friend { id: string; code: string; me: string; name: string }
/** One per week, keyed by its Monday. */
export interface Review { id: Day; answers: [string, string, string] }

export interface AppState {
  version: 1;
  /** True until the user clears the sample data. */
  sample: boolean;
  priorityGoalId?: string;
  goals: Goal[];
  milestones: Milestone[];
  metricLogs: MetricLog[];
  tasks: Task[];
  habits: Habit[];
  life: LifeItem[];
  reviews: Review[];
  lines: Line[];
  letters: Letter[];
  friends: Friend[];
  /** For the life map; `lifeYears` is only how many rows it draws. */
  birth?: Day;
  lifeYears?: number;
  /** Day the weekly review was last opened from Home; Home does not offer that week again. */
  quietSince?: Day;
  /** Time of the newest phone numbers already used, so removing a tick they made sticks. */
  healthAt?: string;
}

export const MAX_FOCUS = 3;
export const AREAS = ["Sức khỏe", "Học tập", "Công việc", "Tài chính", "Mối quan hệ", "Tinh thần", "Trải nghiệm"];

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/* Days: arithmetic at noon UTC so no timezone can move the date. */
export const shiftDay = (day: Day, days: number): Day => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const weekdayOf = (day: Day) => new Date(`${day}T12:00:00Z`).getUTCDay();
export const mondayOf = (day: Day): Day => shiftDay(day, -((weekdayOf(day) + 6) % 7));
/** Monday to Sunday of the week holding `day`. */
export const weekOf = (day: Day): Day[] => Array.from({ length: 7 }, (_, i) => shiftDay(mondayOf(day), i));
export const formatDay = (day: Day, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "numeric" }) =>
  new Intl.DateTimeFormat("vi-VN", { ...options, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
/** "Hôm nay", "Ngày mai", "Hôm qua" or a short date. */
export function relativeDay(day: Day, today: Day) {
  if (day === today) return "Hôm nay";
  if (day === shiftDay(today, 1)) return "Ngày mai";
  if (day === shiftDay(today, -1)) return "Hôm qua";
  return formatDay(day);
}

export const daysBetween = (from: Day, to: Day) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/* Life map: one row per year of age, 52 weeks counted from the birthday. */
export const LIFE_YEARS = 80;
/** The same date `age` years later; 29 February falls on 1 March in other years. */
export function birthdayAt(birth: Day, age: number): Day {
  const [year, month, date] = birth.split("-").map(Number);
  return new Date(Date.UTC(year + age, month - 1, date, 12)).toISOString().slice(0, 10);
}
/** Row and column of a day. The last column also takes the one or two days left over. */
export function lifeWeek(birth: Day, day: Day) {
  const years = Number(day.slice(0, 4)) - Number(birth.slice(0, 4));
  const age = birthdayAt(birth, years) > day ? years - 1 : years;
  return { age, week: Math.min(51, Math.floor(daysBetween(birthdayAt(birth, age), day) / 7)) };
}
export const weeksLived = (birth: Day, today: Day) => Math.floor(daysBetween(birth, today) / 7) + 1;

/** Lines written on this date in earlier years, newest first. */
export const linesOnThisDay = (state: AppState, day: Day) =>
  state.lines.filter((line) => line.id < day && line.id.slice(5) === day.slice(5)).sort((a, b) => b.id.localeCompare(a.id));
/** Every photo the data still points at. */
export const photosOf = (state: AppState) => [...state.life, ...state.lines, ...state.letters].flatMap((item) => item.photo ?? []);

/* Habits */
export const isPaused = (habit: Habit, day: Day) => !!habit.pauses?.some((span) => span.from <= day && (!span.to || day < span.to));
export function isHabitDue(habit: Habit, day: Day) {
  return !isPaused(habit, day) && (!habit.weekdays || habit.weekdays.includes(weekdayOf(day)));
}
/** Consecutive due days recorded, walking back from `day`; a still-open `day` counts from the one before. */
export function habitStreak(habit: Habit, day: Day) {
  const earliest = [...habit.log].sort()[0];
  let cursor = habit.log.includes(day) ? day : shiftDay(day, -1);
  let streak = 0;
  for (; earliest && cursor >= earliest; cursor = shiftDay(cursor, -1)) {
    if (!isHabitDue(habit, cursor)) continue;
    if (!habit.log.includes(cursor)) break;
    streak++;
  }
  return streak;
}
/** Recorded / due days in [from, to], ignoring days before the habit existed. `due` 0 means no data. */
export function habitRate(habit: Habit, from: Day, to: Day) {
  let due = 0, done = 0;
  for (let day = from > habit.since ? from : habit.since; day <= to; day = shiftDay(day, 1)) {
    if (!isHabitDue(habit, day)) continue;
    due++;
    if (habit.log.includes(day)) done++;
  }
  return { due, done };
}
export type DayMark = "done" | "missed" | "rest" | "paused" | "none";
/** How one day of a habit looks in the year grid. "none": not started, still open today, or ahead. */
export function dayMark(habit: Habit, day: Day, today: Day): DayMark {
  if (habit.log.includes(day)) return "done";
  if (day < habit.since || day > today) return "none";
  if (isPaused(habit, day)) return "paused";
  if (!isHabitDue(habit, day)) return "rest";
  return day === today ? "none" : "missed";
}
const WEEKDAY_NAMES = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export const weekdayName = (weekday: number) => WEEKDAY_NAMES[weekday];
export const scheduleLabel = (habit: Pick<Habit, "weekdays">) =>
  !habit.weekdays ? "Hằng ngày" : [1, 2, 3, 4, 5, 6, 0].filter((d) => habit.weekdays!.includes(d)).map(weekdayName).join(" · ");

/* Tasks */
export const isOverdue = (task: Task, today: Day) => !task.doneAt && !!task.day && task.day < today;
/** What belongs on `day`: today also carries unfinished earlier work; past days show what got done. */
export function tasksOn(state: AppState, day: Day, today: Day) {
  return state.tasks.filter((task) => task.doneAt ? task.doneAt === day : day >= today && !!task.day && (day === today ? task.day <= today : task.day === day));
}
export const focusCount = (state: AppState, today: Day) => tasksOn(state, today, today).filter((task) => task.focus).length;

/* Goals */
/** Hidden: 100 things, goals and tasks are three separate lists. Links saved earlier stay in the data. */
export const SHOW_LINKS: boolean = false;
/** Hidden: a goal holds its tasks directly. Saved milestones stay in the data. */
export const SHOW_MILESTONES: boolean = false;
export const milestonesOf = (state: AppState, goalId: string) => SHOW_MILESTONES ? state.milestones.filter((entry) => entry.goalId === goalId) : [];
export const currentMilestone = (state: AppState, goalId: string) => milestonesOf(state, goalId).find((entry) => !entry.doneAt);
/** Newest first; entries of the same day keep the last one written on top. */
export const metricLogsOf = (state: AppState, goalId: string) =>
  state.metricLogs.filter((entry) => entry.goalId === goalId).reverse().sort((a, b) => b.day.localeCompare(a.day));
export const metricValue = (state: AppState, goal: Goal) => metricLogsOf(state, goal.id)[0]?.value ?? goal.metric?.start ?? 0;

export interface GoalProgress { percent: number; label: string; empty: boolean }
export function goalProgress(state: AppState, goal: Goal): GoalProgress {
  if (goal.metric) {
    const { start, target, unit } = goal.metric;
    const value = metricValue(state, goal);
    const share = target === start ? 0 : (value - start) / (target - start);
    return { percent: Math.round(Math.min(Math.max(share, 0), 1) * 100), label: `${formatNumber(value)}/${formatNumber(target)} ${unit}`, empty: false };
  }
  if (!SHOW_LINKS) return { percent: goal.status === "done" ? 100 : 0, label: { active: "Đang làm", paused: "Tạm dừng", done: "Đã xong" }[goal.status], empty: true };
  const tasks = state.tasks.filter((task) => task.goalId === goal.id);
  const done = tasks.filter((task) => task.doneAt).length;
  return tasks.length ? { percent: Math.round((done / tasks.length) * 100), label: `${done}/${tasks.length} việc`, empty: false } : { percent: 0, label: "Chưa có việc", empty: true };
}
export const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(value);

export const activeGoals = (state: AppState) => state.goals.filter((goal) => goal.status === "active");
/** The chosen goal, or the first active one when the choice is gone or not active. */
export const priorityGoal = (state: AppState) => activeGoals(state).find((goal) => goal.id === state.priorityGoalId) ?? activeGoals(state)[0];

/** Only for SHOW_LINKS. The one next step of a goal: work already in today first, then undated, then planned for later. */
export function nextStep(state: AppState, goalId: string, today: Day): Task | undefined {
  const current = currentMilestone(state, goalId)?.id;
  const rank = (task: Task) => (!task.day ? 2 : task.day > today ? 4 : 0) + (current && task.milestoneId === current ? 0 : 1);
  return state.tasks.filter((task) => task.goalId === goalId && !task.doneAt).sort((a, b) => rank(a) - rank(b))[0];
}

/** Only for SHOW_LINKS. A goal's next step and how many of its tasks are done. Each task is either done or not. */
export function stepGroup(state: AppState, goalId: string, today: Day) {
  const step = nextStep(state, goalId, today);
  const milestoneId = step ? step.milestoneId : currentMilestone(state, goalId)?.id;
  const tasks = state.tasks.filter((task) => task.goalId === goalId && (!SHOW_MILESTONES || task.milestoneId === milestoneId));
  return { step, milestone: milestonesOf(state, goalId).find((entry) => entry.id === milestoneId), total: tasks.length, done: tasks.filter((task) => task.doneAt).length };
}

/** What counts for today, tasks and habits apart, and how many are finished. */
export function dayProgress(state: AppState, today: Day) {
  const tasks = tasksOn(state, today, today);
  const habits = state.habits.filter((habit) => isHabitDue(habit, today) || habit.log.includes(today));
  return {
    tasks: { total: tasks.length, done: tasks.filter((task) => task.doneAt).length },
    habits: { total: habits.length, done: habits.filter((habit) => habit.log.includes(today)).length },
  };
}
/** Titles of what was finished on a day. */
export const doneOn = (state: AppState, day: Day) => [...new Set([
  ...state.habits.filter((habit) => habit.log.includes(day)), ...[...state.tasks, ...state.milestones, ...state.life].filter((item) => item.doneAt === day),
].map((item) => item.title))];
export const weekActivity = (state: AppState, day: Day) => weekOf(day).map((date) => ({
  day: date,
  tasks: state.tasks.filter((task) => task.doneAt === date).length,
  habits: state.habits.filter((habit) => habit.log.includes(date)).length,
}));

/** The list aims at 100 things and grows with whoever writes more. */
export const lifeGoal = (state: AppState) => Math.max(100, state.life.length);

/* Life */
export type LifeStatus = "want" | "doing" | "done";
export const lifeStatus = (state: AppState, item: LifeItem): LifeStatus =>
  item.doneAt ? "done" : SHOW_LINKS && state.goals.some((goal) => goal.lifeId === item.id && goal.status !== "done") ? "doing" : "want";

/* Week in review, computed from records only. */
export function weekStats(state: AppState, monday: Day, today: Day) {
  const sunday = shiftDay(monday, 6);
  const until = sunday < today ? sunday : today;
  const inWeek = (day?: Day) => !!day && day >= monday && day <= sunday;
  const rates = state.habits.map((habit) => habitRate(habit, monday, until));
  return {
    tasksDone: state.tasks.filter((task) => inWeek(task.doneAt)),
    milestonesDone: state.milestones.filter((entry) => inWeek(entry.doneAt)),
    habitsDue: rates.reduce((sum, rate) => sum + rate.due, 0),
    habitsDone: rates.reduce((sum, rate) => sum + rate.done, 0),
    metrics: state.goals.filter((goal) => goal.metric && state.metricLogs.some((log) => log.goalId === goal.id && inWeek(log.day))).map((goal) => {
      const logs = metricLogsOf(state, goal.id);
      return { goal, from: logs.find((log) => log.day < monday)?.value ?? goal.metric!.start, to: logs.find((log) => inWeek(log.day))!.value };
    }),
  };
}

const STALE_DAYS = 7;

/** True when a measured goal has gone a week without a new number. */
export function isStale(state: AppState, goal: Goal, today: Day) {
  const last = metricLogsOf(state, goal.id)[0]?.day;
  return !!goal.metric && !!last && last <= shiftDay(today, -STALE_DAYS);
}
