import { beforeEach, describe, expect, it, vi } from "vitest";
import { removeMessage, settleReport } from "@/app/admin/actions";
import Admin from "@/app/admin/page";
import * as photo from "@/app/admin/photo/route";
import { ADMIN, readAdmin } from "@/lib/admin";
import { seal } from "@/lib/googleLogin";
import { newSyncCode } from "@/lib/syncCode";
import { database } from "@/lib/syncServer";
import { emptyState } from "@/store/seed";
import { rows } from "@/test/database";
import * as account from "../account/route";
import * as crews from "../crew/route";
import * as friends from "../friends/route";
import * as person from "../person/route";
import * as news from "../post/route";
import * as report from "./route";
import * as sync from "../sync/route";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => jar.has(name) ? { value: jar.get(name) } : undefined }) }));
vi.mock("next/cache", () => ({ refresh: () => {} }));

type Route = (request: Request) => Promise<Response>;
let ip = 100;
async function call(route: Route, method: string, code: string | null, body?: unknown, extra: Record<string, string> = {}, path = "") {
  const response = await route(new Request(`http://x/${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { "x-real-ip": `10.1.0.${ip}`, ...(code && { authorization: `Bearer ${code}` }), ...extra } }));
  return { status: response.status, body: response.headers.get("content-type")?.includes("json") ? await response.json() : await response.arrayBuffer() };
}
const jpeg = Buffer.from(new Uint8Array([0xff, 0xd8, 1, 2])).toString("base64");
const row = { day: "2026-12-23", habits: [], tasks: { done: 0, total: 0 }, days: [] };
const side = (code = newSyncCode()) => ({ code, me: newSyncCode() });
const enter = (at: { code: string; me: string }) => call(friends.PUT, "PUT", at.code, { name: "x", ...row }, { "x-member": at.me });
const admin = () => seal("admin", { email: "chu@example.com" }, 60);

let run = 0, lan = "", nam = "", ha = "", names: string[] = [];
/** Opens an account with a name of its own. */
async function join(handle: string, name: string) {
  const code = newSyncCode();
  await call(sync.PUT, "PUT", code, { version: 0, state: emptyState() });
  await call(account.POST, "POST", null, { code }, { cookie: `gu_who=${seal("who", { sub: code, email: "x@example.com" }, 60)}` });
  expect((await call(person.PUT, "PUT", code, { handle, name, open: true })).status).toBe(200);
  return code;
}
/** Both follow each other. */
async function follow(one: string, other: string) {
  const at = side(), to = side(at.code), look = (code: string, pairs: unknown[]) => call(person.PATCH, "PATCH", code, { pairs });
  await enter(at); await enter(to); await look(one, [at]); await look(other, [to]);
}
const feed = async (code: string) => (await call(news.GET, "GET", code)).body.posts as { id: string }[];
const send = (code: string, kind: string, id: string, reason = "tuc") => call(report.POST, "POST", code, { kind, id, reason });
const open = async () => rows("select id, kind, target, copy from report where handled_at is null order by id");

beforeEach(async () => {
  for (const [key, value] of Object.entries({ DATABASE_URL: "postgresql://u:p@db.example.com/x", GOOGLE_CLIENT_ID: "app", GOOGLE_CLIENT_SECRET: "s", ACCOUNT_SECRET: "bí mật", ADMIN_EMAIL: "chu@example.com" })) vi.stubEnv(key, value);
  jar.clear(); ip++; run++;
  await rows("delete from report");
  names = [`bl${run}`, `bn${run}`, `bh${run}`];
  [lan, nam, ha] = [await join(names[0], "Lan"), await join(names[1], "Nam"), await join(names[2], "Hà")];
  await follow(lan, nam);
});

describe("report", () => {
  const show = (code: string, id: string, extra: object = {}) => call(news.PUT, "PUT", code, { id, title: "Chạy 4km", words: "mệt", photo: jpeg, ...extra });

  it("reports a post the reporter sees, keeps a copy of it and hides it from them only", async () => {
    const id = `post-${run}-aaaa`;
    await show(lan, id);
    expect((await send(nam, "post", id, "quay-roi")).status).toBe(200);
    const [kept] = await open();
    expect([kept.kind, kept.target, kept.copy]).toEqual(["post", id, `Lan @${names[0]}\nChạy 4km\nmệt\n[có ảnh]`]);
    expect([await feed(nam), (await call(news.GET, "GET", nam, undefined, {}, `?id=${id}`)).status, (await call(news.POST, "POST", nam, { like: id, on: true })).status]).toEqual([[], 404, 404]);
    expect(await feed(lan)).toHaveLength(1);
  });
  it("cannot report what the reporter cannot see, their own, or something that is not there", async () => {
    const id = `post-${run}-bbbb`;
    await show(lan, id);
    const crew = `crew-${run}-abcd`;
    await call(crews.POST, "POST", lan, { crew: "x", create: { id: crew, name: "Hội", add: [] } });
    await call(crews.POST, "POST", lan, { crew, say: { id: `note-${run}-0001`, words: "chào" } });
    // A third person follows neither of them and is in no group.
    expect([(await send(ha, "post", id)).status, (await send(lan, "post", id)).status, (await send(nam, "post", `post-${run}-zzzz`)).status]).toEqual([404, 404, 404]);
    expect([(await send(ha, "note", `note-${run}-0001`)).status, (await send(lan, "note", `note-${run}-0001`)).status]).toEqual([404, 404]);
    expect([(await send(nam, "person", names[2])).status, (await send(nam, "person", names[1])).status]).toEqual([200, 404]);
    await call(person.PUT, "PUT", lan, { handle: names[0], name: "Lan", open: false });
    expect([(await send(ha, "person", names[0])).status, await rows("select 1 from report where reporter = (select id from person where handle = $1)", [names[2]])]).toEqual([404, []]);
    expect(await open()).toHaveLength(1);
  });
  it("counts two reports of one thing once, and takes only known reasons", async () => {
    const id = `post-${run}-cccc`;
    await show(lan, id);
    expect([(await send(nam, "post", id)).status, (await send(nam, "post", id, "spam")).status]).toEqual([200, 200]);
    expect(await open()).toHaveLength(1);
    expect([(await send(nam, "post", id, "x")).status, (await send(nam, "oops", id)).status, (await call(report.POST, "POST", nam, { kind: "post" })).status]).toEqual([400, 400, 400]);
    expect((await send(nam, "post", `post-${run}-zzzz`)).status).toBe(404);
  });
  it("hides a chat line from the reporter and a reported person from everything, and goes with the reporter's account", async () => {
    const crew = `crew-${run}-dcba`;
    await call(crews.POST, "POST", lan, { crew, create: { id: crew, name: "Hội", add: [names[1]] } });
    await call(crews.POST, "POST", lan, { crew, say: { id: `note-${run}-0002`, words: "chào bạn" } });
    const notes = async (code: string) => (await call(crews.GET, "GET", code, undefined, {}, `?chat=${crew}`)).body.notes as { words: string }[];
    expect((await notes(nam)).map((one) => one.words)).toEqual(["chào bạn"]);
    expect((await send(nam, "note", `note-${run}-0002`)).status).toBe(200);
    expect([await notes(nam), (await notes(lan)).length]).toEqual([[], 1]);
    await show(lan, `post-${run}-dddd`);
    expect((await send(nam, "person", names[0])).status).toBe(200);
    expect([await feed(nam), (await call(person.POST, "POST", nam, { find: names[0] })).body.found.standing]).toEqual([[], "blocked"]);
    expect(await open()).toHaveLength(2);
    expect((await call(account.DELETE, "DELETE", nam)).status).toBe(200);
    expect(await open()).toEqual([]);
  });
  it("limits how many a person sends in an hour", async () => {
    const all = []; for (let i = 0; i < 22; i++) all.push((await send(nam, "post", `post-${run}-${i}`)).status);
    expect(all.filter((status) => status === 429)).toHaveLength(2);
  });
});

describe("admin", () => {
  it("only the owner removes or dismisses a report, or reads one", async () => {
    const id = `post-${run}-eeee`;
    await call(news.PUT, "PUT", lan, { id, title: "Chạy 4km", words: "mệt", photo: jpeg });
    await send(nam, "post", id);
    // The id comes the way the database driver gives it: a number the actions accept.
    const [{ id: report }] = (await readAdmin(database())).reports;
    expect(typeof report).toBe("number");
    const kept = async () => (await rows("select (select count(*) from post where id = $1)::int as posts, (select count(*) from report where handled_at is null)::int as open", [id]))[0];
    for (const value of [undefined, seal("who", { email: "chu@example.com" }, 60), seal("admin", { email: "la@example.com" }, 60)]) {
      jar.clear(); if (value) jar.set(ADMIN, value);
      expect([await settleReport(report, true), await settleReport(report, false), await removeMessage(1)].map((answer) => /Phiên/.test(String(answer)))).toEqual([true, true, true]);
      expect(JSON.stringify(await Admin({ searchParams: Promise.resolve({}) }))).not.toContain("mệt");
    }
    expect(await kept()).toEqual({ posts: 1, open: 1 });
    jar.set(ADMIN, admin());
    expect(await settleReport(report, false)).toBeNull();
    expect(await kept()).toEqual({ posts: 1, open: 0 });
    // Handled in another tab already: "Gỡ" on the same report leaves the content alone.
    expect(await settleReport(report, true)).toBeNull();
    expect(await kept()).toEqual({ posts: 1, open: 0 });
    // Dismissed once, so removing it later does nothing more; a new report is removed together with its post.
    await follow(lan, ha); await send(ha, "post", id);
    const [again] = (await readAdmin(database())).reports;
    expect(await settleReport(again.id, true)).toBeNull();
    expect(await kept()).toEqual({ posts: 0, open: 0 });
    expect(await settleReport(1.5, true)).toMatch(/không đúng/);
  });
});

describe("admin pictures and reports about someone", () => {
  it("shows the picture of a report to the owner only, and says when it is gone", async () => {
    const id = `post-${run}-ffff`;
    await call(news.PUT, "PUT", lan, { id, title: "Chạy 4km", words: "mệt", photo: jpeg });
    await send(nam, "post", id);
    const [{ id: report, photo: alive }] = (await readAdmin(database())).reports;
    const get = () => photo.GET(new Request(`http://x/admin/photo?id=${report}`)).then((answer) => answer.status);
    jar.clear();
    expect([alive, await get()]).toEqual([true, 404]);
    jar.set(ADMIN, admin());
    expect(await get()).toBe(200);
    await rows("delete from post where id = $1", [id]);
    expect([(await readAdmin(database())).reports[0].photo, await get()]).toEqual([false, 404]);
  });
  it("drops a report when the person it is about deletes their account", async () => {
    const id = `post-${run}-gggg`;
    await call(news.PUT, "PUT", lan, { id, title: "Chạy 4km", words: "mệt", photo: jpeg });
    await send(nam, "post", id);
    await send(nam, "person", names[0]);
    expect(await open()).toHaveLength(2);
    expect((await call(account.DELETE, "DELETE", lan)).status).toBe(200);
    expect(await open()).toEqual([]);
  });
  it("does not take a chat line older than 30 days", async () => {
    const crew = `crew-${run}-olds`, note = `note-${run}-olds`;
    await call(crews.POST, "POST", lan, { crew, create: { id: crew, name: "Hội", add: [names[1]] } });
    await call(crews.POST, "POST", lan, { crew, say: { id: note, words: "chào bạn" } });
    await rows("update crew_note set created_at = now() - interval '31 days' where id = $1", [note]);
    expect((await send(nam, "note", note)).status).toBe(404);
  });
  it("does not take a post older than 30 days", async () => {
    const id = `post-${run}-olds`;
    await call(news.PUT, "PUT", lan, { id, title: "Chạy 4km", words: "mệt", photo: jpeg });
    await rows("update post set created_at = now() - interval '31 days' where id = $1", [id]);
    expect((await send(nam, "post", id)).status).toBe(404);
    expect(await open()).toEqual([]);
  });
});

