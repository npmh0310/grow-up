import { ADMIN, ADMIN_SECONDS, isAdminEmail } from "@/lib/admin";
import { backUrl, cookieOf, FLOW, go, googleReady, seal, setCookie, unseal, WHO, whoSignedIn, type Flow } from "@/lib/googleLogin";

/** Google sends the person back here. The page then asks /api/account for the data's code. */
export async function GET(request: Request) {
  if (!googleReady()) return go("/");
  const query = new URL(request.url).searchParams;
  const done = setCookie(request, FLOW, "", 0);
  const flow = unseal<Flow>("flow", cookieOf(request, FLOW));
  const page = flow?.admin ? "/admin" : "/login";
  if (query.get("error")) return go(`${page}?ket-qua=huy`, done);
  const code = query.get("code");
  if (!flow || !code || query.get("state") !== flow.state) return go(`${page}?ket-qua=loi`, done);
  const who = await whoSignedIn(code, flow, backUrl(request)).catch((error) => { console.error("google sign-in failed", error); return null; });
  if (!who) return go(`${page}?ket-qua=loi`, done);
  if (!flow.admin) return go("/login?ket-qua=xong", done, setCookie(request, WHO, seal("who", who, 600), 600));
  if (!isAdminEmail(who.email)) return go("/admin?ket-qua=tu-choi", done);
  return go("/admin", done, setCookie(request, ADMIN, seal("admin", { email: who.email }, ADMIN_SECONDS), ADMIN_SECONDS, "/admin"));
}
