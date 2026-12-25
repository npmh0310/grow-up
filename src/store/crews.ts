import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LEVELS, NUDGES } from "@/lib/streak";
import type { Notice } from "./friends";
import type { AppState, Day } from "./model";
import type { Someone } from "./people";
import { dropPictures } from "./pictures";

/** What /api/crew answers. Only the user's own items carry an id. */
export interface Item { id?: string; title: string; done: boolean }
export interface Mate { /** Names someone inside one group. */ key: string; name: string; mine: boolean; rest: boolean; items: Item[]; hearts: number; liked: boolean; nudgesLeft: number; /** Part of the shared goal this week. */ gave: number }
export interface Note { id: string; mine: boolean; name: string; /** `done`: said by the app when someone finished all their `words` tasks. */ kind: "text" | "done"; words: string; photo: boolean; at: string }
export interface Crew {
  id: string; name: string; unread: number; streak: number; /** Today counts already. */ kept: boolean; /** May take others out. */ owner: boolean;
  pool: { title: string; goal: number; unit: string } | null; mates: Mate[];
  before: { day: Day; items: { id: string; title: string; done: boolean }[]; /** Can still be finished. */ open: boolean } | null;
  nudge: { name: string; words: number; at: string } | null; last: Omit<Note, "id"> | null;
}
interface View { day: Day; crews: Crew[]; /** Who can be taken in, and which groups of the user they are in. */ friends: (Someone & { crews: string[] })[] }
export interface Crews {
  /** Null without an account, or before the first answer. */
  view: View | null;
  /** Why there is no answer at all yet. */
  problem: string | null;
  /** Messages of the group being watched; null until they came. */
  notes: Note[] | null;
  notice: Notice | null;
  closeNotice: () => void;
  /** Keeps one group and its messages fresh while its page is open. */
  watch: (crew: string | null) => void;
  /** One of the things /api/crew takes. Returns an error message, or null when it worked. */
  send: (body: Record<string, unknown>) => Promise<string | null>;
}

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
/** Last answer without messages, with the sync code it belongs to, and what was already announced. writeAccount(null) removes it. */
export const CREWS_KEY = "growup:crews";
interface Kept { code: string; view?: View; told: Record<string, { lit?: Day; poked?: string }> }
const read = (code: string): Kept => { try { const kept = JSON.parse(localStorage.getItem(CREWS_KEY)!); if (kept?.code === code) return kept; } catch { /* starts empty */ } return { code, told: {} }; };
const write = (kept: Kept) => { try { localStorage.setItem(CREWS_KEY, JSON.stringify(kept)); } catch { /* asked again next time */ } };

export const photoPath = (note: Pick<Note, "id">) => `/api/crew?photo=${note.id}`;
export const allDone = ({ items }: Pick<Mate, "items">) => items.length > 0 && items.every((item) => item.done);

/** Whether a habit or task was finished by the end of `day`; undefined when it is no longer here. */
export function finished(state: AppState, id: string, day: Day) {
  const habit = state.habits.find((entry) => entry.id === id);
  if (habit) return habit.log.includes(day);
  const task = state.tasks.find((entry) => entry.id === id);
  return task && !!task.doneAt && task.doneAt <= day;
}
/** What this device knows better than the server about what the user brought, today and yesterday. */
export function ticksOf(state: AppState, view: View) {
  return view.crews.flatMap((crew) => {
    const today = { day: view.day, items: crew.mates.find((mate) => mate.mine)?.items ?? [] };
    return [today, ...(crew.before?.open ? [crew.before] : [])].flatMap(({ day, items }) => {
      const wrong = items.flatMap(({ id, done }) => { const now = id && finished(state, id, day); return typeof now === "boolean" && now !== done ? [{ id, now }] : []; });
      return wrong.length ? [{ crew: crew.id, day, done: wrong.filter(({ now }) => now).map(({ id }) => id), open: wrong.filter(({ now }) => !now).map(({ id }) => id) }] : [];
    });
  });
}
/** What `view` brings that was not announced yet; `told` remembers it. */
function newsOf(view: View, told: Kept["told"]): Notice[] {
  return view.crews.flatMap((crew) => {
    const { lit, poked } = told[crew.id] ?? {}, news: Notice[] = [];
    if (crew.nudge && crew.nudge.at !== poked) news.push({ key: `${crew.id}.${crew.nudge.at}`, kind: "nudge", name: crew.nudge.name, text: NUDGES[crew.nudge.words] ?? NUDGES[0] });
    if (crew.kept && lit !== view.day) news.push({ key: `${crew.id}.${view.day}`, kind: "streak", name: crew.name, group: true, streak: crew.streak, levelUp: crew.streak > 1 && LEVELS.some((level) => level.from === crew.streak) });
    if (news.length) told[crew.id] = { lit: crew.kept ? view.day : lit, poked: crew.nudge?.at ?? poked };
    return news;
  });
}

