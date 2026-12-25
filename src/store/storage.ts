import { isPhotoId } from "@/lib/photo";
import type { AppState } from "./model";

export const STORAGE_KEY = "growup:v1";
/** Unreadable data is moved here instead of being overwritten. */
export const BACKUP_KEY = "growup:v1:hong";

const is = {
  str: (v: unknown) => typeof v === "string",
  num: (v: unknown) => typeof v === "number" && Number.isFinite(v),
  bool: (v: unknown) => typeof v === "boolean",
  day: (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)),
};
type Check = (v: unknown) => boolean;
const opt = (check: Check): Check => (v) => v === undefined || check(v);
const arr = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const obj = (shape: Record<string, Check>): Check => (v) =>
  typeof v === "object" && v !== null && Object.entries(shape).every(([key, check]) => check((v as Record<string, unknown>)[key]));

const valid = obj({
  version: (v) => v === 1,
  sample: is.bool,
  priorityGoalId: opt(is.str),
  goals: arr(obj({ id: is.str, title: is.str, why: opt(is.str), year: is.num, status: (v) => ["active", "paused", "done"].includes(v as string), metric: opt(obj({ start: is.num, target: is.num, unit: is.str, health: opt(obj({ take: (v) => v === "sum" || v === "max", from: is.day })) })), lifeId: opt(is.str), together: opt(obj({ code: is.str, me: is.str, name: is.str })) })),
  milestones: arr(obj({ id: is.str, goalId: is.str, title: is.str, doneAt: opt(is.day) })),
  metricLogs: arr(obj({ id: is.str, goalId: is.str, day: is.day, value: is.num, note: opt(is.str), km: opt(is.num) })),
  tasks: arr(obj({ id: is.str, title: is.str, note: opt(is.str), day: opt(is.day), doneAt: opt(is.day), focus: is.bool, goalId: opt(is.str), milestoneId: opt(is.str) })),
  habits: arr(obj({ id: is.str, title: is.str, icon: is.str, weekdays: opt(arr((v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6)), goalId: opt(is.str), steps: opt(obj({ min: is.num, from: is.day })), since: is.day, log: arr(is.day), pauses: opt(arr(obj({ from: is.day, to: opt(is.day) }))) })),
  life: arr(obj({ id: is.str, title: is.str, area: opt(is.str), doneAt: opt(is.day), memory: opt(is.str), photo: opt(isPhotoId) })),
  reviews: arr(obj({ id: is.day, answers: (v) => arr(is.str)(v) && (v as unknown[]).length === 3 })),
  lines: arr(obj({ id: is.day, text: is.str, photo: opt(isPhotoId) })),
  letters: arr(obj({ id: is.str, text: is.str, photo: opt(isPhotoId), writtenOn: is.day, opensOn: is.day, openedAt: opt(is.day) })),
  friends: arr(obj({ id: is.str, code: is.str, me: is.str, name: is.str })),
  birth: opt(is.day),
  lifeYears: opt((v) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 150),
  quietSince: opt(is.day),
  healthAt: opt(is.str),
});

const uniqueIds = (state: AppState) => [state.goals, state.milestones, state.metricLogs, state.tasks, state.habits, state.life, state.reviews, state.lines, state.letters, state.friends]
  .every((list) => new Set(list.map((item) => item.id)).size === list.length);

/** Longest state that syncs. This device keeps two copies, and browsers stop near 5 million characters. */
export const MAX_SYNC_LENGTH = 2_000_000;

/** The stored or imported state, or null when it is not readable as one. */
export function parseState(raw: string): AppState | null {
  try {
    const read: unknown = JSON.parse(raw);
    // Data saved before these lists existed lacks them.
    const data: unknown = typeof read === "object" && read !== null ? { lines: [], letters: [], friends: [], ...read } : read;
    return valid(data) && uniqueIds(data as AppState) ? (data as AppState) : null;
  } catch {
    return null;
  }
}
