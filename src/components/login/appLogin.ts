/* Google refuses to sign in inside a WebView, so the app goes through the phone's browser and comes back by `growup://login`. */

const KEY = "gu_app_verifier";
/** The verifier lives in localStorage, not the tab: Android can kill the app while the browser is open, and the link then only reaches the relaunched app. */
const MINUTES = 10;
const base64url = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export interface Back { ve?: string; verifier?: string; result?: "huy" | "loi" }

/** Opens Google in the phone's browser. Only the verifier's hash leaves the app; the verifier stays on this phone for ten minutes. */
export async function openGoogle() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const hash = base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  localStorage.setItem(KEY, JSON.stringify({ verifier, challenge: hash, until: Date.now() + MINUTES * 60_000 }));
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({ url: `${location.origin}/api/auth/google?app=${hash}` });
}

const kept = () => JSON.parse(localStorage.getItem(KEY) ?? "null") as { verifier: string; challenge: string; until: number } | null;

/** Only looks: is a sign-in started on this phone and not yet ten minutes old? */
export const waiting = () => { const k = kept(); return !!k && k.until > Date.now(); };

/** Is this a sign-in link of the trip kept on this phone? A link from an older try (other `ch`) is not. */
const ours = (url: string) => {
  if (!url.startsWith("growup://login")) return false;
  const k = kept();
  return !!k && k.until > Date.now() && new URL(url).searchParams.get("ch") === k.challenge;
};

/** The app was relaunched by the sign-in link (Android killed it while the browser was open) and the trip is still valid. Only looks; LoginView's `listen` takes the verifier. */
export async function cameBack() {
  if (!waiting()) return false;
  const { App } = await import("@capacitor/app");
  return ours((await App.getLaunchUrl().catch(() => undefined))?.url ?? "");
}

/** The verifier, once: taking it deletes it, so a link seen twice (opened and launch URL) does nothing. Only for a link of this trip; an expired one is dropped. */
function take(url: string) {
  const k = kept();
  if (k && k.until <= Date.now()) localStorage.removeItem(KEY);
  if (!ours(url)) return undefined;
  localStorage.removeItem(KEY);
  return k!.verifier;
}

/** Calls `back` when the app is opened by the sign-in link (also when the app was relaunched by it) and `closed` when the person shut the browser themselves. Returns how to stop listening. */
export async function listen(back: (got: Back) => void, closed: () => void) {
  const [{ App }, { Browser }] = await Promise.all([import("@capacitor/app"), import("@capacitor/browser")]);
  const open = (url: string) => {
    const verifier = take(url);
    if (!verifier) return;
    void Browser.close().catch(() => {});
    const query = new URL(url).searchParams, result = query.get("ket-qua");
    back({ ve: query.get("ve") ?? undefined, verifier, result: result === "huy" ? "huy" : result ? "loi" : undefined });
  };
  const opened = await App.addListener("appUrlOpen", ({ url }) => open(url));
  open((await App.getLaunchUrl().catch(() => undefined))?.url ?? "");
  const finished = await Browser.addListener("browserFinished", closed);
  return () => { void opened.remove(); void finished.remove(); };
}
