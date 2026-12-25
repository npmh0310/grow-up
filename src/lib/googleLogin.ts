import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Hidden everywhere until all of these are set. */
export const googleReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.ACCOUNT_SECRET && process.env.DATABASE_URL);

const keyFor = (use: string) => createHmac("sha256", process.env.ACCOUNT_SECRET!).update(use).digest();
export const random = () => randomBytes(32).toString("base64url");
export const challenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

/** Readable text with a signature; `use` keeps a value made for one purpose from passing for another. */
export function seal(use: string, value: object, seconds: number) {
  const text = Buffer.from(JSON.stringify({ ...value, until: Date.now() + seconds * 1000 })).toString("base64url");
  return `${text}.${createHmac("sha256", keyFor(use)).update(text).digest("base64url")}`;
}
export function unseal<T>(use: string, sealed: string | undefined): T | null {
  const [text = "", mark = ""] = sealed?.split(".") ?? [];
  const [given, right] = [Buffer.from(mark, "base64url"), createHmac("sha256", keyFor(use)).update(text).digest()];
  if (given.length !== right.length || !timingSafeEqual(given, right)) return null;
  const value = JSON.parse(Buffer.from(text, "base64url").toString());
  return value.until > Date.now() ? value : null;
}

/** The sync code opens someone's data, so it is stored encrypted and tied to its account. */
export function lock(code: string, owner: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor("ma"), iv).setAAD(Buffer.from(owner));
  return Buffer.concat([iv, cipher.update(code, "utf8"), cipher.final(), cipher.getAuthTag()]).toString("base64url");
}
export function unlock(locked: string, owner: string) {
  const data = Buffer.from(locked, "base64url");
  const opener = createDecipheriv("aes-256-gcm", keyFor("ma"), data.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(owner)).setAuthTag(data.subarray(-16));
  return Buffer.concat([opener.update(data.subarray(12, -16)), opener.final()]).toString("utf8");
}

export const FLOW = "gu_flow";
export const WHO = "gu_who";
/** `app`: the challenge of the verifier the phone app keeps, when the trip started from the app. */
export interface Flow { state: string; nonce: string; verifier: string; admin?: boolean; app?: string }
export interface Who { sub: string; email: string }

/** The ticket the app trades for the account's code: one use of `seal`, tied to the verifier only that app holds. */
export const APP_CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
export function appWho(ticket: string, verifier: string): { who: Who; id: string } | null {
  const sealed = unseal<{ who: Who; challenge: string; id: string }>("ve", ticket);
  const [given, right] = [Buffer.from(challenge(verifier)), Buffer.from(sealed?.challenge ?? "")];
  return sealed && given.length === right.length && timingSafeEqual(given, right) && sealed.id ? sealed : null;
}

export const cookieOf = (request: Request, name: string) => request.headers.get("cookie")?.split(/; */).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
/** Lax: sent when Google sends the person back, never with another site's own requests. */
export const setCookie = (request: Request, name: string, value: string, seconds: number, path = "/api") =>
  `${name}=${value}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${seconds}${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
export const backUrl = (request: Request) => `${new URL(request.url).origin}/api/auth/google/callback`;
export function go(to: string, ...cookies: string[]) {
  const headers = new Headers({ location: to, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 302, headers });
}

/** Trades Google's one-time code for who signed in, or null. The answer comes straight from Google over TLS, so its signature needs no second check. */
export async function whoSignedIn(code: string, flow: Flow, back: string): Promise<Who | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ code, code_verifier: flow.verifier, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: back, grant_type: "authorization_code" }),
  });
  if (!response.ok) { console.error("google token request failed", response.status); return null; }
  const { id_token } = await response.json();
  const claims = JSON.parse(Buffer.from(String(id_token).split(".")[1] ?? "", "base64url").toString());
  const good = ["https://accounts.google.com", "accounts.google.com"].includes(claims.iss)
    && claims.aud === process.env.GOOGLE_CLIENT_ID && claims.nonce === flow.nonce && claims.exp * 1000 > Date.now() && typeof claims.sub === "string" && claims.sub;
  return good ? { sub: claims.sub, email: claims.email_verified ? String(claims.email ?? "") : "" } : null;
}
