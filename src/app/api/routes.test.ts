import { beforeEach, describe, expect, it, vi } from "vitest";
import { lock, seal } from "@/lib/googleLogin";
import { newSyncCode } from "@/lib/syncCode";
import { sha } from "@/lib/syncServer";
import { emptyState } from "@/store/seed";
import { shiftDay } from "@/store/model";
import { rows, sent } from "@/test/database";
import * as account from "./account/route";
import * as feedback from "./feedback/route";
import * as friends from "./friends/route";
import * as health from "./health/route";
import * as send from "./health/send/route";
import * as photo from "./photo/route";
import * as sync from "./sync/route";
import * as together from "./together/route";

/* Every route against a real Postgres. What matters most: a code never reads or changes what belongs to another one. */

type Route = (request: Request) => Promise<Response>;
let ip = 0;
async function call(route: Route, method: string, code?: string | null, body?: unknown, extra: Record<string, string> = {}, path = "") {
  const raw = body instanceof Uint8Array ? body as BodyInit : body === undefined ? undefined : JSON.stringify(body);
  const response = await route(new Request(`http://x/${path}`, { method, body: raw, headers: { "x-real-ip": `10.0.0.${ip}`, ...(code && { authorization: `Bearer ${code}` }), ...extra } }));
  return { status: response.status, body: response.headers.get("content-type")?.includes("json") ? await response.json() : await response.arrayBuffer() };
}
const state = (title: string, photos: string[] = []) => ({ ...emptyState(), tasks: [{ id: "t", title, focus: false }], life: photos.map((id) => ({ id, title: "x", photo: id })) });
const jpeg = new Uint8Array([0xff, 0xd8, 1, 2]);
let a = "", b = "";
beforeEach(async () => {
  for (const [key, value] of Object.entries({ DATABASE_URL: "postgresql://u:p@db.example.com/x", GOOGLE_CLIENT_ID: "app", GOOGLE_CLIENT_SECRET: "s", ACCOUNT_SECRET: "bí mật" })) vi.stubEnv(key, value);
  ip++; a = newSyncCode(); b = newSyncCode();
  await call(sync.PUT, "PUT", a, { version: 0, state: state("của A", ["photo-000a"]) });
  await call(sync.PUT, "PUT", b, { version: 0, state: state("của B", ["photo-000b"]) });
  sent.length = 0;
});
const title = async (code: string) => (await call(sync.GET, "GET", code)).body.state?.tasks[0].title;

describe("sync", () => {
  it("saves only for the code that asks, and only on top of the version it saw", async () => {
    expect((await call(sync.PUT, "PUT", a, { version: 1, state: state("A mới") })).body).toEqual({ version: 2 });
    expect([await title(a), await title(b)]).toEqual(["A mới", "của B"]);
    const late = await call(sync.PUT, "PUT", a, { version: 1, state: state("A cũ") });
    expect([late.status, late.body.version, late.body.state.tasks[0].title]).toEqual([409, 2, "A mới"]);
    expect((await call(sync.PUT, "PUT", a, { version: 0, state: state("A đè") })).status).toBe(409);
    expect((await call(sync.PUT, "PUT", newSyncCode(), { version: 3, state: state("x") })).status).toBe(404);
  });
  it("leaves the data out when the device already has this version", async () => {
    expect((await call(sync.GET, "GET", a, undefined, { "x-version": "1" })).body).toEqual({ version: 1 });
    for (const has of ["2", "0", "x", "-1", "99999999999"]) expect((await call(sync.GET, "GET", a, undefined, { "x-version": has })).body.state.tasks[0].title).toBe("của A");
  });
  it("moves everything to a new code, or nothing when that code is taken", async () => {
    const next = newSyncCode();
    await call(photo.PUT, "PUT", a, jpeg, {}, "?id=photo-000a");
    await rows("insert into account (id, owner, code) values ($1, $2, $3)", ["acc-move", sha(a), lock(a, "acc-move")]);
    expect((await call(sync.POST, "POST", a, { code: b })).status).toBe(500);
    expect([await title(a), await title(b)]).toEqual(["của A", "của B"]);
    expect((await call(sync.POST, "POST", a, { code: next })).status).toBe(200);
    expect([(await call(sync.GET, "GET", a)).status, await title(next), await title(b)]).toEqual([404, "của A", "của B"]);
    expect((await call(photo.GET, "GET", next, undefined, {}, "?id=photo-000a")).status).toBe(200);
    expect((await rows("select owner from account where id = 'acc-move'"))[0].owner).toBe(sha(next));
  });
});

