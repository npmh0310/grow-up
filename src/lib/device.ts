import { Capacitor } from "@capacitor/core";

/** Running inside the iPhone or Android app instead of a browser. */
export const inApp = () => Capacitor.isNativePlatform();

/** The person closed the share sheet: not an error. Web throws AbortError, the plugin a "canceled" message. */
const cancelled = (problem: unknown) => (problem as Error)?.name === "AbortError" || /cancel/i.test((problem as Error)?.message ?? "");

/** "shared": the sheet took it. "copied": no sheet here, the text is on the clipboard. "cancelled": closed without sending. Throws when nothing worked. */
export async function share({ text, url }: { text: string; url: string }): Promise<"shared" | "copied" | "cancelled"> {
  try {
    if (inApp()) { await (await import("@capacitor/share")).Share.share({ text, url }); return "shared"; }
  } catch (problem) {
    if (cancelled(problem)) return "cancelled";
    // Plugin broken: fall through to the web way.
  }
  try {
    if (navigator.share) { await navigator.share({ text, url }); return "shared"; }
  } catch (problem) {
    if (cancelled(problem)) return "cancelled";
    throw problem;
  }
  await navigator.clipboard.writeText(`${text} ${url}`);
  return "copied";
}

const base64 = (blob: Blob) => new Promise<string>((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done((reader.result as string).split(",")[1]);
  reader.onerror = () => fail(reader.error);
  reader.readAsDataURL(blob);
});

/** A picture to the share sheet (app: via a cache file), or the browser's way; "saved" means it was downloaded instead. */
export async function shareImage(blob: Blob, name: string): Promise<"shared" | "saved" | "cancelled"> {
  try {
    if (inApp()) {
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const { uri } = await Filesystem.writeFile({ path: name, data: await base64(blob), directory: Directory.Cache });
      await (await import("@capacitor/share")).Share.share({ files: [uri] });
      return "shared";
    }
  } catch (problem) {
    if (cancelled(problem)) return "cancelled";
  }
  const file = new File([blob], name, { type: blob.type || "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; } catch (problem) {
      if (cancelled(problem)) return "cancelled";
      throw problem;
    }
  }
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "saved";
}

/** A light buzz for a tick; nothing on the web, and never an error. */
export async function tap() {
  if (!inApp()) return;
  try { const { Haptics, ImpactStyle } = await import("@capacitor/haptics"); await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* no buzz is fine */ }
}

/** Android's Back button; returns the way to stop listening. Does nothing on the web. */
export function onBack(handler: (info: { canGoBack: boolean }) => void) {
  let stop = () => {};
  let gone = false;
  if (inApp()) import("@capacitor/app").then(({ App }) => App.addListener("backButton", handler)).then((listener) => { if (gone) void listener.remove(); else stop = () => void listener.remove(); }, () => {});
  return () => { gone = true; stop(); };
}

/** Puts the app away, like Home does (Back on the home page). */
export async function minimizeApp() {
  try { await (await import("@capacitor/app")).App.minimizeApp(); } catch { /* nothing to put away on the web */ }
}

/** Keyboard colour follows a theme the person chose; "system" leaves it to the phone. */
export async function keyboardLike(theme: "light" | "dark" | "system") {
  if (!inApp()) return;
  try {
    const { Keyboard, KeyboardStyle } = await import("@capacitor/keyboard");
    await Keyboard.setStyle({ style: theme === "dark" ? KeyboardStyle.Dark : theme === "light" ? KeyboardStyle.Light : KeyboardStyle.Default });
  } catch { /* the keyboard keeps its colour */ }
}
