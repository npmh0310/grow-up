import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { vietnamDate } from "@/lib/dates";
import { LEVELS, NUDGES } from "@/lib/streak";
import { dayProgress, isHabitDue, shiftDay, type AppState, type Day, type Friend } from "./model";

/** What /api/friends answers. */
export interface FriendView {
  day: Day; streak: number; rescue: number; savesLeft: number; /** Evening, and today is not done by both. */ late: boolean; week: Day[]; nudgesLeft: number;
  nudge: { at: string; words: number } | null;
  /** Null until someone took the invitation. */
  friend: { name: string; done: boolean; habits: { title: string; done: boolean }[]; tasks: { done: number; total: number } } | null;
}
/** Shown on top of the page, one at a time. */
export type Notice = { key: string; name: string } & ({ kind: "streak"; streak: number; levelUp: boolean; /** `name` is a group. */ group?: boolean } | { kind: "nudge"; text: string });
export interface Friends {
  /** Last known answer by friend id; also there while offline. */
  views: Record<string, FriendView>;
  notice: Notice | null;
  closeNotice: () => void;
  /** Return an error message, or null when it worked. */
  nudge: (friend: Friend, words: number) => Promise<string | null>;
  rescue: (friend: Friend) => Promise<string | null>;
}

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
/** By "code.me": `row` is what the server has from this device, `view` its last answer, `lit` and `poked` what was already announced. */
const KEY = "growup:friends";
interface Kept { row?: string; view?: FriendView; lit?: Day; poked?: string }
const read = (): Record<string, Kept> => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };
function keep(key: string, change: Kept | null) {
  const all = read();
  if (change) all[key] = { ...all[key], ...change }; else delete all[key];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* asked again next time */ }
}
const keyOf = ({ code, me }: Friend) => `${code}.${me}`;

export const didSomething = (state: AppState, day: Day) => state.tasks.some((task) => task.doneAt === day) || state.habits.some((habit) => habit.log.includes(day));

/** Everything a friend gets: habit names, only the number of tasks, and on which of the last two days something was finished. */
export function friendRow(state: AppState, name: string, today: Day) {
  return {
    name, day: today,
    habits: state.habits.filter((habit) => isHabitDue(habit, today) || habit.log.includes(today)).slice(0, 30).map((habit) => ({ title: habit.title, done: habit.log.includes(today) })),
    tasks: dayProgress(state, today).tasks,
    days: [today, shiftDay(today, -1)].filter((day) => didSomething(state, day)),
  };
}

/** How a pair stands today; an answer from an earlier day says nothing about this one. */
export function standing(state: AppState, view: FriendView | undefined, today: Day) {
  const mine = didSomething(state, today);
  const theirs = view?.day === today && !!view.friend?.done;
  return { mine, theirs, both: mine && theirs, waiting: !view?.friend };
}

