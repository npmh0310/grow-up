import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST, PUT } from "@/app/api/sync/route";
import { newSyncCode, parseSyncCode, showSyncCode } from "@/lib/syncCode";
import type { AppState, Habit } from "./model";
import { emptyState, sampleState } from "./seed";
import { MAX_SYNC_LENGTH, STORAGE_KEY } from "./storage";
import { forgetBase, mergeStates, readLink, syncOnce, writeLink } from "./sync";

// The two statements that matter, on a map instead of Postgres.
const db = vi.hoisted(() => new Map<string, { version: number; state: string }>());
vi.mock("@neondatabase/serverless", () => ({ neon: () => Object.assign(async (parts: TemplateStringsArray, ...values: never[]) => {
  const text = parts.join("?");
  if (text.includes("api_use")) return [{ count: 1 }];
  if (text.startsWith("insert")) { const [id, state] = values; if (db.has(id)) return []; db.set(id, { version: 1, state }); return [{ version: 1 }]; }
  if (text.startsWith("update sync_state set id")) { const [to, id] = values; const row = db.get(id); if (!row) return []; db.delete(id); db.set(to, row); return [{ id: to }]; }
  if (text.startsWith("update sync_state")) { const [state, id, version] = values; const row = db.get(id); if (row?.version !== version) return []; db.set(id, { version: row!.version + 1, state }); return [db.get(id)]; }
  if (text.startsWith("select version")) { const row = db.get(values.at(-1)!); return row ? [row] : []; }
  return [];
}, { transaction: (all: Promise<unknown>[]) => Promise.all(all) }) }));

