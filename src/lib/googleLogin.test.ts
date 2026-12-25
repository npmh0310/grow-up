import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DELETE, POST } from "@/app/api/account/route";
import { GET as back } from "@/app/api/auth/google/callback/route";
import { GET as leave } from "@/app/api/auth/google/route";
import { lock, seal, unlock, unseal } from "./googleLogin";
import { newSyncCode } from "./syncCode";
import { sha } from "./syncServer";

const accounts = vi.hoisted(() => new Map<string, string>());
const owners = vi.hoisted(() => new Map<string, string>());
const gone = vi.hoisted(() => [] as string[][]);
vi.mock("@neondatabase/serverless", () => ({ neon: () => Object.assign(async (parts: TemplateStringsArray, ...values: string[]) => {
  const text = parts.join("?");
  if (text.includes("api_use")) return [{ count: 1 }];
  if (text.startsWith("insert into account")) { if (!accounts.has(values[0])) accounts.set(values[0], values[2]); owners.set(values[1], values[0]); return []; }
  if (text.startsWith("delete from account")) accounts.delete(owners.get(values[0])!);
  if (text.startsWith("delete from")) { gone.push([text.split(" ")[2], values[0]]); return []; }
  if (text.startsWith("select code from account")) return [{ code: accounts.get(values[0]) }];
  return [];
}, { transaction: (all: Promise<unknown>[]) => Promise.all(all) }) }));

beforeEach(() => { accounts.clear(); for (const [key, value] of Object.entries({ GOOGLE_CLIENT_ID: "app", GOOGLE_CLIENT_SECRET: "s", ACCOUNT_SECRET: "bí mật", DATABASE_URL: "x" })) vi.stubEnv(key, value); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const cookies = (response: Response) => response.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
/** The whole trip; `claims` changes what Google answers, `state` what comes back in the address. */
async function trip(sub: string, claims: object = {}, state?: string) {
  const out = await leave(new Request("https://x/api/auth/google"));
  const to = new URL(out.headers.get("location")!);
  const answer = { iss: "https://accounts.google.com", aud: "app", sub, email: `${sub}@example.com`, email_verified: true, nonce: to.searchParams.get("nonce"), exp: Date.now() / 1000 + 60, ...claims };
  const google = vi.fn(async () => Response.json({ id_token: `h.${Buffer.from(JSON.stringify(answer)).toString("base64url")}.s` }));
  vi.stubGlobal("fetch", google);
  const response = await back(new Request(`https://x/api/auth/google/callback?code=c&state=${state ?? to.searchParams.get("state")}`, { headers: { cookie: cookies(out) } }));
  return { response, google, to };
}
const account = (cookie: string, code: unknown) => POST(new Request("https://x/api/account", { method: "POST", headers: { cookie }, body: JSON.stringify({ code }) }));

it("the first device gives the account its code and the next one receives it", async () => {
  const [first, second] = [newSyncCode(), newSyncCode()];
  const a = await trip("an");
  expect(a.response.headers.get("location")).toBe("/login?ket-qua=xong");
  expect(a.response.headers.getSetCookie().every((line) => /HttpOnly; SameSite=Lax.*Secure/.test(line))).toBe(true);
  expect(await (await account(cookies(a.response), first)).json()).toEqual({ code: first, email: "an@example.com" });
  expect((await (await account(cookies((await trip("an")).response), second)).json()).code).toBe(first);
  expect((await (await account(cookies((await trip("binh")).response), second)).json()).code).toBe(second);
  // Neither the code nor the Google id can be read from the table.
  expect(JSON.stringify([...accounts])).not.toMatch(new RegExp(`${first}|"an"`));
});

it("turns away a trip that was not started here or an answer meant for someone else", async () => {
  const forged = await trip("an", {}, "khac");
  expect(forged.response.headers.get("location")).toBe("/login?ket-qua=loi");
  expect(forged.google).not.toHaveBeenCalled();
  for (const claims of [{ aud: "app khac" }, { nonce: "khac" }, { iss: "https://evil.example" }, { exp: 1 }, { sub: "" }]) {
    const { response } = await trip("an", claims);
    expect(response.headers.get("location")).toBe("/login?ket-qua=loi");
    expect(cookies(response)).not.toContain("gu_who");
  }
  expect((await back(new Request("https://x/api/auth/google/callback?error=access_denied"))).headers.get("location")).toBe("/login?ket-qua=huy");
});

it("needs a fresh, untouched sign-in and a real code", async () => {
  const who = { sub: "an", email: "" };
  const good = `gu_who=${seal("who", who, 60)}`;
  expect((await account("", newSyncCode())).status).toBe(401);
  expect((await account(`gu_who=${seal("flow", who, 60)}`, newSyncCode())).status).toBe(401);
  expect((await account(`gu_who=${seal("who", who, -1)}`, newSyncCode())).status).toBe(401);
  expect((await account(good, "sai")).status).toBe(400);
  expect(unseal("who", `${Buffer.from('{"sub":"binh","until":9e15}').toString("base64url")}.${good.split(".")[1]}`)).toBeNull();
  const locked = lock("MÃ", "an");
  expect(unlock(locked, "an")).toBe("MÃ");
  expect(() => unlock(locked, "binh")).toThrow();
});

it("deletes only what belongs to the code that asks", async () => {
  const [mine, other] = [newSyncCode(), newSyncCode()];
  await account(cookies((await trip("an")).response), mine);
  await account(cookies((await trip("binh")).response), other);
  gone.length = 0;
  const remove = (code: string) => DELETE(new Request("https://x/api/account", { method: "DELETE", headers: { authorization: `Bearer ${code}` } }));
  expect((await remove("sai")).status).toBe(401);
  expect(gone).toEqual([]);
  expect((await remove(mine)).status).toBe(200);
  expect(gone.filter(([table]) => table !== "api_use")).toEqual(["account", "sync_state", "sync_photo", "sync_health", "ai_use"].map((table) => [table, sha(mine)]));
  expect([...accounts.keys()]).toEqual([sha("google:binh")]);
});

it("is off until the keys are set", async () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  expect((await leave(new Request("https://x/api/auth/google"))).headers.get("location")).toBe("/");
  expect((await account("", newSyncCode())).status).toBe(401);
});
