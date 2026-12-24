import { formatNumber, isHabitDue, metricValue, type AppState, type Day } from "./model";
import { readLink, type Device, type SyncResult } from "./sync";

/** One day as the phone last reported it. */
export interface HealthDay { day: Day; steps: number | null; km: number | null; at: string }
export interface HealthInfo { sender: string; days: HealthDay[] }

/** Ticks habits and moves distance goals. Using the same days again changes nothing. */
export function applyHealth(state: AppState, days: HealthDay[]): AppState {
  const fresh = days.filter((entry) => entry.at > (state.healthAt ?? "")).sort((a, b) => a.day.localeCompare(b.day));
  if (!fresh.length) return state;
  let next: AppState = { ...state, healthAt: fresh.map((entry) => entry.at).sort().at(-1) };
  for (const { day, steps, km } of fresh) {
    next = { ...next, habits: next.habits.map((habit) =>
      habit.steps && (steps ?? 0) >= habit.steps.min && day >= habit.steps.from && isHabitDue(habit, day) && !habit.log.includes(day) ? { ...habit, log: [...habit.log, day] } : habit) };
    for (const goal of next.goals) {
      const health = goal.metric?.health;
      if (!health || !km || goal.status !== "active" || day < health.from) continue;
      const id = `health-${goal.id}-${day}`;
      const old = next.metricLogs.find((log) => log.id === id);
      const now = metricValue(next, goal);
      // The day may be reported twice, with more the second time: only the difference is added.
      const value = health.take === "max" ? km : Math.round((now + km - (old?.km ?? 0)) * 100) / 100;
      if (value <= now) continue;
      next = { ...next, metricLogs: [...next.metricLogs.filter((log) => log.id !== id), { id, goalId: goal.id, day, value, km, note: `iPhone: ${formatNumber(km)} km` }] };
    }
  }
  return next;
}

export async function readHealth(code: string): Promise<HealthInfo | null> {
  const response = await fetch("/api/health", { cache: "no-store", headers: { authorization: `Bearer ${code}` } });
  return response.ok ? response.json() : null;
}

export async function pullHealth(device: Device): Promise<SyncResult> {
  const { habits, goals } = device.state();
  const code = readLink()?.code;
  if (!code || !(habits.some((habit) => habit.steps) || goals.some((goal) => goal.metric?.health))) return "ok";
  try {
    const info = await readHealth(code);
    if (!info) return "error";
    const before = device.state();
    const after = applyHealth(before, info.days);
    return after === before || device.save(after) ? "ok" : "error";
  } catch { return "offline"; }
}
