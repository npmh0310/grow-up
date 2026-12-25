import { beforeEach, describe, expect, it, vi } from "vitest";
import { lock, seal } from "@/lib/googleLogin";
import { newSyncCode } from "@/lib/syncCode";
import { vietnamDate } from "@/lib/dates";
import { sha } from "@/lib/syncServer";
import { emptyState } from "@/store/seed";
import { shiftDay } from "@/store/model";
import { rows, sent } from "@/test/database";
import * as account from "./account/route";
import * as crews from "./crew/route";
import * as feedback from "./feedback/route";
import * as friends from "./friends/route";
import * as health from "./health/route";
import * as send from "./health/send/route";
import * as person from "./person/route";
import * as photo from "./photo/route";
import * as news from "./post/route";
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

describe("person", () => {
  type Known = Record<"asks" | "asked" | "blocked", { handle: string; code: string }[]> & { me: unknown };
  let lan = "", nam = "", run = 0;
  const signIn = (code: string) => call(account.POST, "POST", null, { code }, { cookie: `gu_who=${seal("who", { sub: code, email: "x@example.com" }, 60)}` });
  const post = (code: string, body: unknown) => call(person.POST, "POST", code, body);
  const save = (code: string, handle: string, name: string, open = true) => call(person.PUT, "PUT", code, { handle, name, open });
  const look = async (code: string, pairs: unknown[] = []): Promise<Known> => (await call(person.PATCH, "PATCH", code, { pairs })).body.known;
  const row = { day: "2026-12-23", habits: [], tasks: { done: 0, total: 0 }, days: [] };
  const side = (code = newSyncCode()) => ({ code, me: newSyncCode() });
  const enter = (at: { code: string; me: string }) => call(friends.PUT, "PUT", at.code, { name: "x", ...row }, { "x-member": at.me });
  /** Lan opens a pair and asks for Nam. */
  const ask = async () => { const mine = side(); await enter(mine); return { mine, ...await post(a, { ask: nam, ...mine }) }; };
  beforeEach(async () => {
    [lan, nam] = [`lan${++run}`, `nam${run}`];
    for (const code of [a, b]) await signIn(code);
    await save(a, lan, "Lan"); await save(b, nam, "Nam");
  });

  it("needs an account and a name of one's own, and no two people share one", async () => {
    const stranger = newSyncCode();
    expect([(await call(person.PATCH, "PATCH", stranger, { pairs: [] })).status, (await save(stranger, "ai.do", "Ai")).status, (await post(stranger, { find: nam })).status]).toEqual([403, 403, 403]);
    expect((await save(a, nam.toUpperCase(), "Giả")).status).toBe(409);
    expect((await save(a, lan, "Lan Anh", false)).body.known.me).toEqual({ handle: lan, name: "Lan Anh", open: false });
    expect((await save(a, "có dấu", "Lan")).status).toBe(400);
  });
  it("finds only the exact name, only of those who allow it, and never says who they are", async () => {
    expect((await post(a, { find: `@${nam}` })).body).toEqual({ found: { handle: nam, name: "Nam", standing: "new" } });
    expect((await post(a, { find: nam.slice(0, -1) })).status).toBe(404);
    await save(b, nam, "Nam", false);
    expect((await post(a, { find: nam })).status).toBe(404);
  });
  it("asking, accepting: the receiver gets the pair's code, and then they are friends", async () => {
    const { mine } = await ask();
    expect((await look(a)).asked).toEqual([{ handle: nam, name: "Nam", code: mine.code }]);
    expect((await look(b)).asks).toEqual([{ handle: lan, name: "Lan", code: mine.code }]);
    expect(JSON.stringify(await rows("select * from friend_ask"))).not.toContain(mine.code);
    expect((await post(b, { ask: lan, ...side() })).status).toBe(409);
    const theirs = side(mine.code);
    expect((await enter(theirs)).status).toBe(200);
    expect([(await look(b, [theirs])).asks, (await look(a)).asked]).toEqual([[], []]);
    expect((await post(a, { find: nam })).body.found.standing).toBe("friend");
  });
  it("only sends a pair the asker holds", async () => {
    const theirs = side(); await enter(theirs);
    expect((await post(a, { ask: nam, code: theirs.code, me: newSyncCode() })).status).toBe(409);
    expect((await look(b)).asks).toEqual([]);
  });
  it("a refusal is not told, and a block hides the person", async () => {
    const { mine } = await ask();
    expect((await post(b, { drop: lan })).body.known.asks).toEqual([]);
    expect((await look(a)).asked).toHaveLength(1);
    expect((await ask()).status).toBe(409);
    expect((await post(b, { block: lan })).body.known.blocked).toEqual([{ handle: lan, name: "Lan" }]);
    await call(friends.DELETE, "DELETE", mine.code, undefined, { "x-member": mine.me });
    expect([(await post(a, { find: nam })).body, (await ask()).status]).toEqual([{ error: "Không thấy tên riêng này." }, 404]);
    await post(b, { unblock: lan });
    expect((await ask()).status).toBe(200);
  });
  it("deleting the account takes profile, invitations and pairs along, and another device cannot bring a pair back", async () => {
    const { mine } = await ask(), theirs = side(mine.code);
    await enter(theirs); await look(a, [mine]);
    const other = side(); await enter(other); await look(a, [other]);
    expect((await call(account.DELETE, "DELETE", a)).status).toBe(200);
    expect((await post(b, { find: lan })).status).toBe(404);
    expect(await rows("select member from friend_mate where pair = any($1)", [[sha(mine.code), sha(other.code)]])).toEqual([{ member: sha(theirs.me) }]);
    expect((await enter(mine)).status).toBe(410);
  });

  const show = (code: string, id: string, extra: object = {}) => call(news.PUT, "PUT", code, { id, title: "Chạy 4km", words: "mệt", photo: Buffer.from(jpeg).toString("base64"), ...extra });
  const feed = async (code: string) => (await call(news.GET, "GET", code)).body.posts as { id: string; name: string; mine: boolean; likes: number; liked: boolean; streak: number | null }[];
  const open = async (code: string, id: string) => (await call(news.GET, "GET", code, undefined, {}, `?id=${id}`)).status;
  const like = async (code: string, id: string, on = true) => (await call(news.POST, "POST", code, { like: id, on })).status;
  it("a photo is seen and liked only by people who follow each other, and only its author removes it", async () => {
    const id = `post-${run}-aaaa`;
    expect((await show(a, id)).status).toBe(200);
    const { mine } = await ask(), theirs = side(mine.code);
    // One follows, the other has not followed back.
    expect([await feed(b), await open(b, id), await like(b, id)]).toEqual([[], 404, 404]);
    await enter(theirs); await look(b, [theirs]);
    expect(await feed(b)).toMatchObject([{ id, name: "Lan", mine: false, likes: 0, photo: true, title: "Chạy 4km" }]);
    expect([await open(b, id), await like(b, id), await like(b, id)]).toEqual([200, 200, 200]);
    expect(await feed(a)).toMatchObject([{ mine: true, likes: 1, liked: false }]);
    await call(news.DELETE, "DELETE", b, undefined, {}, `?id=${id}`);
    expect(await feed(a)).toHaveLength(1);
    await post(b, { block: lan });
    expect([await feed(b), await open(b, id)]).toEqual([[], 404]);
    await post(b, { unblock: lan });
    await call(friends.DELETE, "DELETE", mine.code, undefined, { "x-member": mine.me });
    expect([await feed(b), await open(b, id)]).toEqual([[], 404]);
    await call(news.DELETE, "DELETE", a, undefined, {}, `?id=${id}`);
    expect(await feed(a)).toEqual([]);
  });
  it("takes only small pictures of something, a few a day, and shows them for 30 days", async () => {
    const id = (n: number) => `post-${run}-${n}000`;
    expect([(await show(a, id(0), { photo: "aaaa" })).status, (await show(a, id(0), { title: " " })).status, (await show(a, "../x")).status, (await show(a, id(0), { photo: "/9j/".repeat(100_000) })).status, (await show(newSyncCode(), id(0))).status]).toEqual([400, 400, 400, 413, 403]);
    const sent = await Promise.all(Array.from({ length: 13 }, (_, n) => show(a, id(n))));
    expect(sent.filter((one) => one.status === 200)).toHaveLength(10);
    // Sent again after a lost answer.
    expect([(await show(a, id(0))).status, (await show(a, id(99))).status, (await feed(a)).length]).toEqual([200, 409, 10]);
    await rows("update post set created_at = now() - interval '31 days' where id = $1", [id(0)]);
    expect(await feed(a)).toHaveLength(9);
  });
  it("a new flame colour is news once, for both", async () => {
    const { mine } = await ask(), theirs = side(mine.code), today = vietnamDate(new Date());
    await enter(theirs); await look(a, [mine]); await look(b, [theirs]);
    for (const at of [mine, theirs]) for (let day = 0; day < 7; day++) await rows("insert into friend_day (pair, member, day) values ($1, $2, $3)", [sha(at.code), sha(at.me), shiftDay(today, -day)]);
    for (let i = 0; i < 2; i++) await call(friends.PATCH, "PATCH", null, { pairs: [mine] });
    expect((await feed(a)).map((one) => [one.mine, one.streak]).sort()).toEqual([[false, 7], [true, 7]]);
  });

  describe("groups", () => {
    type Mate = { key: string; name: string; mine: boolean; rest: boolean; items: { id?: string; title: string; done: boolean }[]; hearts: number; liked: boolean; nudgesLeft: number; gave: number };
    type Crew = { id: string; name: string; unread: number; streak: number; kept: boolean; owner: boolean; mates: Mate[]; pool: unknown; nudge: { words: number } | null; before: { open: boolean; items: { id: string }[] } | null; last: { kind: string } | null };
    type Note = { id: string; kind: string; words: string; mine: boolean; photo: boolean };
    let ha = "", hai = "", id = "";
    const today = "2026-12-23";
    const act = (code: string, body: object) => call(crews.POST, "POST", code, { crew: id, ...body });
    const see = async (code: string, path = "") => (await call(crews.GET, "GET", code, undefined, {}, path)).body as { crews: Crew[]; notes: Note[]; friends: { handle: string }[]; tag: string };
    const mine = async (code: string) => (await see(code)).crews.find((crew) => crew.id === id)!;
    const follow = async (one: string, other: string) => { const at = side(), to = side(at.code); await enter(at); await enter(to); await look(one, [at]); await look(other, [to]); };
    const bring = (...ids: string[]) => ({ ready: ids.map((one) => ({ id: one, title: `việc ${one}`, done: false })) });
    const tick = (code: string, done: string[], day = today) => act(code, { ticks: [{ crew: id, day, done, open: [] }] });
    beforeEach(async () => {
      ha = newSyncCode(); hai = `ha${run}`; id = `crew-${run}-abcd`;
      await signIn(ha); await save(ha, hai, "Hà");
      await follow(a, b); await follow(a, ha);
      expect((await act(a, { create: { id, name: "Hội dậy sớm", add: [nam, hai] } })).status).toBe(200);
    });

    it("takes in only people who follow the one adding them, never across a block, and hides from everyone else", async () => {
      expect((await mine(b)).mates.map((mate) => [mate.name, mate.mine])).toEqual([["Lan", false], ["Nam", true], ["Hà", false]]);
      const stranger = newSyncCode(); await signIn(stranger); await save(stranger, `la${run}`, "Lạ");
      expect([(await see(stranger)).crews, (await act(stranger, { say: { id: "note-000001", words: "x" } })).status, (await act(stranger, bring("t"))).status]).toEqual([[], 404, 404]);
      expect((await see(stranger, `?chat=${id}`)).notes).toEqual([]);
      expect([(await act(a, { add: [`la${run}`] })).status, (await act(b, { add: [hai] })).status, (await call(crews.GET, "GET", newSyncCode())).status]).toEqual([409, 409, 403]);
      await follow(b, stranger); await call(person.POST, "POST", ha, { block: `la${run}` });
      expect((await act(b, { add: [`la${run}`] })).status).toBe(409);
      await call(person.POST, "POST", ha, { unblock: `la${run}` });
      expect((await act(b, { add: [`la${run}`] })).status).toBe(200);
      expect((await mine(a)).mates).toHaveLength(4);
      // Sent again after a lost answer.
      expect((await act(a, { create: { id, name: "Hội dậy sớm", add: [] } })).body.crews).toHaveLength(1);
    });
    it("a day counts once everyone who brought tasks finished them, two people at least", async () => {
      expect((await act(a, { ready: [] })).status).toBe(400);
      await act(a, bring("t1", "h1")); await tick(a, ["t1", "h1"]);
      expect(await mine(a)).toMatchObject({ streak: 0, kept: false });
      await act(b, bring("t9"));
      // What was promised stays, more may come, and resting is no way out.
      await act(b, bring("t9", "t8"));
      expect((await act(b, { rest: true })).status).toBe(409);
      expect((await act(ha, { rest: true })).status).toBe(200);
      await tick(b, ["t9"]);
      const half = await mine(a);
      expect([half.kept, half.mates[1].items, half.mates[2].rest]).toEqual([false, [{ title: "việc t9", done: true }, { title: "việc t8", done: false }], true]);
      await tick(b, ["t8"]);
      expect(await mine(ha)).toMatchObject({ streak: 1, kept: true });
      // Kept is kept, also when someone starts late.
      await act(ha, bring("t5"));
      expect(await mine(a)).toMatchObject({ streak: 1, kept: true });
      expect((await see(a, `?chat=${id}`)).notes.map((note) => [note.kind, note.words])).toEqual([["done", "2"], ["done", "2"]]);
    });
    it("two last ticks at the same moment still keep the day, and yesterday can be finished late", async () => {
      await act(a, bring("x")); await act(b, bring("y"));
      await Promise.all([tick(a, ["x"]), tick(b, ["y"])]);
      expect((await mine(a)).kept).toBe(true);
      await rows("delete from crew_kept where crew = $1", [id]);
      await rows("update crew_day set day = $2, items = replace(items::text, 'true', 'false')::jsonb where crew = $1", [id, shiftDay(today, -1)]);
      expect(await mine(a)).toMatchObject({ streak: 0, before: { open: true, items: [{ id: "x" }] } });
      await tick(a, ["x"], shiftDay(today, -1)); await tick(b, ["y"], shiftDay(today, -1));
      expect(await mine(a)).toMatchObject({ streak: 1, kept: false });
      await rows("update crew_day set day = $2 where crew = $1", [id, shiftDay(today, -2)]);
      await tick(a, ["x"], shiftDay(today, -2));
      expect((await mine(a)).before!.open).toBe(false);
    });
    it("nudges three times a day, hearts once, and never by oneself", async () => {
      const [self, other] = (await mine(a)).mates;
      for (let i = 0; i < 3; i++) expect((await act(a, { nudge: other.key, words: 1 })).status).toBe(200);
      expect([(await act(a, { nudge: other.key, words: 1 })).status, (await act(a, { nudge: self.key, words: 1 })).status, (await act(a, { nudge: other.key, words: 99 })).status]).toEqual([409, 400, 400]);
      expect([(await mine(b)).nudge?.words, (await mine(ha)).nudge]).toEqual([1, null]);
      for (const code of [a, a, ha]) await act(code, { heart: other.key, on: true });
      expect((await mine(a)).mates[1]).toMatchObject({ hearts: 2, liked: true, nudgesLeft: 0 });
      await act(a, { heart: other.key, on: false });
      expect((await mine(a)).mates[1]).toMatchObject({ hearts: 1, liked: false });
    });
    it("a chat is read by members only; one's own messages can be taken back, and a block hides them", async () => {
      const [first, second] = [`note-${run}-1`, `note-${run}-2`];
      await act(a, { say: { id: first, words: "Dậy thôi" } }); await act(a, { say: { id: first, words: "Dậy thôi" } });
      await act(b, { say: { id: second, words: "", photo: Buffer.from(jpeg).toString("base64") } });
      const seen = await see(ha, `?chat=${id}`);
      expect(seen.notes.map((note) => [note.id, note.words, note.photo, note.mine])).toEqual([[first, "Dậy thôi", false, false], [second, "", true, false]]);
      expect(Object.keys((await see(ha, `?chat=${id}&have=${seen.tag}`)))).toEqual(["tag"]);
      expect([(await mine(ha)).unread, (await act(ha, { seen: true })).body.crews[0].unread]).toEqual([2, 0]);
      const open = async (code: string) => (await call(crews.GET, "GET", code, undefined, {}, `?photo=${second}`)).status;
      const stranger = newSyncCode(); await signIn(stranger);
      expect([await open(ha), await open(stranger)]).toEqual([200, 404]);
      await act(ha, { unsay: first });
      expect((await see(ha, `?chat=${id}`)).notes).toHaveLength(2);
      await call(person.POST, "POST", ha, { block: nam });
      expect([(await see(ha, `?chat=${id}`)).notes.map((note) => note.id), await open(ha)]).toEqual([[first], 404]);
      await act(a, { unsay: first });
      expect((await see(a, `?chat=${id}`)).notes.map((note) => note.id)).toEqual([second]);
      const late = newSyncCode(); await signIn(late); await save(late, `tre${run}`, "Trễ"); await follow(a, late); await act(a, { add: [`tre${run}`] });
      expect([(await see(late, `?chat=${id}`)).notes, await open(late), (await mine(late)).last]).toEqual([[], 404, null]);
      expect([(await act(a, { say: { id: "note-bad-1", words: " " } })).status, (await act(a, { say: { id: "note-bad-1", photo: "aaaa" } })).status]).toEqual([400, 400]);
      const photos = await Promise.all(Array.from({ length: 12 }, (_, i) => act(a, { say: { id: `foto-${run}-${i}`, photo: Buffer.from(jpeg).toString("base64") } })));
      expect(photos.filter((one) => one.status === 200)).toHaveLength(10);
    });
    it("adds up the shared goal for the week, each part set by its owner", async () => {
      expect((await act(a, { pool: { title: "Cùng chạy", goal: 0, unit: "km" } })).status).toBe(400);
      await act(a, { pool: { title: "Cùng chạy", goal: 20, unit: "km" } });
      await act(a, { give: 5 }); await act(a, { give: 6.5 }); await act(b, { give: 3 });
      expect([(await act(b, { give: -1 })).status, (await act(b, { give: "9" })).status]).toEqual([400, 400]);
      expect([(await mine(ha)).pool, (await mine(ha)).mates.map((mate) => mate.gave)]).toEqual([{ title: "Cùng chạy", goal: 20, unit: "km" }, [6.5, 3, 0]]);
      await act(b, { pool: { title: "Cùng đọc", goal: 100, unit: "trang" } });
      expect((await mine(ha)).mates.map((mate) => mate.gave)).toEqual([0, 0, 0]);
    });
    it("only the first member takes others out; whoever leaves takes their part, and the last one ends the group", async () => {
      const [, second, third] = (await mine(a)).mates;
      await act(b, bring("t")); await act(b, { say: { id: `note-${run}-9`, words: "chào" } });
      expect([(await act(b, { remove: third.key })).status, (await act(a, { remove: third.key })).status, (await see(ha)).crews]).toEqual([403, 200, []]);
      await act(a, { leave: true });
      expect(await mine(b)).toMatchObject({ owner: true, mates: [{ key: second.key }] });
      await call(account.DELETE, "DELETE", b);
      expect(await rows("select 1 from crew_mate where crew = $1", [id])).toEqual([]);
      expect(await rows("select 1 from crew_note where crew = $1", [id])).toEqual([]);
    });
    it("stops at twelve people, however many are added at once", async () => {
      const more = await Promise.all(Array.from({ length: 12 }, async (_, i) => { const code = newSyncCode(); await signIn(code); await save(code, `x${run}.${i}`, `X${i}`); return { code, handle: `x${run}.${i}` }; }));
      ip++;
      for (const one of more) await follow(a, one.code);
      await Promise.all(more.map((one) => act(a, { add: [one.handle] })));
      expect((await mine(a)).mates).toHaveLength(12);
    });
  });
});
