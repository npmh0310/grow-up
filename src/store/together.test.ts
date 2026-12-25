import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { parseInvite } from "./invite";
import { newSyncCode, showSyncCode } from "@/lib/syncCode";
import type { AppState } from "./model";
import { emptyState, sampleState, withoutSample } from "./seed";
import { shareOnce } from "./together";

const calls: string[] = [];
let online = true;
beforeEach(() => {
  calls.length = 0; online = true; localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async (_: string, init: RequestInit) => {
    if (!online) throw new Error("offline");
    calls.push(`${init.method} ${init.body ? JSON.parse(init.body as string).label : ""}`.trim());
    if (init.body) expect(init.body).not.toMatch(/riêng tư|"me"/);
    return Response.json({ ok: true });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const withKm = (km: number): AppState => ({ ...emptyState(),
  goals: [{ id: "g", title: "Chạy", why: "riêng tư", year: 2026, status: "active", metric: { start: 0, target: 10, unit: "km" }, together: { code: newCode, me: newMe, name: "Lan" } }, { id: "h", title: "riêng tư", year: 2026, status: "active" }],
  metricLogs: [{ id: "l", goalId: "g", day: "2026-12-24", value: km, note: "riêng tư" }] });
const [newCode, newMe] = [newSyncCode(), newSyncCode()];

it("sends only name and progress, once per change", async () => {
  await shareOnce(withKm(3)); await shareOnce(withKm(3)); await shareOnce(withKm(4.5));
  expect(calls).toEqual(["PUT 3 km", "PUT 4,5 km"]);
});
it("leaves when the goal is gone, even if it was offline at the time", async () => {
  await shareOnce(withKm(3));
  online = false; await shareOnce(emptyState());
  online = true; await shareOnce(emptyState()); await shareOnce(emptyState());
  expect(calls).toEqual(["PUT 3 km", "DELETE"]);
  await shareOnce(withKm(3)); // undo
  expect(calls.at(-1)).toBe("PUT 3 km");
});
it("reads an invitation from a link, a message or a bare code", () => {
  for (const text of [`Cùng làm nhé. https://x.vn/nam-nay#moi=${newCode}`, showSyncCode(newCode), `#moi=${newCode}`]) expect(parseInvite("moi", text)).toBe(newCode);
  expect(parseInvite("moi", "https://x.vn")).toBeNull();
});
it("joining drops the sample and keeps what the user added", () => {
  const state = sampleState("2026-12-24");
  state.tasks.push({ id: "own", title: "Của tôi", focus: false });
  expect(withoutSample(state)).toEqual({ ...emptyState(), tasks: [state.tasks.at(-1)] });
});
