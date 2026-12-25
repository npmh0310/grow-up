import { ADMIN, ADMIN_SECONDS, isAdminEmail } from "@/lib/admin";
import { backUrl, cookieOf, FLOW, go, googleReady, random, seal, setCookie, unseal, WHO, whoSignedIn, type Flow } from "@/lib/googleLogin";

/** The app's browser lands here: a page that hands the result to the app by its own link, since a redirect to it is not always followed. */
function toApp(query: string, challenge: string, ...cookies: string[]) {
  // `ch` tells the app which of its sign-ins this link belongs to (not a secret), so a late link from an older try cannot spend a newer one.
  const to = `growup://login?${query}&ch=${challenge}`;
  const headers = new Headers({ "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Grow Up</title>
<body style="font:18px system-ui;text-align:center;padding:30vh 24px 0"><p>Đang quay lại Grow Up…</p><p><a href="${to}">Quay lại Grow Up</a></p><script>location.replace(${JSON.stringify(to)})</script>`, { headers });
}

/** Google sends the person back here. The page then asks /api/account for the data's code. */
export async function GET(request: Request) {
  if (!googleReady()) return go("/");
  const query = new URL(request.url).searchParams;
  const done = setCookie(request, FLOW, "", 0);
  const flow = unseal<Flow>("flow", cookieOf(request, FLOW));
  const page = flow?.admin ? "/admin" : "/login";
  const stop = (result: "huy" | "loi") => flow?.app ? toApp(`ket-qua=${result}`, flow.app, done) : go(`${page}?ket-qua=${result}`, done);
  if (query.get("error")) return stop("huy");
  const code = query.get("code");
  if (!flow || !code || query.get("state") !== flow.state) return stop("loi");
  const who = await whoSignedIn(code, flow, backUrl(request)).catch((error) => { console.error("google sign-in failed", error); return null; });
  if (!who) return stop("loi");
  // The app gets no cookie: it trades this ticket, with its verifier, at /api/account.
  if (flow.app) return toApp(`ve=${seal("ve", { who, challenge: flow.app, id: random() }, 120)}`, flow.app, done);
  if (!flow.admin) return go("/login?ket-qua=xong", done, setCookie(request, WHO, seal("who", who, 600), 600));
  if (!isAdminEmail(who.email)) return go("/admin?ket-qua=tu-choi", done);
  return go("/admin", done, setCookie(request, ADMIN, seal("admin", { email: who.email }, ADMIN_SECONDS), ADMIN_SECONDS, "/admin"));
}