describe("photo", () => {
  it("opens only with its own code and only takes photos for data that exists", async () => {
    expect((await call(photo.PUT, "PUT", a, jpeg, {}, "?id=photo-000a")).status).toBe(200);
    expect(new Uint8Array((await call(photo.GET, "GET", a, undefined, {}, "?id=photo-000a")).body)).toEqual(jpeg);
    expect((await call(photo.GET, "GET", b, undefined, {}, "?id=photo-000a")).status).toBe(404);
    expect((await call(photo.PUT, "PUT", newSyncCode(), jpeg, {}, "?id=photo-000a")).status).toBe(409);
  });
  it("keeps a photo a week after it left the data, and never touches another person's", async () => {
    await call(photo.PUT, "PUT", a, jpeg, {}, "?id=photo-000a"); await call(photo.PUT, "PUT", b, jpeg, {}, "?id=photo-000b");
    const gone = async (code: string) => (await rows("select gone_at is not null as gone from sync_photo where owner = $1", [sha(code)])).map((row) => row.gone);
    await call(sync.PUT, "PUT", a, { version: 1, state: state("bỏ ảnh") });
    expect([await gone(a), await gone(b)]).toEqual([[true], [false]]);
    await call(sync.PUT, "PUT", a, { version: 2, state: state("lấy lại", ["photo-000a"]) });
    expect(await gone(a)).toEqual([false]);
    await call(sync.PUT, "PUT", a, { version: 3, state: state("bỏ hẳn") });
    await rows("update sync_photo set gone_at = now() - interval '8 days' where owner = $1", [sha(a)]);
    await call(sync.PUT, "PUT", a, { version: 4, state: state("sau 8 ngày") });
    expect([await gone(a), await gone(b)]).toEqual([[], [false]]);
  });
});

describe("account", () => {
  const who = (sub: string) => ({ cookie: `gu_who=${seal("who", { sub, email: `${sub}@example.com` }, 60)}` });
  it("gives every device of one account the first code, and other accounts their own", async () => {
    expect((await call(account.POST, "POST", null, { code: a }, who("lan"))).body.code).toBe(a);
    expect((await call(account.POST, "POST", null, { code: b }, who("lan"))).body.code).toBe(a);
    expect((await call(account.POST, "POST", null, { code: b }, who("nam"))).body.code).toBe(b);
    expect((await call(account.POST, "POST", null, { code: b })).status).toBe(401);
  });
  it("deletes all of one person, nothing of the next, and nothing at all when a step fails", async () => {
    for (const code of [a, b]) {
      await call(photo.PUT, "PUT", code, jpeg, {}, "?id=photo-000a");
      await call(account.POST, "POST", null, { code }, who(code));
      await rows("insert into sync_health (owner, day, steps) values ($1, '2026-12-23', 5)", [sha(code)]);
    }
    const left = async (code: string) => (await rows(`select (select count(*) from sync_state where id = $1) + (select count(*) from sync_photo where owner = $1)
      + (select count(*) from sync_health where owner = $1) + (select count(*) from account where owner = $1) as n`, [sha(code)]))[0].n;
    await rows("create function broken() returns trigger language plpgsql as $$ begin raise exception 'broken'; end $$");
    await rows("create trigger broken before delete on sync_health for each row execute function broken()");
    expect((await call(account.DELETE, "DELETE", a)).status).toBe(500);
    expect(await left(a)).toBe(4);
    await rows("drop trigger broken on sync_health");
    expect((await call(account.DELETE, "DELETE", a)).status).toBe(200);
    expect([await left(a), await left(b)]).toEqual([0, 4]);
  });
});

describe("together", () => {
  const row = (name: string, percent = 10) => ({ name, percent, label: `${percent}%`, goal: { title: "Chạy 100km", year: 2026 } });
  it("shows names and progress to the group, never who holds which code", async () => {
    const [group, lan, nam] = [newSyncCode(), newSyncCode(), newSyncCode()];
    await call(together.PUT, "PUT", group, row("Lan"), { "x-member": lan });
    await call(together.PUT, "PUT", group, row("Nam", 40), { "x-member": nam });
    await call(together.PUT, "PUT", group, row("Lan", 50), { "x-member": lan });
    const seen = await call(together.GET, "GET", group, undefined, { "x-member": lan });
    expect(seen.body.mates).toEqual([{ name: "Lan", percent: 50, label: "50%", me: true }, { name: "Nam", percent: 40, label: "40%", me: false }]);
    expect((await call(together.GET, "GET", newSyncCode())).status).toBe(404);
    await call(together.DELETE, "DELETE", group, undefined, { "x-member": newSyncCode() });
    expect((await call(together.GET, "GET", group)).body.mates).toHaveLength(2);
    for (const me of [lan, nam]) await call(together.DELETE, "DELETE", group, undefined, { "x-member": me });
    expect((await call(together.GET, "GET", group)).status).toBe(404);
  });
  it("holds twelve", async () => {
    const group = newSyncCode(), all = [];
    for (let i = 0; i < 13; i++) all.push((await call(together.PUT, "PUT", group, row(`Bạn ${i}`), { "x-member": newSyncCode() })).status);
    expect(all.filter((status) => status === 200)).toHaveLength(12);
    expect(all.at(-1)).toBe(409);
  });
});

