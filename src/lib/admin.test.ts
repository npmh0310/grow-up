import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { removeMessage, setDone } from "@/app/admin/actions";
import { GET as back } from "@/app/api/auth/google/callback/route";
import { GET as leave } from "@/app/api/auth/google/route";
import { ADMIN, sizeText } from "./admin";
import { seal } from "./googleLogin";

const jar = vi.hoisted(() => new Map<string, string>());
const ran = vi.hoisted(() => [] as string[]);
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => jar.has(name) ? { value: jar.get(name) } : undefined }) }));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@neondatabase/serverless", () => ({ neon: () => async (parts: TemplateStringsArray) => { if (/^(update|delete from) feedback/.test(parts[0])) ran.push(parts[0].split(" ")[0]); return []; } }));

beforeEach(() => { jar.clear(); ran.length = 0; for (const [key, value] of Object.entries({ GOOGLE_CLIENT_ID: "app", GOOGLE_CLIENT_SECRET: "s", ACCOUNT_SECRET: "bí mật", DATABASE_URL: "x", ADMIN_EMAIL: "Chu@example.com" })) vi.stubEnv(key, value); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function signIn(claims: object, ask = "?ve=admin") {
  const out = await leave(new Request(`https://x/api/auth/google${ask}`));
  const to = new URL(out.headers.get("location")!).searchParams;
  const answer = { iss: "https://accounts.google.com", aud: "app", sub: "1", nonce: to.get("nonce"), exp: Date.now() / 1000 + 60, email_verified: true, ...claims };
  vi.stubGlobal("fetch", async () => Response.json({ id_token: `h.${Buffer.from(JSON.stringify(answer)).toString("base64url")}.s` }));
  const response = await back(new Request(`https://x/api/auth/google/callback?code=c&state=${to.get("state")}`, { headers: { cookie: out.headers.getSetCookie()[0].split(";")[0] } }));
  return { to: response.headers.get("location"), session: response.headers.getSetCookie().find((line) => line.startsWith(ADMIN)) };
}

it("opens a session only for the owner's verified address, and only when asked from the admin page", async () => {
  const owner = await signIn({ email: "chu@example.com" });
  expect(owner.to).toBe("/admin");
  expect(owner.session).toMatch(/Path=\/admin; HttpOnly; SameSite=Lax; .*Secure/);
  expect(await signIn({ email: "la@example.com" })).toEqual({ to: "/admin?ket-qua=tu-choi", session: undefined });
  expect(await signIn({ email: "chu@example.com", email_verified: false })).toEqual({ to: "/admin?ket-qua=tu-choi", session: undefined });
  expect(await signIn({ email: "chu@example.com" }, "")).toEqual({ to: "/login?ket-qua=xong", session: undefined });
});

it("actions refuse anyone without the owner's session", async () => {
  const bad = [undefined, "a.b", seal("who", { email: "chu@example.com" }, 60), seal("admin", { email: "la@example.com" }, 60), seal("admin", { email: "chu@example.com" }, -1)];
  for (const value of bad) {
    if (value) jar.set(ADMIN, value);
    expect(await setDone(1, true)).toMatch(/Phiên/);
    expect(await removeMessage(1)).toMatch(/Phiên/);
  }
  jar.set(ADMIN, seal("admin", { email: "chu@example.com" }, 60));
  expect(await removeMessage("1 or 1=1" as unknown as number)).toMatch(/không đúng/);
  expect(ran).toEqual([]);
  expect([await setDone(1, true), await removeMessage(1)]).toEqual([null, null]);
  expect(ran).toEqual(["update", "delete"]);
  // Taking the address away ends the session.
  vi.stubEnv("ADMIN_EMAIL", "");
  expect(await removeMessage(1)).toMatch(/Phiên/);
});

it("writes sizes in Vietnamese", () => expect([sizeText(0), sizeText(1536), sizeText(25 * 1024 * 1024)]).toEqual(["0 KB", "1,5 KB", "25 MB"]));