describe("rude words", () => {
  const rude = (r: { status: number; body: { error?: string } }) => [r.status, r.body.error];
  it("refuses them in posts, group messages and names, and lets ordinary lines through", async () => {
    const crew = `crew-${run}-rude`, bad = [400, "Có từ chưa phù hợp. Bạn viết lại nhẹ nhàng hơn nhé."];
    expect(rude(await call(news.PUT, "PUT", lan, { id: `post-${run}-rude`, title: "Chạy 4km", words: "đéo muốn dậy", photo: jpeg }))).toEqual(bad);
    expect((await call(news.PUT, "PUT", lan, { id: `post-${run}-fine`, title: "Chạy 4km", words: "buổi sáng đi ngủ sớm", photo: jpeg })).status).toBe(200);
    expect(rude(await call(person.PUT, "PUT", lan, { handle: names[0], name: "Thằng Địt", open: true }))).toEqual(bad);
    expect((await call(person.PUT, "PUT", lan, { handle: names[0], name: "Lan Anh", open: true })).status).toBe(200);
    expect(rude(await call(crews.POST, "POST", lan, { create: { id: crew, name: "Fuck team", add: [] } }))).toEqual(bad);
    expect((await call(crews.POST, "POST", lan, { create: { id: crew, name: "Hội dậy sớm", add: [] } })).status).toBe(200);
    expect(rude(await call(crews.POST, "POST", lan, { crew, say: { id: `note-${run}-rude`, words: "mày là đồ khốn nạn" } }))).toEqual(bad);
    expect((await call(crews.POST, "POST", lan, { crew, say: { id: `note-${run}-fine`, words: "đủ rồi, đi ngủ thôi" } })).status).toBe(200);
  });
});