const online = async (_: string, init: RequestInit) => (init.method === "PUT" ? PUT : GET)(new Request("http://x/api/sync", { method: init.method, headers: init.headers, body: init.body }));
beforeEach(() => { db.clear(); localStorage.clear(); vi.stubEnv("DATABASE_URL", "postgres://test"); vi.stubGlobal("fetch", vi.fn(online)); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

/** One browser: its own storage, swapped in while it is used. */
function phone(state: AppState) {
  let store: Record<string, string> = {};
  const device = { now: state, state: () => device.now, save: (next: AppState) => { device.now = next; localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); return true; } };
  const inside = async <T,>(work: () => T | Promise<T>) => {
    localStorage.clear();
    for (const [key, value] of Object.entries(store)) localStorage.setItem(key, value);
    const result = await work();
    store = { ...localStorage };
    return result;
  };
  return { device, inside, sync: () => inside(() => syncOnce(device)), link: (code: string) => inside(() => writeLink({ code, version: 0, base: null })) };
}
const task = (id: string, title = id) => ({ id, title, focus: false });
const habit = (log: string[]): Habit => ({ id: "h", title: "Đi bộ", icon: "x", since: "2026-01-01", log });
const titles = (state: AppState) => state.tasks.map((entry) => entry.title).sort();

it("two devices end up with the same data after both changed while apart", async () => {
  const code = newSyncCode();
  const a = phone({ ...emptyState(), tasks: [task("1"), task("2")], habits: [habit(["2026-12-01"])] });
  const b = phone(emptyState());
  await a.link(code); await b.link(code);
  expect([await a.sync(), await b.sync()]).toEqual(["ok", "ok"]);
  expect(titles(b.device.now)).toEqual(["1", "2"]);

  a.device.now = { ...a.device.now, tasks: [task("1", "sửa ở A"), task("3")], habits: [habit(["2026-12-01", "2026-12-02"])] };
  b.device.now = { ...b.device.now, tasks: [{ ...task("1"), note: "ghi ở B" } as never, task("2"), task("4")], habits: [habit(["2026-12-03"])] };
  await a.sync(); await b.sync(); await a.sync();
  expect(a.device.now).toEqual(b.device.now);
  // Settled: neither has anything left to send.
  vi.mocked(fetch).mockClear();
  await b.sync(); await a.sync();
  expect(vi.mocked(fetch).mock.calls.map(([, init]) => init!.method)).toEqual(["GET", "GET"]);
  expect(titles(a.device.now)).toEqual(["3", "4", "sửa ở A"]);
  expect(a.device.now.tasks[0]).toMatchObject({ title: "sửa ở A", note: "ghi ở B" });
  expect([...a.device.now.habits[0].log].sort()).toEqual(["2026-12-02", "2026-12-03"]);
});

it("an edit survives a deletion on the other device", () => {
  const base = { ...emptyState(), tasks: [task("1")] };
  expect(titles(mergeStates(base, { ...base, tasks: [task("1", "đổi")] }, emptyState()))).toEqual(["đổi"]);
  expect(titles(mergeStates(base, base, emptyState()))).toEqual([]);
});

it("joining drops the sample but keeps what the user added to it", async () => {
  const code = newSyncCode();
  const a = phone({ ...emptyState(), tasks: [task("mine")] });
  const sample = sampleState("2026-12-24");
  const b = phone({ ...sample, tasks: [...sample.tasks, task("own")] });
  await a.link(code); await b.link(code);
  await a.sync(); await b.sync();
  expect(b.device.now).toMatchObject({ sample: false, goals: [], habits: [] });
  expect(titles(b.device.now)).toEqual(["mine", "own"]);
});

it("a device that lost its data takes it back instead of deleting it everywhere", async () => {
  const code = newSyncCode();
  const a = phone({ ...emptyState(), tasks: [task("1")] });
  await a.link(code); await a.sync();
  a.device.now = sampleState("2026-12-24");
  await a.inside(forgetBase);
  await a.sync();
  expect(titles(a.device.now)).toEqual(["1"]);
});

it("offline keeps changes for later; the server stores no readable code and refuses bad input", async () => {
  const code = newSyncCode();
  const a = phone({ ...emptyState(), tasks: [task("1")] });
  await a.link(code); await a.sync();
  vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
  a.device.now = { ...a.device.now, tasks: [task("1"), task("2")] };
  expect(await a.sync()).toBe("offline");
  expect(await a.sync()).toBe("ok");
  const [[id, row]] = [...db];
  expect(id).not.toContain(code);
  expect(titles(JSON.parse(row.state))).toEqual(["1", "2"]);
  const status = async (auth: string, init?: RequestInit) => (await (init ? PUT : GET)(new Request("http://x", { ...init, headers: { authorization: `Bearer ${auth}` } }))).status;
  expect(await status("abc")).toBe(401);
  expect(await status(newSyncCode())).toBe(404);
  expect(await status(code, { method: "PUT", body: '{"version":2,"state":{}}' })).toBe(400);
});

it("reads a code the way people type it", () => {
  const code = newSyncCode();
  expect(parseSyncCode(` ${showSyncCode(code).toLowerCase()} `)).toBe(code);
  expect(parseSyncCode("OIL0".repeat(6))).toBe("0110".repeat(6));
  expect(parseSyncCode("abc")).toBeNull();
});

it("a changed code moves the data and closes the old one, even when the answer never came", async () => {
  const [code, next] = [newSyncCode(), newSyncCode()];
  const a = phone({ ...emptyState(), tasks: [task("1")] });
  const b = phone(emptyState());
  await a.link(code); await b.link(code);
  await a.sync(); await b.sync();
  // Asked for the new code, then lost the network: the phone only knows that it asked.
  await a.inside(() => writeLink({ ...readLink()!, next }));
  const move = (from: string, to: string) => POST(new Request("http://x", { method: "POST", headers: { authorization: `Bearer ${from}` }, body: JSON.stringify({ code: to }) }));
  expect((await move(code, next)).status).toBe(200);

  a.device.now = { ...a.device.now, tasks: [task("1"), task("2")] };
  expect(await a.sync()).toBe("ok");
  expect(await a.inside(() => [readLink()!.code, readLink()!.next])).toEqual([next, undefined]);
  expect(titles(JSON.parse([...db.values()][0].state))).toEqual(["1", "2"]);
  // The other device stops syncing and keeps its data.
  expect(await b.sync()).toBe("ok");
  expect(await b.inside(readLink)).toBeNull();
  expect(titles(b.device.now)).toEqual(["1"]);
  expect([(await move(code, newSyncCode())).status, (await move(next, "abc")).status]).toEqual([404, 400]);
});

it("too much data is said, not sent", async () => {
  const a = phone({ ...emptyState(), tasks: [task("1", "x".repeat(MAX_SYNC_LENGTH))] });
  await a.link(newSyncCode());
  expect(await a.sync()).toBe("full");
  expect(fetch).not.toHaveBeenCalled();
});
