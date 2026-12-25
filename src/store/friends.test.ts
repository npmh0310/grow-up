import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { parseInvite } from "./invite";
import { newSyncCode } from "@/lib/syncCode";
import { friendRow, friendsOnce, type FriendView, type Notice } from "./friends";
import type { AppState } from "./model";
import { emptyState, sampleState } from "./seed";
import { parseState } from "./storage";
import { mergeStates } from "./sync";

const today = "2026-12-23";
const friend = { id: "f", code: newSyncCode(), me: newSyncCode(), name: "Lan" };
const state = (done = false): AppState => ({ ...emptyState(), friends: [friend],
  tasks: [{ id: "t", title: "việc riêng tư", note: "ghi chú riêng tư", day: today, focus: false, doneAt: done ? today : undefined }],
  habits: [{ id: "h", title: "Đi bộ", icon: "👟", since: today, log: [] }] });
const view = (change: Partial<FriendView> = {}): FriendView => ({ day: today, streak: 1, rescue: 0, savesLeft: 2, late: false, week: [], nudgesLeft: 3, nudge: null, friend: { name: "Nam", done: true, habits: [], tasks: { done: 0, total: 0 } }, ...change });

/** `now` is the pair as the server knows it, null when it does not. */
let calls: string[] = [], now: FriendView | null, online = true;
beforeEach(() => {
  calls = []; online = true; now = view(); localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async (_: string, init: RequestInit) => {
    if (!online) throw new Error("offline");
    const pairs = init.method === "PATCH" ? JSON.parse(String(init.body)).pairs as { name?: string }[] : [];
    calls.push(pairs.length ? pairs.map((pair) => pair.name ? "send" : "ask").join("+") : init.method!);
    expect(String(init.body)).not.toMatch(/riêng tư/);
    return Response.json(pairs.length ? { views: pairs.map(() => now) } : { view: now ?? view() });
  }));
});
afterEach(() => vi.unstubAllGlobals());
const run = async (from: AppState, all = false) => { const news: Notice[] = []; await friendsOnce(from, all, (_, __, found) => news.push(...found)); return news; };

it("a friend gets habit names and the number of tasks, never what a task says", () => {
  const row = friendRow(state(true), "Lan", today);
  expect(row).toEqual({ name: "Lan", day: today, habits: [{ title: "Đi bộ", done: false }], tasks: { done: 1, total: 1 }, days: [today] });
});
it("sends once per change, and asks only when told to", async () => {
  await run(state()); await run(state()); await run(state(), true); await run(state(true));
  expect(calls).toEqual(["send", "ask", "send"]);
});
it("leaves nobody while the sample stands in for unreadable data", async () => {
  await run(state());
  await run(sampleState(today), true);
  expect(calls).toEqual(["send"]);
});
it("sends again when the server lost this side, and leaves removed friends even after being offline", async () => {
  await run(state());
  now = null; await run(state(), true);
  now = view(); await run(state());
  online = false; await run(emptyState());
  online = true; await run(emptyState()); await run(emptyState());
  expect(calls).toEqual(["send", "ask", "PUT", "DELETE"]);
});
it("asks for all friends in one call and sends only where something changed", async () => {
  const more = ["g", "h"].map((id) => ({ ...friend, id, me: newSyncCode() }));
  await run(state());
  await run({ ...state(), friends: [friend, ...more] }, true);
  expect(calls).toEqual(["send", "ask+send+send"]);
});
it("announces a kept day, a new colour and a nudge once each", async () => {
  now = view({ streak: 7, week: [today], nudge: { at: "1", words: 1 } });
  expect(await run(state(true))).toMatchObject([{ kind: "nudge", name: "Nam", text: "Đừng để lửa tắt" }, { kind: "streak", streak: 7, levelUp: true }]);
  expect(await run(state(true), true)).toEqual([]);
  now = view({ streak: 7, week: [today], nudge: { at: "2", words: 0 } });
  expect(await run(state(true), true)).toMatchObject([{ kind: "nudge" }]);
});
it("reads an invitation from a link or a bare code", () => {
  expect(parseInvite("ban", `Cùng mình giữ chuỗi nhé. https://a.b/ban-be#ban=${friend.code}`)).toBe(friend.code);
  expect(parseInvite("ban", friend.code.toLowerCase())).toBe(friend.code);
  expect(parseInvite("ban", "chào")).toBeNull();
});
it("data saved before friends existed still opens, and syncing keeps friends added on either device", () => {
  const old: Partial<AppState> = emptyState(); delete old.friends;
  expect(parseState(JSON.stringify(old))?.friends).toEqual([]);
  const other = { ...friend, id: "g", me: newSyncCode() };
  expect(mergeStates(emptyState(), { ...emptyState(), friends: [friend] }, { ...emptyState(), friends: [other] }).friends.map((entry) => entry.id).sort()).toEqual(["f", "g"]);
});
