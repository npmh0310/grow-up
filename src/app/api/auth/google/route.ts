import { APP_CHALLENGE, backUrl, challenge, FLOW, go, googleReady, random, seal, setCookie } from "@/lib/googleLogin";

/** Sends the person to Google. */
export async function GET(request: Request) {
  if (!googleReady()) return go("/");
  const query = new URL(request.url).searchParams, app = query.get("app") ?? "";
  const admin = query.get("ve") === "admin";
  const flow = { state: random(), nonce: random(), verifier: random(), admin, ...(!admin && APP_CHALLENGE.test(app) && { app }) };
  const to = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  to.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: backUrl(request), response_type: "code", scope: "openid email",
    state: flow.state, nonce: flow.nonce, code_challenge: challenge(flow.verifier), code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return go(to.href, setCookie(request, FLOW, seal("flow", flow, 600), 600));
}