const EVERY = 60_000;
// shortcut: asking every 5 s while a group is open, a push channel when many groups chat at once.
const EVERY_OPEN = 5_000;

/** The user's groups. `code` is the sync code while signed in, null otherwise: then nothing here runs. */
export function useCrews(state: AppState | null, code: string | null, today: Day): Crews {
  const [answer, setAnswer] = useState<{ code: string; view: View } | null>(null);
  const [notes, setNotes] = useState<{ crew: string; list: Note[] } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [watched, watch] = useState<string | null>(null);
  const open = useRef(watched);
  const turn = useRef(0), sending = useRef(0), tag = useRef(""), told = useRef("");

  const ask = useCallback(async (body?: Record<string, unknown>): Promise<string | null> => {
    if (!code) return "Bạn đăng nhập trước nhé.";
    // A look taken while something is being sent could show how it was before.
    if (!body && sending.current) return null;
    const chat = open.current, mine = ++turn.current;
    if (body) sending.current++;
    try {
      const response = await fetch(body ? "/api/crew" : `/api/crew?chat=${chat ?? ""}&have=${tag.current}`, {
        method: body ? "POST" : "GET", cache: "no-store", headers: { authorization: `Bearer ${code}`, "content-type": "application/json" },
        body: body && JSON.stringify({ crew: chat ?? undefined, ...body, chat: !!chat && (body.crew ?? chat) === chat }),
      });
      const fresh = await response.json() as { error?: string; tag?: string; notes?: Note[] } & Partial<View>;
      if (!response.ok) return fresh.error ?? FAILED;
      // Unchanged, or an older answer than the one shown.
      if (!fresh.crews || mine !== turn.current) return null;
      const view: View = { day: fresh.day!, crews: fresh.crews, friends: fresh.friends! }, kept = read(code);
      const news = newsOf(view, kept.told);
      write({ ...kept, view });
      tag.current = fresh.tag!;
      setAnswer({ code, view });
      if (news.length) setNotices((shown) => [...shown, ...news]);
      if (chat && chat === open.current && (!body || (body.crew ?? chat) === chat)) {
        dropPictures("/api/crew?photo=", new Set(fresh.notes!.map(photoPath)));
        setNotes({ crew: chat, list: fresh.notes! });
      }
      return null;
    } catch { return FAILED; } finally { if (body) sending.current--; }
  }, [code]);

  useEffect(() => {
    if (!code) return;
    const { view } = read(code);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external store
    if (view) setAnswer((shown) => shown?.code === code ? shown : { code, view });
  }, [code]);

  const some = !!answer?.view.crews.length;
  useEffect(() => {
    open.current = watched;
    tag.current = "";
    if (!code) return;
    const wake = () => { if (!document.hidden) void ask().then(setProblem); };
    wake();
    // Without a group there is nothing to wait for; being taken into one shows the next time the app is opened.
    const timer = watched || some ? setInterval(wake, watched ? EVERY_OPEN : EVERY) : undefined;
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [code, watched, some, today, ask]);

  const view = answer && answer.code === code ? answer.view : null;
  useEffect(() => {
    if (!state || !view) return;
    const ticks = ticksOf(state, view), raw = JSON.stringify(ticks);
    // Said once: when the server keeps another answer, asking again and again would not change it.
    if (!ticks.length) { told.current = ""; return; }
    if (raw === told.current) return;
    const timer = setTimeout(() => { told.current = raw; void ask({ ticks }).then((problem) => { if (problem) told.current = ""; }); }, 1200);
    return () => clearTimeout(timer);
  }, [state, view, ask]);

  return useMemo(() => ({
    view, problem, notes: notes && notes.crew === watched ? notes.list : null, notice: notices[0] ?? null,
    closeNotice: () => setNotices(([, ...rest]) => rest),
    watch, send: ask,
  }), [view, problem, notes, watched, notices, ask]);
}
