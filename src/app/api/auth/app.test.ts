import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as back } from "@/app/api/auth/google/callback/route";
import { GET as leave } from "@/app/api/auth/google/route";
import { POST as signIn } from "@/app/api/account/route";
import { random, seal } from "@/lib/googleLogin";
import { newSyncCode } from "@/lib/syncCode";
import { rows } from "@/test/database";

/* The phone app signs in through the phone's browser: a ticket plus a verifier only the app holds, used once. */

const sha = (text: string) => createHash("sha256").update(text).digest("base64url");
const who = { sub: "g-1", email: "an@example.com" };
beforeEach(() => { for (const [key, value] of Object.entries({ DATABASE_URL: "postgresql://u:p@db.example.com/x", GOOGLE_CLIENT_ID: "app", GOOGLE_CLIENT_SECRET: "s", ACCOUNT_SECRET: "bí mật" })) vi.stubEnv(key, value); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

/** The whole trip as the app makes it; returns what Google's return page hands over. */
async function trip(verifier: string, answer: object | "error" = {}) {
  const out = await leave(new Request(`https://x/api/auth/google?app=${sha(verifier)}`));
  const to = new URL(out.headers.get("location")!).searchParams;
  expect(to.get("redirect_uri")).toBe("https://x/api/auth/google/callback");
  const claims = { iss: "https://accounts.google.com", aud: "app", sub: who.sub, nonce: to.get("nonce"), exp: Date.now() / 1000 + 60, email: who.email, email_verified: true, ...(answer === "error" ? {} : answer) };
  vi.stubGlobal("fetch", async () => Response.json({ id_token: `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s` }));
  const query = answer === "error" ? "error=access_denied" : "code=c";
  const response = await back(new Request(`https://x/api/auth/google/callback?${query}&state=${to.get("state")}`, { headers: { cookie: out.headers.getSetCookie()[0].split(";")[0] } }));
  const page = await response.text();
  return { response, page, link: new URL(page.match(/href="(growup:[^"]+)"/)![1].replace("growup://", "https://")).searchParams };
}
const exchange = (body: object, headers: Record<string, string> = {}) =>
  signIn(new Request("http://x/", { method: "POST", body: JSON.stringify({ code: newSyncCode(), ...body }), headers: { "x-real-ip": `10.1.${Math.floor(Math.random() * 250)}.1`, ...headers } }));

describe("app sign-in", () => {
  it("hands the app a ticket instead of a cookie, and the ticket opens the account", async () => {
    const verifier = random();
    const { response, page, link } = await trip(verifier);
    expect(response.headers.get("content-type")).toMatch(/html/);
    expect(page).toContain("Quay lại Grow Up");
    expect(response.headers.getSetCookie().join()).not.toContain("gu_who=");
    const done = await exchange({ ve: link.get("ve"), verifier });
    expect([done.status, (await done.json()).email]).toEqual([200, who.email]);
  });

  it("takes a ticket once, and a wrong verifier, a changed signature or an old ticket never", async () => {
    const verifier = random(), ve = (await trip(verifier)).link.get("ve")!;
    expect((await exchange({ ve, verifier: random() })).status).toBe(401);
    expect((await exchange({ ve: ve.slice(0, -2) + "xx", verifier })).status).toBe(401);
    expect((await exchange({ ve, verifier })).status).toBe(200);
    expect((await exchange({ ve, verifier })).status).toBe(401);
    expect((await exchange({ ve: `${ve}.x`, verifier })).status).toBe(401);
    expect((await exchange({ ve: seal("ve", { who, challenge: sha(verifier), id: "a" }, -1), verifier })).status).toBe(401);
    expect((await rows("select id from app_login")).length).toBeGreaterThan(0);
  });

  it("sweeps tickets older than a day", async () => {
    await rows("insert into app_login (id, at) values ('old', now() - interval '2 days')");
    const verifier = random();
    await exchange({ ve: (await trip(verifier)).link.get("ve"), verifier });
    expect(await rows("select id from app_login where id = 'old'")).toEqual([]);
  });

  it("does not let the web cookie, the flow cookie or a ticket stand in for each other", async () => {
    const verifier = random();
    const cookie = `gu_who=${seal("who", who, 60)}`;
    expect((await exchange({ ve: seal("who", { who, challenge: sha(verifier), id: "a" }, 60), verifier })).status).toBe(401);
    expect((await exchange({ ve: seal("flow", { who, challenge: sha(verifier), id: "a" }, 60), verifier })).status).toBe(401);
    expect((await exchange({ ve: seal("ve", { who, challenge: sha(verifier), id: "a" }, 60) }, { cookie })).status).toBe(401);
    expect((await exchange({}, { cookie: `gu_who=${seal("ve", who, 60)}` })).status).toBe(401);
  });

  it("sends a cancel or an error back to the app", async () => {
    const [v1, v2, v3] = [random(), random(), random()];
    const [huy, loi, ok] = [await trip(v1, "error"), await trip(v2, { aud: "other" }), await trip(v3)];
    expect([huy.link.get("ket-qua"), loi.link.get("ket-qua")]).toEqual(["huy", "loi"]);
    // every link back names its own trip, so the app can tell a late one from an older try
    expect([huy.link.get("ch"), loi.link.get("ch"), ok.link.get("ch")]).toEqual([sha(v1), sha(v2), sha(v3)]);
  });

  it("leaves the web trip as it was: a cookie and a redirect, and a bad challenge is ignored", async () => {
    const out = await leave(new Request("https://x/api/auth/google?app=short"));
    const to = new URL(out.headers.get("location")!).searchParams;
    vi.stubGlobal("fetch", async () => Response.json({ id_token: `h.${Buffer.from(JSON.stringify({ iss: "accounts.google.com", aud: "app", sub: "1", nonce: to.get("nonce"), exp: Date.now() / 1000 + 60 })).toString("base64url")}.s` }));
    const response = await back(new Request(`https://x/api/auth/google/callback?code=c&state=${to.get("state")}`, { headers: { cookie: out.headers.getSetCookie()[0].split(";")[0] } }));
    expect(response.headers.get("location")).toBe("/login?ket-qua=xong");
    expect(response.headers.getSetCookie().join()).toContain("gu_who=");
  });
});