async function call(friend: Pick<Friend, "code"> & Partial<Friend>, method = "GET", body?: unknown): Promise<{ status: number; error?: string; view?: FriendView; from?: string }> {
  try {
    const response = await fetch("/api/friends", { method, cache: "no-store", headers: { authorization: `Bearer ${friend.code}`, ...(friend.me && { "x-member": friend.me }), "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const answer = await response.json();
    return { ...answer, status: response.status, error: response.ok ? undefined : answer.error ?? FAILED };
  } catch { return { status: 0, error: FAILED }; }
}
/** Every pair at once; a name goes along where the server's copy is out of date. Rows differ only by that name. */
async function callAll(asked: { friend: Friend; row: ReturnType<typeof friendRow>; changed: boolean }[]): Promise<{ views?: (FriendView | null)[] }> {
  const pairs = asked.map(({ friend: { code, me, name }, changed }) => ({ code, me, name: changed ? name : undefined }));
  const row = asked.some(({ changed }) => changed) ? asked[0].row : undefined;
  try {
    const response = await fetch("/api/friends", { method: "PATCH", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify({ pairs, row }) });
    return response.ok ? await response.json() : {};
  } catch { return {}; }
}
/** Who sent an invitation. */
export const readInvite = (code: string) => call({ code });

/** Reports a post, a chat line (by id) or a person (by handle). Returns an error message or null. */
export async function sendReport(code: string, kind: "post" | "person" | "note", id: string, reason: string) {
  try {
    const response = await fetch("/api/report", { method: "POST", cache: "no-store", headers: { authorization: `Bearer ${code}`, "content-type": "application/json" }, body: JSON.stringify({ kind, id, reason }) });
    return response.ok ? null : ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? FAILED;
  } catch { return FAILED; }
}

/** Opens or joins a pair; returns an error message or null. */
export async function sendFriend(state: AppState, friend: Friend) {
  // Not remembered here: a run already going would take a pair it does not know for one that was left.
  return (await call(friend, "PUT", friendRow(state, friend.name, vietnamDate(new Date())))).error ?? null;
}

/** Gives up a pair that never made it into the data. */
export const leaveFriend = (friend: Friend) => call(friend, "DELETE");

/** What `view` brings that was not announced yet. */
function newsOf(friend: Friend, view: FriendView, today: Day): Notice[] {
  const key = keyOf(friend), { lit, poked } = read()[key] ?? {}, news: Notice[] = [];
  if (!view.friend || view.day !== today) return news;
  const { name } = view.friend;
  if (view.nudge && view.nudge.at !== poked) {
    keep(key, { poked: view.nudge.at });
    news.push({ key: `${key}.${view.nudge.at}`, kind: "nudge", name, text: NUDGES[view.nudge.words] ?? NUDGES[0] });
  }
  if (view.week.includes(today) && lit !== today) {
    keep(key, { lit: today });
    news.push({ key: `${key}.${today}`, kind: "streak", name, streak: view.streak, levelUp: view.streak > 1 && LEVELS.some((level) => level.from === view.streak) });
  }
  return news;
}

/** Sends what changed and, with `all`, asks for the rest, in one call; leaves pairs that are no longer in the data. */
export async function friendsOnce(state: AppState, all: boolean, take: (friend: Friend, view: FriendView, news: Notice[]) => void) {
  const today = vietnamDate(new Date()), kept = read(), known = Object.keys(kept);
  const asked = state.friends.map((friend) => {
    const row = friendRow(state, friend.name, today), raw = JSON.stringify(row);
    return { friend, row, raw, changed: kept[keyOf(friend)]?.row !== raw };
  }).filter(({ changed }) => changed || all);
  const { views } = asked.length ? await callAll(asked) : {};
  // Null: the server does not know this side, so it is sent on its own, which opens or joins the pair.
  if (views) await Promise.all(asked.map(async ({ friend, row, raw, changed }, i) => {
    const known = views[i], view = known ?? (await call(friend, "PUT", row)).view;
    if (!view) return;
    keep(keyOf(friend), changed || !known ? { row: raw, view } : { view });
    take(friend, view, newsOf(friend, view, today));
  }));
  // The sample may stand in for unreadable data, so it never ends a pair.
  for (const key of state.sample ? [] : known) {
    if (state.friends.some((friend) => keyOf(friend) === key)) continue;
    const [code, me] = key.split(".");
    if ((await call({ code, me }, "DELETE")).status === 200) keep(key, null);
  }
}

const EVERY = 60_000;

/** Keeps pairs in step: shortly after each change, when the app or network comes back, and once a minute while it is open. */
export function useFriends(state: AppState | null): Friends {
  const [views, setViews] = useState<Friends["views"]>({});
  const [notices, setNotices] = useState<Notice[]>([]);
  const latest = useRef(state);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const take = useCallback((friend: Friend, view: FriendView, news: Notice[] = []) => {
    setViews((shown) => ({ ...shown, [friend.id]: view }));
    if (news.length) setNotices((shown) => [...shown, ...news]);
  }, []);
  const run = useCallback((all: boolean) => { queue.current = queue.current.then(() => latest.current ? friendsOnce(latest.current, all, take) : undefined); }, [take]);
  // The ids, so ticking a task does not start the minute over.
  const ids = state?.friends.map((friend) => friend.id).join();

  useEffect(() => {
    latest.current = state;
    if (!state) return;
    const timer = setTimeout(run, 1200, false);
    return () => clearTimeout(timer);
  }, [state, run]);

  useEffect(() => {
    if (!ids) return;
    const kept = read();
    setViews(Object.fromEntries(latest.current!.friends.flatMap((friend) => { const view = kept[keyOf(friend)]?.view; return view ? [[friend.id, view]] : []; })));
    const wake = () => { if (!document.hidden) run(true); };
    wake();
    const timer = setInterval(wake, EVERY);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [ids, run]);

  const post = useCallback(async (friend: Friend, body: unknown) => {
    const { error, view } = await call(friend, "POST", body);
    if (view) { keep(keyOf(friend), { view }); take(friend, view); }
    return error ?? null;
  }, [take]);
  return useMemo(() => ({
    views, notice: notices[0] ?? null,
    closeNotice: () => setNotices(([, ...rest]) => rest),
    nudge: (friend: Friend, words: number) => post(friend, { nudge: words }),
    rescue: (friend: Friend) => post(friend, { rescue: true }),
  }), [views, notices, post]);
}
