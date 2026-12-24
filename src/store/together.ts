import { useEffect, useRef } from "react";
import { parseSyncCode } from "@/lib/syncCode";
import { formatNumber, goalProgress, metricValue, type AppState, type Goal } from "./model";

export interface Mate { name: string; percent: number; label: string; me: boolean }
export interface SharedGoal { goal: Pick<Goal, "title" | "year" | "metric">; mates: Mate[] }
type Shared = Goal & { together: NonNullable<Goal["together"]> };

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
/** Last row the server has from this device, by "code.me". Kept so leaving still happens after being offline or closed. */
const SENT_KEY = "growup:together";
const readSent = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(SENT_KEY) ?? "{}"); } catch { return {}; } };
function writeSent(key: string, row: string | undefined) {
  try { localStorage.setItem(SENT_KEY, JSON.stringify({ ...readSent(), [key]: row })); } catch { /* sent again next time */ }
}

/** The code in a pasted invitation, link or bare code. */
export const parseInvite = (text: string) => parseSyncCode(text.match(/moi=([^\s&]+)/)?.[1] ?? text);
/** After "#", so the code never reaches server logs. */
export const inviteLink = (code: string) => `${location.origin}/preview/year#moi=${code}`;

/** What friends see of a goal. */
export function mateRow(state: AppState, goal: Goal) {
  const { percent, label } = goalProgress(state, goal);
  return { percent, label: goal.metric ? `${formatNumber(metricValue(state, goal))} ${goal.metric.unit}` : label };
}

const call = (code: string, me?: string, init?: RequestInit) =>
  fetch("/api/together", { cache: "no-store", ...init, headers: { authorization: `Bearer ${code}`, ...(me && { "x-member": me }), "content-type": "application/json" } });

/** The shared goal, or an error message. */
export async function readShared(code: string, me?: string): Promise<SharedGoal | string> {
  try {
    const response = await call(code, me);
    const body = await response.json();
    return response.ok ? body : body.error;
  } catch { return FAILED; }
}
const rowOf = (state: AppState, goal: Shared) => JSON.stringify({ name: goal.together.name, ...mateRow(state, goal) });
const keyOf = ({ together }: Shared) => `${together.code}.${together.me}`;

/** Sends our row; returns an error message or null. */
export async function sendRow(state: AppState, goal: Shared): Promise<string | null> {
  const row = rowOf(state, goal);
  const metric = goal.metric && { start: goal.metric.start, target: goal.metric.target, unit: goal.metric.unit };
  try {
    const response = await call(goal.together.code, goal.together.me, { method: "PUT", body: JSON.stringify({ ...JSON.parse(row), goal: { title: goal.title, year: goal.year, metric } }) });
    if (!response.ok) return (await response.json()).error ?? FAILED;
    writeSent(keyOf(goal), row);
    return null;
  } catch { return FAILED; }
}

/** Brings the server in line with this device: changed rows go out, goals deleted or no longer shared are left. */
export async function shareOnce(state: AppState) {
  const goals = state.goals.filter((goal): goal is Shared => !!goal.together);
  const sent = readSent();
  for (const goal of goals) if (sent[keyOf(goal)] !== rowOf(state, goal)) await sendRow(state, goal);
  for (const key of Object.keys(sent)) {
    if (goals.some((goal) => keyOf(goal) === key)) continue;
    const [code, me] = key.split(".");
    const left = await call(code, me, { method: "DELETE" }).catch(() => null);
    if (left?.ok) writeSent(key, undefined);
  }
}

/** Runs `shareOnce` shortly after each change, and when the app or the network comes back. */
export function useShare(state: AppState | null) {
  const latest = useRef(state);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    latest.current = state;
    if (!state) return;
    const run = () => { queue.current = queue.current.then(() => shareOnce(latest.current!)); };
    const wake = () => { if (!document.hidden) run(); };
    const timer = setTimeout(run, 1200);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [state]);
}
