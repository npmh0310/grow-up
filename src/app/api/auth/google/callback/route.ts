import { backUrl, cookieOf, FLOW, go, googleReady, seal, setCookie, unseal, WHO, whoSignedIn, type Flow } from "@/lib/googleLogin";

/** Google sends the person back here. The page then asks /api/account for the data's code. */
export async function GET(request: Request) {
  if (!googleReady()) return go("/");
  const query = new URL(request.url).searchParams;
  const done = setCookie(request, FLOW, "", 0);
  if (query.get("error")) return go("/login?ket-qua=huy", done);
  const flow = unseal<Flow>("flow", cookieOf(request, FLOW));
  const code = query.get("code");
  if (!flow || !code || query.get("state") !== flow.state) return go("/login?ket-qua=loi", done);
  const who = await whoSignedIn(code, flow, backUrl(request)).catch((error) => { console.error("google sign-in failed", error); return null; });
  return who ? go("/login?ket-qua=xong", done, setCookie(request, WHO, seal("who", who, 600), 600)) : go("/login?ket-qua=loi", done);
}