describe("health and feedback", () => {
  it("the Shortcut's code adds numbers for its owner only, and a day never goes down", async () => {
    const { sender } = (await call(health.GET, "GET", a)).body;
    const steps = (ma: string, buoc: number) => call(send.GET, "GET", null, undefined, {}, `?ma=${ma}&buoc=${buoc}`);
    expect([(await steps(sender, 5000)).status, (await steps(sender, 4000)).status, (await steps("0".repeat(32), 1)).status]).toEqual([200, 200, 401]);
    expect((await call(health.GET, "GET", a)).body.days).toMatchObject([{ day: "2026-12-23", steps: 5000 }]);
    expect((await call(health.GET, "GET", b)).body.days).toEqual([]);
    expect((await call(sync.GET, "GET", sender)).status).toBe(401);
  });
  it("keeps a message", async () => {
    expect((await call(feedback.POST, "POST", null, { message: "Dễ dùng lắm" })).status).toBe(201);
    expect((await rows("select message from feedback")).at(-1)).toEqual({ message: "Dễ dùng lắm" });
  });
});

describe("friends", () => {
  const today = "2026-12-23", ago = (days: number) => shiftDay(today, -days);
  const row = (days: string[] = []) => ({ day: today, habits: [{ title: "Chạy", done: days.includes(today) }], tasks: { done: 0, total: 2 }, days });
  let pair = "", lan = "", nam = "";
  const join = (me: string, name: string, days?: string[], code = pair) => call(friends.PUT, "PUT", code, { name, ...row(days) }, { "x-member": me });
  const look = async (me: string, code = pair) => (await call(friends.PATCH, "PATCH", null, { pairs: [{ code, me }] })).body.views[0];
  const act = (me: string, body: unknown) => call(friends.POST, "POST", pair, body, { "x-member": me });
  /** Both did something on each of these past days. */
  const history = (days: number[]) => rows("insert into friend_day select $1, m, d from unnest($2::text[]) m, unnest($3::text[]) d", [sha(pair), [sha(lan), sha(nam)], days.map(ago)]);
  beforeEach(async () => { [pair, lan, nam] = [newSyncCode(), newSyncCode(), newSyncCode()]; await join(lan, "Lan"); await join(nam, "Nam"); sent.length = 0; });

  it("is for two: a third learns nothing and changes nothing", async () => {
    const ha = newSyncCode();
    expect((await join(ha, "Hà")).status).toBe(409);
    expect(await look(ha)).toBeNull();
    expect((await call(friends.PATCH, "PATCH", null, { pairs: [{ code: pair, me: ha, name: "Hà" }], row: row([today]) })).body).toEqual({ views: [null] });
    expect((await act(ha, { nudge: 1 })).status).toBe(409);
    await call(friends.DELETE, "DELETE", pair, undefined, { "x-member": ha });
    const seen = await look(lan);
    expect(seen.friend).toEqual({ name: "Nam", done: false, habits: [{ title: "Chạy", done: false }], tasks: { done: 0, total: 2 } });
    expect(JSON.stringify(seen)).not.toMatch(new RegExp([nam, sha(nam), pair].join("|")));
    expect((await call(friends.GET, "GET", pair)).status).toBe(409);
  });
  it("answers all friends in one call, with as many statements as for one", async () => {
    const other = newSyncCode();
    await join(lan, "Lan", [], other); sent.length = 0;
    const pairs = [{ code: pair, me: lan, name: "Lan" }, { code: newSyncCode(), me: lan, name: "Lan" }, { code: other, me: lan }];
    const { views } = (await call(friends.PATCH, "PATCH", null, { pairs, row: row([today]) })).body;
    expect([views[0].friend.name, views[1], views[2].friend]).toEqual(["Nam", null, null]);
    expect(sent.filter((query) => !query.startsWith("delete from api_use"))).toHaveLength(5);
    // Only where a name went along was the day written.
    expect([(await look(nam)).friend.done, await rows("select 1 from friend_day where pair = $1", [sha(other)])]).toEqual([true, []]);
  });
  it("counts a day once both did something, and takes it back when one undoes", async () => {
    await join(lan, "Lan", [today]);
    expect(await look(lan)).toMatchObject({ streak: 0, week: [] });
    await join(nam, "Nam", [today, ago(5)]);
    expect(await look(lan)).toMatchObject({ streak: 1, week: [today], friend: { done: true } });
    await join(nam, "Nam", []);
    expect(await look(lan)).toMatchObject({ streak: 0, week: [] });
  });
  it("sums a long history up once and keeps counting on from there", async () => {
    await history(Array.from({ length: 100 }, (_, day) => day + 1));
    expect((await look(lan)).streak).toBe(100);
    expect(await rows("select day, streak from friend_streak where pair = $1", [sha(pair)])).toEqual([{ day: ago(7), streak: 94 }]);
    // Older days are no longer read: without them the answer stays.
    await rows("delete from friend_day where pair = $1 and day <= $2", [sha(pair), ago(7)]);
    await join(lan, "Lan", [today, ago(1)]); await join(nam, "Nam", [today, ago(1)]);
    expect((await look(lan)).streak).toBe(101);
    vi.setSystemTime(new Date("2026-12-26T10:00:00+07:00"));
    expect((await look(lan))).toMatchObject({ streak: 0, rescue: 0 });
  });
  it("rescues yesterday, twice a month at most", async () => {
    await history([2, 3, 4, 5]);
    expect(await look(lan)).toMatchObject({ streak: 0, rescue: 4, savesLeft: 2 });
    expect((await act(lan, { rescue: true })).body.view).toMatchObject({ streak: 4, savesLeft: 1 });
    expect((await act(nam, { rescue: true })).body.view.savesLeft).toBe(1);
    await rows("delete from friend_save where pair = $1", [sha(pair)]);
    await rows("insert into friend_save values ($1, $2), ($1, $3)", [sha(pair), ago(10), ago(12)]);
    expect(await look(lan)).toMatchObject({ rescue: 0, savesLeft: 0 });
    expect((await act(lan, { rescue: true })).body.view.streak).toBe(0);
  });
  it("nudges three times a day", async () => {
    const all = []; for (let i = 0; i < 4; i++) all.push((await act(lan, { nudge: 1 })).status);
    expect(all).toEqual([200, 200, 200, 409]);
    expect(await look(nam)).toMatchObject({ nudge: { words: 1 }, nudgesLeft: 3 });
    expect(await look(lan)).toMatchObject({ nudge: null, nudgesLeft: 0 });
  });
  it("ends the streak when one leaves, and the place is free again", async () => {
    await history(Array.from({ length: 30 }, (_, day) => day + 1)); await look(lan);
    await call(friends.DELETE, "DELETE", pair, undefined, { "x-member": nam });
    expect(await look(lan)).toMatchObject({ streak: 0, friend: null });
    expect((await call(friends.GET, "GET", pair)).body).toEqual({ from: "Lan" });
    await call(friends.DELETE, "DELETE", pair, undefined, { "x-member": lan });
    for (const table of ["mate", "day", "save", "nudge", "streak"]) expect(await rows(`select 1 from friend_${table} where pair = $1`, [sha(pair)])).toEqual([]);
  });
  it("refuses what is not in shape", async () => {
    const bad = [null, {}, { pairs: [] }, { pairs: [{ code: "x", me: lan }] }, { pairs: [null] }, { pairs: [{ code: 5, me: {} }] }, { pairs: [{ code: pair, me: lan, name: "Lan" }], row: {} }];
    for (const body of bad) expect((await call(friends.PATCH, "PATCH", null, body)).status).toBe(400);
  });
});

describe("limits", () => {
  it("one code cannot use up the turns of others behind the same address", async () => {
    await rows("delete from api_use");
    await call(sync.GET, "GET", a);
    await rows("update api_use set count = 300 where count = 1");
    expect([(await call(sync.GET, "GET", a)).status, (await call(sync.GET, "GET", b)).status]).toEqual([429, 200]);
  });
  it("forty people behind one address can all start, but not without end", async () => {
    for (let i = 0; i < 40; i++) expect((await call(sync.PUT, "PUT", newSyncCode(), { version: 0, state: state("x") })).status).toBe(200);
    await rows("update api_use set count = 2990 where count > 40");
    const all = []; for (let i = 0; i < 12; i++) all.push((await call(sync.GET, "GET", newSyncCode())).status);
    expect([all[0], all.at(-1)]).toEqual([404, 429]);
  });
});
